"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { loadQrDecoder, type DecodeFrame } from "./qrDecoder";

const FRAME_MS = 250;

/** In-app browsers (Instagram, some mail apps) and plain http pages get no camera at all. */
const hasCamera = () => typeof navigator.mediaDevices?.getUserMedia === "function";

/** Camera QR reader. Without a camera or a way to read codes the card says so and manual entry remains. */
export function CameraReader({ paused, onCode }: { paused: boolean; onCode: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const latest = useRef({ paused, onCode });
  const [camera] = useState(hasCamera);
  /** undefined while loading, null when this browser can't read QR codes. */
  const [decoder, setDecoder] = useState<{ decode: DecodeFrame } | null>();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    latest.current = { paused, onCode };
  });

  // Loaded with the page, not on "Start camera", so it's there if the venue network drops later.
  useEffect(() => {
    let gone = false;
    void loadQrDecoder().then((decode) => !gone && setDecoder(decode && { decode }));
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    if (!running || !decoder) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const tick = async () => {
      const el = video.current;
      if (stopped || !el) return;
      if (!latest.current.paused && el.readyState >= 2) {
        try {
          const value = await decoder.decode(el);
          if (value && !stopped) latest.current.onCode(value);
        } catch {
          // A frame that can't be read isn't an error; the next one usually can.
        }
      }
      timer = setTimeout(() => void tick(), FRAME_MS);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(async (media) => {
        if (stopped) return media.getTracks().forEach((t) => t.stop());
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          await video.current.play();
        }
        void tick();
      })
      .catch((err: unknown) => {
        if (stopped) return;
        setRunning(false);
        setError(err instanceof DOMException && err.name === "NotAllowedError" ? "Camera access was refused. Allow it in the browser, or type the ticket ID." : "The camera couldn't start. Type the ticket ID instead.");
      });

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [running, decoder]);

  if (!camera || decoder === null) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-surface px-4 py-3 text-[13px] text-zinc-600">
        <CameraOff className="size-4 shrink-0" />
        {camera ? "This browser can't read QR codes. Type the ticket ID below." : "No camera access here. Open this page in Chrome, Safari, Edge or Firefox, or type the ticket ID below."}
      </p>
    );
  }
  if (!decoder) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-surface">
      {running ? (
        <div className="relative aspect-square max-h-[60vh] w-full bg-black">
          <video ref={video} muted playsInline className="size-full object-cover" aria-label="Camera preview" />
          <span className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-surface/80" aria-hidden />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError("");
            setRunning(true);
          }}
          className="flex h-16 w-full items-center justify-center gap-2 text-base font-semibold text-brand-accent cursor-pointer"
        >
          <Camera className="size-5" /> Start camera
        </button>
      )}
      {running && (
        <button type="button" onClick={() => setRunning(false)} className="h-12 w-full border-t border-zinc-100 text-sm font-medium text-zinc-700 cursor-pointer">
          Stop camera
        </button>
      )}
      {error && (
        <p role="alert" className="border-t border-zinc-100 px-4 py-3 text-[13px] text-hex-ba1a1a">
          {error}
        </p>
      )}
    </div>
  );
}
