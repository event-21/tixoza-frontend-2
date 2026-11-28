// The TixOza Scanner app: a separate installable app for gate staff, scoped to /scan.
// Linked from the scanner's layout, so installing from /scan gives its own icon and opens straight into the scanner.
export const dynamic = "force-static";

const manifest = {
  id: "/scan",
  name: "TixOza Scanner",
  short_name: "Scanner",
  description: "Check in TixOza tickets at the gate by scanning their QR codes, online or offline.",
  start_url: "/scan",
  scope: "/scan",
  display: "standalone",
  orientation: "portrait",
  background_color: "#fafafa",
  theme_color: "#c73f50",
  categories: ["business", "productivity"],
  icons: [
    { src: "/icons/scanner-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/scanner-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/scanner-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

export function GET() {
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
