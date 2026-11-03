"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  MapPin,
  Search,
  Crosshair,
  X,
  Check,
  Building2,
  Landmark,
  Palmtree,
} from "lucide-react";

interface CitySelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
}

interface MetroCity {
  name: string;
  events: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface RegionGroup {
  title: string;
  tier: string;
  cities: { name: string; events: string }[];
}

const POPULAR_METROS: MetroCity[] = [
  { name: "Ahmedabad", events: "85+ Events", icon: Landmark },
  { name: "Mumbai", events: "140+ Events", icon: Building2 },
  { name: "Delhi", events: "120+ Events", icon: Landmark },
  { name: "Bengaluru", events: "95+ Events", icon: Building2 },
  { name: "Pune", events: "55+ Events", icon: Building2 },
  { name: "Hyderabad", events: "60+ Events", icon: Landmark },
  { name: "Surat", events: "38+ Events", icon: Building2 },
  { name: "Goa", events: "70+ Events", icon: Palmtree },
  { name: "Kolkata", events: "45+ Events", icon: Landmark },
  { name: "Chennai", events: "34+ Events", icon: Landmark },
];

const REGION_GROUPS: RegionGroup[] = [
  {
    title: "GUJARAT KEY HUBS",
    tier: "TIER 2",
    cities: [
      { name: "Vadodara", events: "24 Events" },
      { name: "Rajkot", events: "18 Events" },
      { name: "Gandhinagar", events: "16 Events" },
      { name: "Bhavnagar", events: "9 Events" },
      { name: "Jamnagar", events: "7 Events" },
      { name: "Junagadh", events: "5 Events" },
    ],
  },
  {
    title: "GUJARAT EMERGING",
    tier: "TIER 3",
    cities: [
      { name: "Anand (Vidyanagar)", events: "12 Events" },
      { name: "Navsari", events: "6 Events" },
      { name: "Vapi", events: "8 Events" },
      { name: "Morbi", events: "4 Events" },
      { name: "Mehsana", events: "5 Events" },
      { name: "Gandhidham (Kutch)", events: "6 Events" },
    ],
  },
  {
    title: "NATIONAL TOUR STOPS",
    tier: "INDIA",
    cities: [
      { name: "Jaipur", events: "28 Events" },
      { name: "Udaipur", events: "22 Events" },
      { name: "Indore", events: "19 Events" },
      { name: "Bhopal", events: "14 Events" },
      { name: "Chandigarh", events: "25 Events" },
      { name: "Kochi", events: "17 Events" },
    ],
  },
];

export function CitySelectModal({
  isOpen,
  onClose,
  selectedCity,
  onSelectCity,
}: CitySelectModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);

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

  const handleCityPick = (cityName: string) => {
    onSelectCity(cityName);
    onClose();
  };

  const handleDetectLocation = () => {
    onSelectCity("Ahmedabad");
    onClose();
  };

  const query = searchQuery.toLowerCase().trim();

  const filteredMetros = POPULAR_METROS.filter((c) =>
    c.name.toLowerCase().includes(query)
  );

  const filteredGroups = REGION_GROUPS.map((group) => ({
    ...group,
    cities: group.cities.filter((c) => c.name.toLowerCase().includes(query)),
  })).filter((group) => group.cities.length > 0);

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-xs animate-fadeIn select-none overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={onClose}
        aria-label="Close modal"
      />

      {/* Outer Layer: w-[1150px] with Figma gradient and red border */}
      <div className="relative w-full max-w-[1150px] bg-gradient-to-br from-pink-950/30 to-red-500/30 p-2 sm:p-2.5 rounded-3xl border border-red-500 shadow-2xl z-10 animate-scaleUp my-auto max-h-[95vh] overflow-y-auto">
        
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
                  <h2 className="text-zinc-900 text-xl sm:text-2xl font-extrabold font-['Roboto'] leading-6">
                    Select Your City
                  </h2>
                  <span className="bg-zinc-100 rounded-lg border border-zinc-200 px-2 py-0.5 text-zinc-600 text-[10px] font-semibold font-['Roboto'] leading-[10px]">
                    24 Locations
                  </span>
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

