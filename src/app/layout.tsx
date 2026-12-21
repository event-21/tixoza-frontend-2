import type { Metadata, Viewport } from "next";
import "./globals.css";
import { NavigationProgress } from "@/components/layouts/NavigationProgress";
import { PwaSetup } from "@/components/pwa/PwaSetup";
import { PressFeedback } from "@/components/layouts/PressFeedback";
import { ThemeProvider } from "@/components/providers/ThemeProvider";

export const metadata: Metadata = {
  title: "TixOza | Discover & Book Unforgettable Live Events",
  description:
    "Your gateway to unforgettable experiences. Discover, book and enjoy the best concerts, festivals, sports, comedy shows, and events around you.",
  // Installable app (PWA): the manifest comes from app/manifest.ts; these cover iPhone/iPad home-screen installs.
  applicationName: "TixOza",
  appleWebApp: { capable: true, title: "TixOza", statusBarStyle: "default" },
  icons: { apple: "/icons/tixoza-apple-180.png" },
};

export const viewport: Viewport = { themeColor: "#c73f50" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Martel+Sans:wght@200;300;400;600;700;800;900&family=Roboto:ital,wght@0,100..900;1,100..900&family=Roboto+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before React loads.
          This only ignores attribute differences on <body> itself; mismatches inside it are still reported. */}
      <body className="bg-surface text-slate-900 min-h-screen font-['Roboto',sans-serif] antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <PwaSetup />
          <PressFeedback />
          <NavigationProgress />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
