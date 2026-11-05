import React from "react";
import { HomeContent } from "@/components/home/HomeContent";
import { loadHomeEvents } from "@/lib/homeEvents";

export default async function HomePage() {
  return <HomeContent allCities={await loadHomeEvents()} />;
}
