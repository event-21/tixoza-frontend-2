"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { formatCardDate } from "@/data/events";
import { listEvents, toEventCard } from "@/lib/api/events";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

const DEBOUNCE_MS = 250;
const MIN_SUGGEST_LENGTH = 2;
const PLACEHOLDER = "Search for events, venues, cities..";

/** Keeps the box in step with the URL. Separate so that reading the URL doesn't take the whole navbar out of static rendering. */
function SyncWithUrl({ onChange }: { onChange: (q: string) => void }) {
  const q = useSearchParams().get("q") ?? "";
  useEffect(() => onChange(q), [q, onChange]);
  return null;
}

/** Header search: Enter opens /events?q=…, and a short list of matches appears while typing. */
export function HeaderSearch({ className, inputClassName, autoFocus }: { className: string; inputClassName: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(value.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const enabled = open && term.length >= MIN_SUGGEST_LENGTH;
  const suggestions = useQuery({
    queryKey: ["events", "suggest", term],
    queryFn: () => listEvents({ q: term, page_size: 5 }).then((r) => r.results.map(toEventCard)),
    enabled,
    retry: false,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    setOpen(false);
    router.push(q ? `/events?q=${encodeURIComponent(q)}` : "/events");
  };

  return (
    <form ref={boxRef} role="search" onSubmit={submit} className={`relative ${className}`}>
      <Suspense fallback={null}>
        <SyncWithUrl onChange={setValue} />
      </Suspense>
      <Search className="size-4 text-brand-accent mr-2 shrink-0" aria-hidden="true" />
      <input
        type="search"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        placeholder={PLACEHOLDER}
        aria-label="Search events"
        className={`w-full bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden ${inputClassName}`}
      />
      {value && (
        <button type="button" onClick={() => setValue("")} aria-label="Clear search" className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer">
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {enabled && suggestions.isPending && (
        <SkeletonRegion label="Searching events" className="absolute left-0 top-[calc(100%+6px)] z-50 w-[320px] max-w-[calc(100vw-32px)] space-y-1 overflow-hidden rounded-xl border border-slate-200 bg-surface py-2 shadow-[0_12px_40px_rgba(15,23,42,0.12)]">
          {["w-3/4", "w-2/3", "w-4/5"].map((w) => (
            <div key={w} className="space-y-1.5 px-3 py-1.5">
              <Bone className={`h-3.5 ${w}`} />
              <Bone className="h-2.5 w-1/2" />
            </div>
          ))}
        </SkeletonRegion>
      )}
      {enabled && suggestions.data && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[320px] max-w-[calc(100vw-32px)] overflow-hidden rounded-xl border border-slate-200 bg-surface py-1 shadow-[0_12px_40px_rgba(15,23,42,0.12)]">
          {suggestions.data.length === 0 && <p className="px-3 py-2.5 text-xs text-slate-500">No events match “{term}”</p>}
          {suggestions.data.map((event) => (
            <Link key={event.id} href={`/events/${event.id}`} onClick={() => setOpen(false)} className="block px-3 py-2 hover:bg-rose-50">
              <span className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{event.title}</span>
                {event.ended && <span className="shrink-0 rounded-[3px] bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-600">Ended</span>}
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                {formatCardDate(event.startsAt)} • {event.venue}
              </span>
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
