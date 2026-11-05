"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Search, X, Check, Building2, Globe } from "lucide-react";
import { getEventsMeta } from "@/lib/api/platform";
import { ALL_CITIES } from "@/lib/selectedCity";

interface CitySelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** null = all cities */
  selectedCity: string | null;
  onSelectCity: (city: string | null) => void;
}

interface CityOption {
  name: string;
  /** Only when events/meta gives a count for the city */
  count?: number;
}

function CityCard({
  name,
  note,
  icon: Icon,
  selected,
  onPick,
}: {
  name: string;
  note?: string;
  icon: React.ComponentType<{ className?: string }>;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`relative h-24 short:h-20 rounded-2xl p-2.5 flex flex-col justify-between items-start transition-all cursor-pointer text-left ${
        selected
          ? "bg-rose-50/70 outline outline-1 outline-offset-[-1px] outline-red-500 shadow-sm"
          : "bg-white outline outline-1 outline-offset-[-1px] outline-zinc-200 hover:outline-red-300 hover:bg-rose-50/20"
      }`}
    >
      {/* Top Icon and Selected Checkmark */}
      <div className="w-full flex items-center justify-between">
        <div
          className={`size-8 rounded-lg flex items-center justify-center ${
            selected ? "bg-white/90 outline outline-1 outline-offset-[-1px] outline-rose-200 text-red-500" : "bg-zinc-100 text-zinc-600"
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>

        {selected && (
          <div className="size-5 bg-red-500 rounded-full flex items-center justify-center text-white shadow-2xs">
            <Check className="w-3 h-3 stroke-[3]" />
          </div>
        )}
      </div>

      {/* City Name & Event Count */}
      <div className="w-full space-y-0.5">
        <div className={`text-sm font-medium font-['Roboto'] leading-4 truncate ${selected ? "text-zinc-950 font-bold" : "text-zinc-800"}`}>{name}</div>
        {note && (
          <div className="flex items-center gap-1">
            {selected && <span className="size-1.5 bg-red-500 rounded-full" />}
            <span className={`text-[10px] font-normal font-['Roboto'] leading-3 ${selected ? "text-red-500 font-semibold" : "text-zinc-400"}`}>{note}</span>
          </div>
        )}
      </div>
    </button>
  );
}

export function CitySelectModal({ isOpen, onClose, selectedCity, onSelectCity }: CitySelectModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const meta = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false, enabled: isOpen });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const handleCityPick = (city: string | null) => {
    onSelectCity(city);
    onClose();
  };

  // `cities` lists every city; `city_counts` may be empty or cover only some of them.
  const counts = new Map(meta.data?.city_counts?.map((c) => [c.city, c.count]));
  const allOptions: CityOption[] = [...new Set([...(meta.data?.cities ?? []), ...counts.keys()])].map((name) => ({ name, count: counts.get(name) }));
  const query = searchQuery.toLowerCase().trim();
  const options = allOptions.filter((c) => c.name.toLowerCase().includes(query));

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-xs animate-fadeIn select-none overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} aria-label="Close modal" />

      {/* Outer Layer: w-[1150px] with Figma gradient and red border */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-title"
        className="relative w-full max-w-[1150px] bg-gradient-to-br from-pink-950/30 to-red-500/30 p-2 sm:p-2.5 rounded-3xl border border-red-500 shadow-2xl z-10 animate-scaleUp my-auto max-h-[95vh] overflow-y-auto"
      >
        {/* Inner White Card */}
        <div className="relative w-full bg-white rounded-3xl p-5 sm:p-7 sm:short:p-5 font-['Roboto',sans-serif] space-y-4 sm:space-y-5 sm:short:space-y-3">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 bg-rose-50 rounded-xl outline outline-1 outline-offset-[-1px] outline-rose-100 flex items-center justify-center text-red-500 shadow-2xs">
                <MapPin className="w-5 h-5 text-red-500 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="city-title" className="text-zinc-900 text-xl sm:text-2xl font-extrabold font-['Roboto'] leading-6">
                    Select Your City
                  </h2>
                  {allOptions.length > 0 && (
                    <span className="bg-zinc-100 rounded-lg border border-zinc-200 px-2 py-0.5 text-zinc-600 text-[10px] font-semibold font-['Roboto'] leading-[10px]">
                      {allOptions.length} {allOptions.length === 1 ? "Location" : "Locations"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="size-9 bg-zinc-100 hover:bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 hover:text-black transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search */}
          <div className="w-full sm:max-w-[523px] h-10 bg-white rounded-[10px] border border-red-500 px-3.5 flex items-center gap-2 focus-within:ring-1 focus-within:ring-red-500 transition-all">
            <Search className="w-4 h-4 text-red-500 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for your city"
              aria-label="Search for your city"
              className="w-full bg-transparent text-xs text-zinc-800 placeholder-zinc-400 outline-none font-['Roboto'] leading-3"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear city search" className="text-zinc-400 hover:text-zinc-600 p-0.5">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Currently Exploring Info Bar */}
          <div className="w-full bg-rose-50 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border border-rose-100">
            <div className="flex items-center gap-2">
              <span className="size-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-zinc-600 text-xs font-normal font-['Roboto'] leading-3">Currently exploring:</span>
              <span className="text-red-500 text-xs font-semibold font-['Roboto'] underline leading-3">{selectedCity ?? ALL_CITIES}</span>
            </div>
            <div className="text-zinc-400 text-xs font-normal font-['Roboto'] leading-3 hidden sm:block">Instant switch · No reload required</div>
          </div>

          {/* Cities from events/meta */}
          <div className="space-y-2.5">
            <div className="text-zinc-800 text-xs font-semibold font-['Roboto'] uppercase leading-3 tracking-wide">Cities with events</div>
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2.5">
              {!query && <CityCard name={ALL_CITIES} icon={Globe} selected={selectedCity === null} onPick={() => handleCityPick(null)} />}
              {options.map((city) => (
                <CityCard
                  key={city.name}
                  name={city.name}
                  note={city.count === undefined ? undefined : `${city.count} ${city.count === 1 ? "Event" : "Events"}`}
                  icon={Building2}
                  selected={selectedCity?.toLowerCase() === city.name.toLowerCase()}
                  onPick={() => handleCityPick(city.name)}
                />
              ))}
            </div>
            {meta.isLoading && <p className="text-xs text-zinc-500">Loading cities…</p>}
            {meta.isError && (
              <p role="alert" className="text-xs text-zinc-500">
                Couldn&apos;t load cities.{" "}
                <button type="button" onClick={() => meta.refetch()} className="font-semibold text-red-500 hover:underline cursor-pointer">
                  Try again
                </button>
              </p>
            )}
            {meta.isSuccess && query && options.length === 0 && <p className="text-xs text-zinc-500">No events in a city matching “{searchQuery.trim()}”.</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
