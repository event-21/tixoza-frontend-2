import type { Metadata, Viewport } from "next";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/sonner";
import { ScannerInstallBanner } from "@/components/pwa/ScannerInstallBanner";

export const metadata: Metadata = {
  title: "Gate Scanner | TixOza",
  robots: { index: false },
  // Its own installable app (TixOza Scanner), separate from the TixOza app.
  manifest: "/scan/manifest.webmanifest",
  applicationName: "TixOza Scanner",
  appleWebApp: { capable: true, title: "Scanner", statusBarStyle: "default" },
  icons: { apple: "/icons/scanner-apple-180.png" },
};

export const viewport: Viewport = { themeColor: "#c73f50" };

export default function ScanLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <ScannerInstallBanner />
      {children}
      <Toaster position="top-center" />
    </QueryProvider>
  );
}
