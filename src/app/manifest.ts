import type { MetadataRoute } from "next";

/** The TixOza app (whole site). Served at /manifest.webmanifest and linked on every page except the scanner. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TixOza – Live Events",
    short_name: "TixOza",
    description: "Discover, book and enjoy concerts, comedy, sports and more near you. Your tickets, always on your phone.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#c73f50",
    categories: ["entertainment", "events", "lifestyle"],
    icons: [
      { src: "/icons/tixoza-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/tixoza-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/tixoza-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Explore Events", url: "/events", icons: [{ src: "/icons/tixoza-192.png", sizes: "192x192" }] },
      { name: "My Tickets", url: "/tickets", icons: [{ src: "/icons/tixoza-192.png", sizes: "192x192" }] },
    ],
  };
}
