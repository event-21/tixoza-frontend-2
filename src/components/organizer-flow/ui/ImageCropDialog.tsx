"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Crop, Minus, Plus, RotateCw } from "lucide-react";
import { Button, cx } from "./kit";
import { Modal } from "./modal";

export interface CropAspect {
  label: string;
  /** width / height; null keeps the photo's own shape */
  ratio: number | null;
}

export const THUMBNAIL_ASPECTS: CropAspect[] = [{ label: "16:9", ratio: 16 / 9 }];
export const GALLERY_ASPECTS: CropAspect[] = [
  { label: "Original", ratio: null },
  { label: "16:9", ratio: 16 / 9 },
  { label: "4:3", ratio: 4 / 3 },
  { label: "1:1", ratio: 1 },
  { label: "3:4", ratio: 3 / 4 },
];

/** Longest side of the saved photo: 1920 keeps a 16:9 crop at 1920×1080, the recommended thumbnail size. */
const MAX_SIDE = 1920;
const MAX_ZOOM = 4;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Draws the picked area to a canvas and returns it as a JPEG named after the original. */
async function exportCrop(img: HTMLImageElement, rotation: number, area: { x: number; y: number; w: number; h: number }, name: string) {
  // Rotate the whole photo first, so the crop is read from what the organizer saw.
  const turned = rotation % 180 !== 0;
  const srcW = turned ? img.naturalHeight : img.naturalWidth;
  const srcH = turned ? img.naturalWidth : img.naturalHeight;
  const rotated = document.createElement("canvas");
  rotated.width = srcW;
  rotated.height = srcH;
  const rctx = rotated.getContext("2d")!;
  rctx.translate(srcW / 2, srcH / 2);
  rctx.rotate((rotation * Math.PI) / 180);
  rctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

  const scale = Math.min(1, MAX_SIDE / Math.max(area.w, area.h));
  const out = document.createElement("canvas");
  out.width = Math.round(area.w * scale);
  out.height = Math.round(area.h * scale);
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  // JPEG has no transparency: put PNG cut-outs on white rather than black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(rotated, area.x, area.y, area.w, area.h, 0, 0, out.width, out.height);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("The photo couldn't be cropped.");
  return new File([blob], `${name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
}

/**
 * Crop dialog for event photos: drag the photo to place it, zoom with the slider, wheel or pinch, rotate in quarter
 * turns, and pick a shape when more than one is offered. Saves a JPEG of the framed area (longest side 1920px).
 */
export function ImageCropDialog({
  file,
  aspects,
  title = "Crop photo",
  onCancel,
  onDone,
}: {
  file: File;
  aspects: CropAspect[];
  title?: string;
  onCancel: () => void;
  onDone: (cropped: File) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  // The blob URL lives as long as the <img> (React 19 ref cleanup).
  const attachImage = useCallback(
    (img: HTMLImageElement | null) => {
      imgRef.current = img;
      if (!img) return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [rotation, setRotation] = useState(0);
  const [aspectIdx, setAspectIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  // Photo's top-left corner relative to the frame's, in screen px.
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  // The stage's size decides how big the frame can be.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Photo size as shown (after rotation).
  const turned = rotation % 180 !== 0;
  const imgW = natural ? (turned ? natural.h : natural.w) : 0;
  const imgH = natural ? (turned ? natural.w : natural.h) : 0;
  const ratio = aspects[aspectIdx]?.ratio ?? (imgW && imgH ? imgW / imgH : 16 / 9);

  // Largest frame of the chosen shape that fits the stage, with a little room around it.
  const pad = 16;
  const roomW = Math.max(0, box.w - pad * 2);
  const roomH = Math.max(0, box.h - pad * 2);
  const frameW = Math.min(roomW, roomH * ratio);
  const frameH = frameW / ratio;
  // At zoom 1 the photo just covers the frame.
  const cover = imgW && imgH ? Math.max(frameW / imgW, frameH / imgH) : 1;
  const scale = cover * zoom;
  const shownW = imgW * scale;
  const shownH = imgH * scale;

  const keepInside = useCallback(
    (p: { x: number; y: number }, w = shownW, h = shownH) => ({ x: clamp(p.x, frameW - w, 0), y: clamp(p.y, frameH - h, 0) }),
    [frameW, frameH, shownW, shownH],
  );

  // Centre the photo whenever its shape, the frame or the rotation changes.
  const center = useCallback(() => {
    setZoom(1);
    setPos({ x: (frameW - imgW * cover) / 2, y: (frameH - imgH * cover) / 2 });
  }, [frameW, frameH, imgW, imgH, cover]);
  const centerKey = `${frameW}|${frameH}|${imgW}|${imgH}`;
  const [centeredFor, setCenteredFor] = useState("");
  if (natural && frameW > 0 && centeredFor !== centerKey) {
    setCenteredFor(centerKey);
    center();
  }

  /** Zoom to `next`, keeping the point under (cx, cy) in the frame still. */
  const zoomTo = (next: number, cx = frameW / 2, cy = frameH / 2) => {
    const z = clamp(next, 1, MAX_ZOOM);
    const k = z / zoom;
    setZoom(z);
    setPos((p) => keepInside({ x: cx - (cx - p.x) * k, y: cy - (cy - p.y) * k }, imgW * cover * z, imgH * cover * z));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), zoom };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      zoomTo((pinch.current.zoom * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / pinch.current.dist);
      return;
    }
    setPos((p) => keepInside({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  // Wheel zoom needs a non-passive listener so the page doesn't scroll behind the dialog.
  const frameRef = useRef<HTMLDivElement>(null);
  const wheel = useRef<(e: WheelEvent) => void>(() => undefined);
  useEffect(() => {
    wheel.current = (e: WheelEvent) => {
      e.preventDefault();
      const r = frameRef.current!.getBoundingClientRect();
      zoomTo(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left, e.clientY - r.top);
    };
  });
  // The frame appears once the stage has been measured.
  const hasFrame = frameW > 0;
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => wheel.current(e);
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [hasFrame]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 40 : 10;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      setPos((p) => keepInside({ x: p.x + m[0], y: p.y + m[1] }));
    } else if (e.key === "+" || e.key === "=") zoomTo(zoom + 0.2);
    else if (e.key === "-") zoomTo(zoom - 0.2);
  };

  const apply = async () => {
    if (!imgRef.current || !natural) return;
    setSaving(true);
    setError("");
    try {
      // Frame → photo pixels (in the rotated photo).
      const area = { x: -pos.x / scale, y: -pos.y / scale, w: frameW / scale, h: frameH / scale };
      area.w = Math.min(area.w, imgW - area.x);
      area.h = Math.min(area.h, imgH - area.y);
      onDone(await exportCrop(imgRef.current, rotation, area, file.name));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo couldn't be cropped.");
      setSaving(false);
    }
  };

  // The photo is drawn rotated around its own centre; its layout box before rotation has the natural proportions.
  const drawW = (natural?.w ?? 0) * scale;
  const drawH = (natural?.h ?? 0) * scale;

  return (
    <Modal
      title={title}
      subtitle="Drag to move · scroll or pinch to zoom"
      icon={Crop}
      width={760}
      onClose={onCancel}
      busy={saving}
      footer={
        <>
          <Button variant="neutral" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={apply} loading={saving} disabled={!natural}>
            Apply Crop
          </Button>
        </>
      }
    >
      <div ref={stage} className="relative -mx-6 -mt-5 h-[min(56vh,420px)] select-none overflow-hidden bg-[#18181B]">
        {hasFrame && (
          <div
            ref={frameRef}
            role="application"
            aria-label="Crop area. Use the arrow keys to move the photo, plus and minus to zoom."
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="absolute cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-surface"
            style={{ left: (box.w - frameW) / 2, top: (box.h - frameH) / 2, width: frameW, height: frameH }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL */}
            <img
              ref={attachImage}
              alt=""
              draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              className="pointer-events-none absolute max-w-none origin-center"
              style={{
                width: drawW,
                height: drawH,
                left: pos.x + (shownW - drawW) / 2,
                top: pos.y + (shownH - drawH) / 2,
                transform: `rotate(${rotation}deg)`,
              }}
            />
            {/* Dim everything outside the frame, and a rule-of-thirds grid inside it. */}
            <div className="pointer-events-none absolute inset-0 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] ring-2 ring-surface" />
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border-[0.5px] border-white/25" />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
          <button type="button" onClick={() => zoomTo(zoom - 0.2)} aria-label="Zoom out" className="grid size-8 place-items-center rounded-full bg-hex-f4f4f5 text-ink hover:bg-blush cursor-pointer">
            <Minus className="size-4" />
          </button>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => zoomTo(Number(e.target.value))}
            aria-label="Zoom"
            className="h-1.5 flex-1 cursor-pointer accent-brand-accent"
          />
          <button type="button" onClick={() => zoomTo(zoom + 0.2)} aria-label="Zoom in" className="grid size-8 place-items-center rounded-full bg-hex-f4f4f5 text-ink hover:bg-blush cursor-pointer">
            <Plus className="size-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setRotation((r) => (r + 90) % 360)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-hex-f4f4f5 px-3 text-[13px] font-medium text-ink hover:bg-blush cursor-pointer"
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          Rotate
        </button>
      </div>

      {aspects.length > 1 && (
        <div role="radiogroup" aria-label="Shape" className="mt-3 flex flex-wrap gap-2">
          {aspects.map((a, i) => (
            <button
              key={a.label}
              type="button"
              role="radio"
              aria-checked={i === aspectIdx}
              onClick={() => setAspectIdx(i)}
              className={cx(
                "h-8 rounded-full border px-3.5 text-[13px] font-medium transition-colors cursor-pointer",
                i === aspectIdx ? "border-brand-accent bg-blush text-brand-accent" : "border-line-neutral bg-surface text-body hover:border-brand-accent/50",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </Modal>
  );
}
