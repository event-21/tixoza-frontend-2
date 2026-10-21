"use client";

import React from "react";
import { WebsiteNavbar } from "@/components/layouts/WebsiteNavbar";
import { WebsiteFooter } from "@/components/layouts/WebsiteFooter";
import { MobileBottomNav } from "@/components/layouts/MobileBottomNav";
import { MockModeBadge } from "@/components/providers/MockModeBadge";
import { QueryProvider } from "@/components/providers/QueryProvider";

/** Navbar + footer + mobile tab bar. Used by the website layout and by root-level status pages (404/401). */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <div className="flex flex-col min-h-screen bg-white">
        <WebsiteNavbar />
        <main className="flex-1">{children}</main>
        <WebsiteFooter />
        <MobileBottomNav />
        <MockModeBadge />
      </div>
    </QueryProvider>
  );
}
