"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, Crosshair, Loader2, MapPin, X } from "lucide-react";
import { CityLandmarkIcon } from "./CityLandmarkIcon";
import { toast } from "sonner";
import { getEventsMeta } from "@/lib/api/platform";
import { ALL_CITIES } from "@/lib/selectedCity";
import { useFitVisibleScreen } from "@/lib/useFitVisibleScreen";

interface CitySelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** null = all cities */
  selectedCity: string | null;
  onSelectCity: (city: string | null) => void;
}

interface City {
  /** What the events API filters on (`location`) */
  name: string;
  /** Shown in lists when it differs from `name`, e.g. "Anand (Vidyanagar)" */
  label?: string;
  state: string;
  lat: number;
  lng: number;
  /** Landmark icon mask in /public/cities (popular metros only) */
  icon?: string;
}

const POPULAR: City[] = [
  { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, icon: "ahmedabad" },
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, icon: "mumbai" },
  { name: "Delhi", state: "Delhi", lat: 28.6139, lng: 77.209, icon: "delhi" },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, icon: "bengaluru" },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, icon: "pune" },
  { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, icon: "hyderabad" },
  { name: "Surat", state: "Gujarat", lat: 21.1702, lng: 72.8311, icon: "surat" },
  { name: "Goa", state: "Goa", lat: 15.4909, lng: 73.8278, icon: "goa" },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, icon: "kolkata" },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, icon: "chennai" },
];

