"use client";

import React from "react";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { MockModeBadge } from "@/components/providers/MockModeBadge";
import { OrganizerGate } from "@/components/portal/OrganizerGate";
import { PortalFooter } from "@/components/portal/PortalFooter";
import { PortalNavbar } from "@/components/portal/PortalNavbar";
import { Toaster } from "@/components/ui/sonner";

/** Organizer portal: its own top bar and footer instead of the website chrome. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <div className="flex min-h-screen flex-col bg-[#FAF9FB]">
        <PortalNavbar />
        <main className="flex-1">
          <OrganizerGate>{children}</OrganizerGate>
        </main>
        <PortalFooter />
        <MockModeBadge />
        <Toaster position="bottom-right" />
      </div>
    </QueryProvider>
  );
}
