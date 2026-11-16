"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { ChromeContext, SiteChrome } from "@/components/layouts/SiteChrome";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { MockModeBadge } from "@/components/providers/MockModeBadge";
import { AdminOnly, OrganizerGate } from "@/components/portal/OrganizerGate";
import { PortalFooter } from "@/components/portal/PortalFooter";
import { PortalNavbar } from "@/components/portal/PortalNavbar";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { Toaster } from "@/components/ui/sonner";
import { useAuthStatus } from "@/lib/session";

/** Admin portal (/admin): its own top bar and footer instead of the website chrome. Organizers use /organizer. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();

  // The session is only known in the browser, and portal navigation mustn't flash for signed-out visitors.
  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-[#FAF8FF]" aria-busy="true" aria-label="Loading">
        <Loader2 className="size-6 animate-spin text-brand-accent" aria-hidden="true" />
      </div>
    );
  }
  if (status === "signed-out") {
    return (
      <SiteChrome>
        <StatusScreen code={401} />
      </SiteChrome>
    );
  }

  return (
    <QueryProvider>
      <ChromeContext.Provider value>
        <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
          <PortalNavbar />
          <main className="flex-1">
            <OrganizerGate>
              <AdminOnly>{children}</AdminOnly>
            </OrganizerGate>
          </main>
          <PortalFooter />
          <MockModeBadge />
          <Toaster position="bottom-right" />
        </div>
      </ChromeContext.Provider>
    </QueryProvider>
  );
}
