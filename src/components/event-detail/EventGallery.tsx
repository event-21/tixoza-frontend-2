"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { EventDetail } from "@/data/eventDetails";

/** "Photos" section: a row of thumbnails (swipeable on phones); a tap opens the photo full screen. */
export function EventGallery({ event }: { event: EventDetail }) {
  const photos = event.gallery ?? [];
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length < 2) return null;

  return (
    <section aria-labelledby="photos-title" className="mt-6 sm:mt-8">
      <h2 id="photos-title" className="text-lg sm:text-xl font-bold leading-7 tracking-[-0.01em] text-slate-900">
        Photos <span className="text-sm font-medium text-slate-400">({photos.length})</span>
      </h2>
      {/* Phones: a swipeable strip that shows the next photo peeking in. sm+: a grid. */}
      <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0">
        {photos.map((p, i) => (
          <li key={p.src} className="w-[72%] shrink-0 snap-start sm:w-auto">
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1} of ${photos.length}`}
              className="group block aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
            >
              <img
                src={p.src}
                alt={p.caption || `${event.title}, photo ${i + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox photos={photos} title={event.title} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Lightbox({
  photos,
  title,
  start,
  onClose,
}: {
  photos: { src: string; caption: string }[];
  title: string;
  start: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipeFrom = useRef<number | null>(null);
  const go = useCallback((step: number) => setIndex((i) => (i + step + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      back?.focus();
    };
  }, [go, onClose]);

  const photo = photos[index];
  const arrow =
    "absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/30 sm:grid";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photos`}
      className="fixed inset-0 z-[100] flex flex-col bg-black/92"
      onClick={onClose}
      onPointerDown={(e) => (swipeFrom.current = e.clientX)}
      onPointerUp={(e) => {
        const from = swipeFrom.current;
        swipeFrom.current = null;
        if (from !== null && Math.abs(e.clientX - from) > 50) go(e.clientX < from ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <span className="text-sm font-medium tabular-nums">
          {index + 1} / {photos.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close photos"
          className="grid size-10 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/30"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6 sm:px-20">
        <img
          src={photo.src}
          alt={photo.caption || `${title}, photo ${index + 1}`}
          draggable={false}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full select-none rounded-lg object-contain"
        />
        <button type="button" onClick={(e) => (e.stopPropagation(), go(-1))} aria-label="Previous photo" className={`${arrow} left-4`}>
          <ChevronLeft className="size-6" aria-hidden="true" />
        </button>
        <button type="button" onClick={(e) => (e.stopPropagation(), go(1))} aria-label="Next photo" className={`${arrow} right-4`}>
          <ChevronRight className="size-6" aria-hidden="true" />
        </button>
      </div>
      {photo.caption && <p className="px-4 pb-5 text-center text-sm text-white/80">{photo.caption}</p>}
    </div>,
    document.body,
  );
}
