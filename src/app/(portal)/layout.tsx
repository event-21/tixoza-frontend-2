"use client";

import React from "react";
import { ChromeContext, SiteChrome } from "@/components/layouts/SiteChrome";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { MockModeBadge } from "@/components/providers/MockModeBadge";
import { AdminOnly, OrganizerGate } from "@/components/portal/OrganizerGate";
import { PortalFooter } from "@/components/portal/PortalFooter";
import { PortalNavbar } from "@/components/portal/PortalNavbar";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { Toaster } from "@/components/ui/sonner";
import { useAuthStatus } from "@/lib/session";
import { Bone, DashboardSkeleton } from "@/components/ui/skeletons";

/** Admin portal (/admin): its own top bar and footer instead of the website chrome. Organizers use /organizer. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();

  // The session is only known in the browser, and portal navigation mustn't flash for signed-out visitors.
  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col bg-hex-faf8ff">
        {/* Top bar placeholder: logo, nav links, account. */}
        <div className="flex h-16 items-center gap-6 border-b border-zinc-200 bg-surface px-4 sm:px-6" aria-hidden="true">
          <Bone className="h-7 w-28" />
          <div className="hidden flex-1 items-center gap-5 lg:flex">
            {Array.from({ length: 6 }, (_, i) => (
              <Bone key={i} className="h-4 w-20" />
            ))}
          </div>
          <Bone className="ml-auto size-9 rounded-full" />
        </div>
        <DashboardSkeleton className="mx-auto max-w-[1440px] p-4 sm:p-6" />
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
        <div className="flex min-h-screen flex-col bg-hex-faf8ff">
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
