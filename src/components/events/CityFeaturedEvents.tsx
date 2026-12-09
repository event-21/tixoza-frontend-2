"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import type { FeaturedEvent } from "@/data/events";
import { toFeaturedList } from "@/lib/api/events";
import { getFeaturedEvents } from "@/lib/api/platform";
import { useSelectedCity } from "@/lib/selectedCity";
import { FeaturedEvents } from "./FeaturedEvents";

/**
 * Featured Events for the city picked in the navbar. The server renders the all-cities list (it can't see the
 * choice, which is in localStorage); once a city is picked, that city's featured events replace it. With none
 * featured there, the API returns that city's top sellers; with no events at all in the city, the shelf hides.
 */
export function CityFeaturedEvents({ allCities }: { allCities: FeaturedEvent[] }) {
  const [city] = useSelectedCity();
  const forCity = useQuery({
    queryKey: ["events", "featured", city],
    queryFn: () => getFeaturedEvents({ city: city ?? undefined, limit: 10 }).then(toFeaturedList),
    enabled: !!city,
    staleTime: 5 * 60_000,
  });

  if (!city) return <FeaturedEvents events={allCities} />;
  // Hold the space quietly while the city's list loads rather than flash other cities' events.
  if (forCity.isPending) return <div aria-busy="true" className="min-h-[300px] sm:min-h-[420px]" />;
  // If the city request fails, keep showing the all-cities list instead of an empty gap.
  return <FeaturedEvents events={forCity.data ?? allCities} />;
}
