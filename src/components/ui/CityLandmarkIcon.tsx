// Landmark pictograms for the popular-city tiles in the city picker. Vector line art (24×24, currentColor),
// so they stay sharp at any size and follow the tile's colour. They replace the old 66px PNG masks that blurred at 22px.
import React from "react";

const PATHS: Record<string, string[]> = {
  // Sidi Saiyyed-style mosque: dome between two minarets
  ahmedabad: [
    "M2 21h20",
    "M6 21v-8h12v8",
    "M8.5 13a3.5 3.5 0 0 1 7 0",
    "M12 9.5V8",
    "M3.5 21V8h2v13",
    "M18.5 21V8h2v13",
    "M3.5 8l1-2 1 2",
    "M18.5 8l1-2 1 2",
    "M10.5 21v-3a1.5 1.5 0 0 1 3 0v3",
  ],
  // Gateway of India: arch with two domed turrets
  mumbai: [
    "M2 21h20",
    "M5 21V10h14v11",
    "M9.5 21v-5a2.5 2.5 0 0 1 5 0v5",
    "M5 10V7h3v3",
    "M16 10V7h3v3",
    "M5 7a1.5 1.5 0 0 1 3 0",
    "M16 7a1.5 1.5 0 0 1 3 0",
    "M10 10a2 2 0 0 1 4 0",
  ],
  // India Gate
  delhi: ["M2 21h20", "M4 21V7h16v14", "M9 21v-7a3 3 0 0 1 6 0v7", "M3 7h18", "M7 7V4h10v3", "M10.5 4a1.5 1.5 0 0 1 3 0"],
  // Vidhana Soudha: dome over a colonnade
  bengaluru: [
    "M2 21h20",
    "M3 21v-2h18v2",
    "M5 19v-6",
    "M8 19v-6",
    "M11 19v-6",
    "M13 19v-6",
    "M16 19v-6",
    "M19 19v-6",
    "M4 13h16",
    "M8 13v-2h8v2",
    "M9 11a3 3 0 0 1 6 0",
    "M12 8V6",
  ],
  // Shaniwar Wada: fort wall with battlements and gate
  pune: ["M2 21h20", "M3 21V11h18v10", "M3 11V9h2v2h2V9h2v2h2V9h2v2h2V9h2v2h2V9h2v2", "M9.5 21v-5a2.5 2.5 0 0 1 5 0v5"],
  // Charminar: central arch between minarets
  hyderabad: [
    "M2 21h20",
    "M4 21V7h3v14",
    "M17 21V7h3v14",
    "M4.5 7a1 1 0 0 1 2 0",
    "M17.5 7a1 1 0 0 1 2 0",
    "M5.5 6V4",
    "M18.5 6V4",
    "M7 21V11h10v10",
    "M10 21v-4a2 2 0 0 1 4 0v4",
    "M10.5 11a1.5 1.5 0 0 1 3 0",
  ],
  // Surat Castle: towers either side of a crenellated wall
  surat: [
    "M2 21h20",
    "M3 21V10h4v11",
    "M17 21V10h4v11",
    "M3 10V8.5h1.3V10h1.4V8.5H7V10",
    "M17 10V8.5h1.3V10h1.4V8.5H21V10",
    "M7 21v-7h10v7",
    "M7 14v-1.5h2V14h2v-1.5h2V14h2v-1.5h2V14",
    "M10.5 21v-3a1.5 1.5 0 0 1 3 0v3",
  ],
  // Basilica of Bom Jesus: church facade with cross
  goa: ["M2 21h20", "M5 21V10h14v11", "M5 10l7-5 7 5", "M12 5V2", "M10.8 3.2h2.4", "M10 21v-4a2 2 0 0 1 4 0v4", "M7.5 13h2v2h-2z", "M14.5 13h2v2h-2z"],
  // Howrah Bridge over the river
  kolkata: [
    "M2 17h20",
    "M6 17V6",
    "M18 17V6",
    "M6 6L2 13",
    "M6 6l6 6",
    "M18 6l-6 6",
    "M18 6l4 7",
    "M2 21c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1",
  ],
  // Temple gopuram
  chennai: [
    "M2 21h20",
    "M5 21v-4h14v4",
    "M6.5 17v-3.5h11V17",
    "M8 13.5V10h8v3.5",
    "M9.5 10V7h5v3",
    "M10.5 7V5.5h3V7",
    "M12 5.5V3.5",
    "M10.5 21v-2.5h3V21",
  ],
};

export function CityLandmarkIcon({ city, className = "size-[22px]" }: { city: string; className?: string }) {
  const paths = PATHS[city];
  if (!paths) return null;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