          {/* Search & Detect Location Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
            {/* Search Input */}
            <div className="w-full sm:max-w-[523px] h-10 bg-white rounded-[10px] border border-red-500 px-3.5 flex items-center gap-2 focus-within:ring-1 focus-within:ring-red-500 transition-all">
              <Search className="w-4 h-4 text-red-500 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for your city (e.g. Ahmedabad, Mumbai, Surat...)"
                className="w-full bg-transparent text-xs text-zinc-800 placeholder-zinc-400 outline-none font-['Roboto'] leading-3"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-zinc-400 hover:text-zinc-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Detect My Location Button */}
            <button
              type="button"
              onClick={handleDetectLocation}
              className="h-10 sm:h-9 px-4 bg-pink-100 rounded-[10px] border border-rose-200 flex items-center justify-center gap-2 hover:bg-pink-200/80 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Crosshair className="size-4 text-red-500" />
              <span className="text-red-500 text-xs font-medium font-['Roboto'] leading-3">
                Detect My Location
              </span>
            </button>
          </div>

          {/* Currently Exploring Info Bar */}
          <div className="w-full bg-rose-50 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border border-rose-100">
            <div className="flex items-center gap-2">
              <span className="size-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-zinc-600 text-xs font-normal font-['Roboto'] leading-3">
                Currently exploring:
              </span>
              <span className="text-red-500 text-xs font-semibold font-['Roboto'] underline leading-3">
                {selectedCity}, India
              </span>
            </div>
            <div className="text-zinc-400 text-xs font-normal font-['Roboto'] leading-3 hidden sm:block">
              Instant switch · No reload required
            </div>
          </div>

          {/* Section 1: POPULAR METROS & EVENT HUBS (Top 10) */}
          {filteredMetros.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-800 text-xs font-semibold font-['Roboto'] uppercase leading-3 tracking-wide">
                    POPULAR METROS &amp; EVENT HUBS
                  </span>
                  <span className="bg-rose-50 text-red-500 text-[10px] font-medium font-['Roboto'] px-1.5 py-0.5 rounded-sm">
                    Top 10
                  </span>
                </div>
                <span className="text-zinc-400 text-[10px] font-normal font-['Roboto'] leading-[10px] hidden sm:inline">
                  Selected cities unlock local lineups
                </span>
              </div>

              {/* 10 Grid Square Cards */}
              <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
                {filteredMetros.map((city) => {
                  const isSelected = selectedCity.toLowerCase() === city.name.toLowerCase();
                  const Icon = city.icon;

                  return (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => handleCityPick(city.name)}
                      className={`relative h-24 short:h-20 rounded-2xl p-2.5 flex flex-col justify-between items-start transition-all cursor-pointer text-left ${
                        isSelected
                          ? "bg-rose-50/70 outline outline-1 outline-offset-[-1px] outline-red-500 shadow-sm"
                          : "bg-white outline outline-1 outline-offset-[-1px] outline-zinc-200 hover:outline-red-300 hover:bg-rose-50/20"
                      }`}
                    >
                      {/* Top Icon and Selected Checkmark */}
                      <div className="w-full flex items-center justify-between">
                        <div
                          className={`size-8 rounded-lg flex items-center justify-center ${
                            isSelected
                              ? "bg-white/90 outline outline-1 outline-offset-[-1px] outline-rose-200 text-red-500"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        {isSelected && (
                          <div className="size-5 bg-red-500 rounded-full flex items-center justify-center text-white shadow-2xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      {/* City Name & Event Count */}
                      <div className="w-full space-y-0.5">
                        <div
                          className={`text-sm font-medium font-['Roboto'] leading-4 truncate ${
                            isSelected ? "text-zinc-950 font-bold" : "text-zinc-800"
                          }`}
                        >
                          {city.name}
                        </div>
                        <div className="flex items-center gap-1">
                          {isSelected && <span className="size-1.5 bg-red-500 rounded-full" />}
                          <span
                            className={`text-[10px] font-normal font-['Roboto'] leading-3 ${
                              isSelected ? "text-red-500 font-semibold" : "text-zinc-400"
                            }`}
                          >
                            {city.events}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 2: OTHER CITIES & REGIONS (3 Tiers) */}
          {filteredGroups.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-800 text-xs font-bold font-['Roboto'] uppercase leading-3 tracking-wide">
                    OTHER CITIES &amp; REGIONS
                  </span>
                  <span className="bg-zinc-100 text-zinc-600 text-[10px] font-semibold font-['Roboto'] px-1.5 py-0.5 rounded-sm">
                    20+ Locations
                  </span>
                </div>
                <span className="text-zinc-400 text-[10px] font-normal font-['Roboto'] leading-[10px] hidden sm:inline">
                  Click any city to switch view
                </span>
              </div>

              {/* 3 Columns Tier Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                {filteredGroups.map((group) => (
                  <div
                    key={group.title}
                    className="p-3.5 short:p-3 bg-neutral-50/70 rounded-2xl outline outline-1 outline-offset-[-1px] outline-zinc-200/80 flex flex-col gap-2.5 short:gap-2 shadow-2xs"
                  >
                    {/* Tier Group Header */}
                    <div className="pb-1 border-b border-zinc-200/60 flex justify-between items-center">
                      <div className="flex items-center gap-1.5">
                        <span className="size-1.5 bg-red-500 rounded-full" />
                        <span className="text-red-500 text-xs font-semibold font-['Roboto'] uppercase leading-4 tracking-wide">
                          {group.title}
                        </span>
                      </div>
                      <span className="text-zinc-500 text-xs font-semibold font-['Roboto'] uppercase leading-4 tracking-wide">
                        {group.tier}
                      </span>
                    </div>

                    {/* City List */}
                    <div className="flex flex-col gap-1">
                      {group.cities.map((city) => {
                        const isSelected =
                          selectedCity.toLowerCase() === city.name.toLowerCase();

                        return (
                          <button
                            key={city.name}
                            type="button"
                            onClick={() => handleCityPick(city.name)}
                            className={`w-full px-2.5 py-1.5 short:py-1 rounded-lg flex justify-between items-center transition-all cursor-pointer text-left ${
                              isSelected
                                ? "bg-rose-100/70 text-red-600 font-bold"
                                : "hover:bg-white hover:shadow-2xs text-zinc-700"
                            }`}
                          >
                            <span className="text-xs font-medium font-['Roboto'] leading-4">
                              {city.name}
                            </span>
                            <span
                              className={`text-[10px] font-normal font-['Roboto'] leading-4 ${
                                isSelected ? "text-red-500 font-semibold" : "text-zinc-400"
                              }`}
                            >
                              {city.events}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>,
    document.body
  );
}
