"use client";

import React, { createContext, useContext } from "react";
import { WebsiteNavbar } from "@/components/layouts/WebsiteNavbar";
import { WebsiteFooter } from "@/components/layouts/WebsiteFooter";
import { MobileBottomNav } from "@/components/layouts/MobileBottomNav";
import { ScrollToTop } from "@/components/layouts/ScrollToTop";
import { MockModeBadge } from "@/components/providers/MockModeBadge";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/sonner";
import { AppInstallPrompt } from "@/components/pwa/AppInstallPrompt";

/**
 * True inside a layout that already draws its navbar and footer. The root 404/401 pages bring their own chrome for
 * unmatched URLs, but notFound() from a page renders them inside that page's layout.
 */
export const ChromeContext = createContext(false);

/** Navbar + footer + mobile tab bar. Used by the website layout and by root-level status pages (404/401). */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const hasChrome = useContext(ChromeContext);
  if (hasChrome) return <>{children}</>;
  return (
    <QueryProvider>
      <ChromeContext.Provider value>
        <ScrollToTop />
        <div className="flex flex-col min-h-screen bg-surface">
          <WebsiteNavbar />
          <main className="flex-1">{children}</main>
          <WebsiteFooter />
          <MobileBottomNav />
          <MockModeBadge />
          <Toaster />
          <AppInstallPrompt />
        </div>
      </ChromeContext.Provider>
    </QueryProvider>
  );
}