const GROUPS: { title: string; tag: string; cities: City[] }[] = [
  {
    title: "Gujarat Key Hubs",
    tag: "Tier 2",
    cities: [
      { name: "Vadodara", state: "Gujarat", lat: 22.3072, lng: 73.1812 },
      { name: "Rajkot", state: "Gujarat", lat: 22.3039, lng: 70.8022 },
      { name: "Gandhinagar", state: "Gujarat", lat: 23.2156, lng: 72.6369 },
      { name: "Bhavnagar", state: "Gujarat", lat: 21.7645, lng: 72.1519 },
      { name: "Jamnagar", state: "Gujarat", lat: 22.4707, lng: 70.0577 },
      { name: "Junagadh", state: "Gujarat", lat: 21.5222, lng: 70.4579 },
    ],
  },
  {
    title: "Gujarat Emerging",
    tag: "Tier 3",
    cities: [
      { name: "Anand", label: "Anand (Vidyanagar)", state: "Gujarat", lat: 22.5645, lng: 72.9289 },
      { name: "Navsari", state: "Gujarat", lat: 20.9467, lng: 72.952 },
      { name: "Vapi", state: "Gujarat", lat: 20.3893, lng: 72.9106 },
      { name: "Morbi", state: "Gujarat", lat: 22.8173, lng: 70.8377 },
      { name: "Mehsana", state: "Gujarat", lat: 23.588, lng: 72.3693 },
      { name: "Gandhidham", label: "Gandhidham (Kutch)", state: "Gujarat", lat: 23.0753, lng: 70.1337 },
    ],
  },
  {
    title: "National Tour Stops",
    tag: "India",
    cities: [
      { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
      { name: "Udaipur", state: "Rajasthan", lat: 24.5854, lng: 73.7125 },
      { name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
      { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
      { name: "Chandigarh", state: "Chandigarh", lat: 30.7333, lng: 76.7794 },
      { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673 },
    ],
  },
];

const LISTED = [...POPULAR, ...GROUPS.flatMap((g) => g.cities)];
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const findListed = (name: string) => LISTED.find((c) => same(c.name, name));

/** Great-circle distance in km, for "Detect My Location". */
function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** "85 Events" from the API's upcoming-event count; nothing invented when the city has none. */
const countLabel = (count: number | undefined) => (count ? `${count.toLocaleString("en-IN")} ${count === 1 ? "Event" : "Events"}` : "No events yet");

/** Landmark line art as vector SVG (sharp at any size), coloured by the tile's text colour so it follows the selected state. */
function CityIcon({ icon }: { icon: string }) {
  return <CityLandmarkIcon city={icon} />;
}

function MetroCard({ city, count, selected, onPick }: { city: City; count: number | undefined; selected: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`relative flex h-[100px] flex-col items-start rounded-[14px] border pl-[10px] pr-1.5 pt-[10px] text-left transition-colors cursor-pointer ${
        selected ? "border-[#C73F50] bg-[#FFF7F7]" : "border-[#E4E4E7] bg-white hover:border-[#F2B8C2] hover:bg-[#FFFBFB]"
      }`}
    >
      <span className={`grid size-8 place-items-center rounded-lg ${selected ? "border border-[#FECDD3] bg-white text-[#C73F50]" : "bg-[#F4F4F5] text-[#52525B]"}`}>
        {city.icon && <CityIcon icon={city.icon} />}
      </span>
      {selected && (
        <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-[#C73F50] text-white">
          <Check className="size-3 stroke-[3]" aria-hidden="true" />
        </span>
      )}
      <span className="mt-[13px] w-full truncate text-[14px] font-medium leading-5 text-[#18181B]">{city.label ?? city.name}</span>
      <span className={`mt-0.5 flex items-center gap-1 text-[10.5px] leading-[14px] ${selected ? "font-medium text-[#C73F50]" : "text-[#A1A1AA]"}`}>
        {selected && <span className="size-[5px] rounded-full bg-[#C73F50]" aria-hidden="true" />}
        {countLabel(count)}
      </span>
    </button>
  );
}

function CityRow({ city, count, selected, onPick }: { city: City; count: number | undefined; selected: boolean; onPick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        aria-pressed={selected}
        className={`flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-left transition-colors cursor-pointer ${selected ? "bg-[#FFF1F2]" : "hover:bg-white"}`}
      >
        <span className={`truncate text-[12.5px] ${selected ? "font-semibold text-[#C73F50]" : "font-medium text-[#27272A]"}`}>{city.label ?? city.name}</span>
        <span className="ml-3 shrink-0 text-[10px] text-[#A1A1AA]">{countLabel(count)}</span>
      </button>
    </li>
  );
}

function SectionTitle({ title, chip, chipTone, hint }: { title: string; chip: string; chipTone: "pink" | "grey"; hint: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div className="flex items-center gap-2.5">
        <h3 className="text-[12px] font-semibold uppercase leading-4 tracking-[0.06em] text-[#27272A]">{title}</h3>
        <span className={`rounded px-1.5 py-px text-[10px] font-medium leading-[14px] ${chipTone === "pink" ? "bg-[#FFE4E6] text-[#C73F50]" : "bg-[#F4F4F5] text-[#3F3F46]"}`}>{chip}</span>
      </div>
      <span className="hidden self-start text-[10.5px] text-[#A1A1AA] sm:block">{hint}</span>
    </div>
  );
}

export function CitySelectModal({ isOpen, onClose, selectedCity, onSelectCity }: CitySelectModalProps) {
  const [query, setQuery] = useState("");
  const [detecting, setDetecting] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const overlayRef = useFitVisibleScreen<HTMLDivElement>();
  const meta = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false, enabled: isOpen });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    searchRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  // Upcoming-event counts per city, matched case-insensitively.
  const counts = useMemo(() => new Map(meta.data?.city_counts?.map((c) => [c.city.trim().toLowerCase(), c.count])), [meta.data]);
  const countOf = (city: City) => counts.get(city.name.toLowerCase());
  // Cities that have events but aren't in the curated lists still need to be reachable through search.
  const extra: City[] = useMemo(
    () => [...new Set([...(meta.data?.cities ?? []), ...(meta.data?.city_counts ?? []).map((c) => c.city)])].filter((n) => !findListed(n)).map((n) => ({ name: n, state: "", lat: NaN, lng: NaN })),
    [meta.data],
  );

  if (!isOpen || typeof document === "undefined") return null;

  const pick = (city: string | null) => {
    onSelectCity(city);
    setQuery("");
    onClose();
  };
  const isSelected = (city: City) => !!selectedCity && same(city.name, selectedCity);

  const detect = () => {
    if (!navigator.geolocation) {
      toast.error("Location isn't available in this browser.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDetecting(false);
        const nearest = LISTED.reduce((best, c) => (distanceKm(coords.latitude, coords.longitude, c.lat, c.lng) < distanceKm(coords.latitude, coords.longitude, best.lat, best.lng) ? c : best));
        const km = distanceKm(coords.latitude, coords.longitude, nearest.lat, nearest.lng);
        if (km > 150) {
          toast.error("We couldn't find a TixOza city near you. Pick one from the list.");
          return;
        }
        toast.success(`Showing events in ${nearest.label ?? nearest.name}`);
        pick(nearest.name);
      },
      (err) => {
        setDetecting(false);
        toast.error(err.code === err.PERMISSION_DENIED ? "Allow location access to detect your city." : "We couldn't get your location. Pick your city from the list.");
      },
      { timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  };

  const q = query.trim().toLowerCase();
  const results = q ? [...LISTED, ...extra].filter((c) => (c.label ?? c.name).toLowerCase().includes(q) || c.state.toLowerCase().includes(q)) : [];
  const current = selectedCity ? findListed(selectedCity) : undefined;
  const currentLabel = selectedCity ? (current ? `${current.name}, ${current.state}` : selectedCity) : ALL_CITIES;
  const otherCount = GROUPS.reduce((n, g) => n + g.cities.length, 0);

  return createPortal(
    <div ref={overlayRef} className="fixed inset-0 z-[99999] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-xs animate-fadeIn sm:p-5" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-title"
        className="relative my-auto w-full max-w-[1150px] rounded-[26px] border border-red-500 bg-gradient-to-br from-pink-950/30 to-red-500/30 p-2 shadow-2xl animate-scaleUp sm:p-2.5"
      >
        <div className="relative max-h-[calc(var(--vv-height,100vh)-48px)] w-full overflow-y-auto rounded-[20px] bg-white px-4 pb-5 pt-6 font-['Roboto',sans-serif] sm:px-5 sm:pt-[44px]">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-[#FFE4E6] bg-[#FFF1F2] text-[#C73F50]">
                <MapPin className="size-5 stroke-[2]" aria-hidden="true" />
              </span>
              <div className="-mt-[2px]">
                <h2 id="city-title" className="text-[22px] font-extrabold leading-7 tracking-[-0.01em] text-[#111111] sm:text-[24px]">
                  Select Your City
                </h2>
                <span className="mt-0.5 inline-flex h-4 items-center rounded-full border border-[#E4E4E7] bg-[#F4F4F5] px-2 text-[10px] font-semibold text-[#3F3F46]">
                  {LISTED.length + extra.length} Locations
                </span>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mt-[6px] grid size-9 shrink-0 place-items-center rounded-full bg-[#F4F4F5] text-[#52525B] transition-colors hover:bg-[#E4E4E7] hover:text-black cursor-pointer">
              <X className="size-[18px]" />
            </button>
          </div>

          {/* Search + detect */}
          <div className="mt-[6px] flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex h-10 w-full items-center rounded-[10px] border border-[#C73F50] bg-white pl-5 pr-3 focus-within:ring-1 focus-within:ring-[#C73F50] sm:max-w-[523px]">
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) pick(results[0].name);
                }}
                placeholder="Search for your city (e.g. Ahmedabad, Mumbai, Surat...)"
                aria-label="Search for your city"
                className="h-full w-full bg-transparent text-[12px] text-[#27272A] outline-none placeholder:text-[#A1A1AA]"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear city search" className="ml-2 text-[#A1A1AA] hover:text-[#52525B] cursor-pointer">
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={detect}
              disabled={detecting}
              className="flex h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#FED4D8] bg-[#FFEBF2] px-4 text-[12px] font-medium text-[#C73F50] transition-colors hover:bg-[#FFE0EA] disabled:cursor-wait disabled:opacity-70 cursor-pointer sm:w-[168px]"
            >
              {detecting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Crosshair className="size-4" aria-hidden="true" />}
              Detect My Location
            </button>
          </div>

          {/* Currently exploring: full-bleed band */}
          <div className="-mx-4 mt-2.5 flex min-h-[33px] flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-[#FFF1F2] px-4 py-2 sm:-mx-5 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
              <span className="size-2 rounded-full bg-[#10B981]" aria-hidden="true" />
              <span className="text-[#52525B]">Currently exploring:</span>
              <span className="font-semibold text-[#C73F50] underline underline-offset-2">{currentLabel}</span>
              {selectedCity && (
                <button type="button" onClick={() => pick(null)} className="text-[12px] font-medium text-[#52525B] hover:text-[#C73F50] cursor-pointer">
                  · Show all cities
                </button>
              )}
            </div>
            <span className="hidden text-[11.5px] text-[#A1A1AA] sm:block">Instant switch · No reload required</span>
          </div>

          {q ? (
            /* Search results */
            <div className="mt-[22px]">
              <SectionTitle title="Search results" chip={`${results.length} ${results.length === 1 ? "Location" : "Locations"}`} chipTone="grey" hint="Press Enter to pick the first match" />
              {results.length ? (
                <ul className="mt-3 grid gap-x-6 gap-y-0.5 rounded-2xl border border-[#F1F1F2] bg-[#FBFBFB] p-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((c) => (
                    <CityRow key={c.name} city={c} count={countOf(c)} selected={isSelected(c)} onPick={() => pick(c.name)} />
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-2xl border border-[#F1F1F2] bg-[#FBFBFB] px-4 py-8 text-center text-[13px] text-[#71717A]">No city matching “{query.trim()}”.</p>
              )}
            </div>
          ) : (
            <>
              {/* Popular metros */}
              <div className="mt-[18px]">
                <SectionTitle title="Popular Metros & Event Hubs" chip="Top 10" chipTone="pink" hint="Selected cities unlock local lineups" />
                <div className="mt-[10px] grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3 sm:grid-cols-5 lg:grid-cols-10">
                  {POPULAR.map((c) => (
                    <MetroCard key={c.name} city={c} count={countOf(c)} selected={isSelected(c)} onPick={() => pick(c.name)} />
                  ))}
                </div>
              </div>

              {/* Other cities */}
              <div className="mt-[28px]">
                <SectionTitle title="Other Cities & Regions" chip={`${otherCount} Locations`} chipTone="grey" hint="Click any city to switch view" />
                <div className="mt-[12px] grid gap-[26px] md:grid-cols-3">
                  {GROUPS.map((g) => (
                    <section key={g.title} aria-label={g.title} className="rounded-2xl border border-[#F1F1F2] bg-[#FBFBFB] px-3.5 pb-[12px] pt-[14px]">
                      <div className="flex items-center justify-between border-b border-[#F1F1F2] pb-[9px] pl-px pr-1">
                        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#C73F50]">
                          <span className="size-1.5 rounded-full bg-[#C73F50]" aria-hidden="true" />
                          {g.title}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#A1A1AA]">{g.tag}</span>
                      </div>
                      <ul className="mt-[6px] space-y-0">
                        {g.cities.map((c) => (
                          <CityRow key={c.name} city={c} count={countOf(c)} selected={isSelected(c)} onPick={() => pick(c.name)} />
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            </>
          )}

          {meta.isError && (
            <p role="alert" className="mt-3 text-[12px] text-[#71717A]">
              Event counts couldn&apos;t be loaded.{" "}
              <button type="button" onClick={() => meta.refetch()} className="font-semibold text-[#C73F50] hover:underline cursor-pointer">
                Try again
              </button>
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
