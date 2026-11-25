"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { ADMIN_DASHBOARD, isAdmin, isOrganizerOnly } from "@/lib/organizer";
import { useAuthStatus, useCurrentUser } from "@/lib/session";
import { LinkButton } from "./ui/kit";

/** While the session loads: the dashboard's shape, inside the same page width. */
const LoadingSkeleton = () => (
  <div className="min-h-[60vh] bg-page">
    <DashboardSkeleton className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 xl:px-[100px]" />
  </div>
);

/**
 * Organizer flow pages: signed-out visitors get the 401 screen, admins are sent to their own portal, attendees are told
 * how to become an organizer. The backend still checks every call.
 */
export function OrganizerOnly({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();
  const me = useCurrentUser();

  if (status === "loading" || (status === "signed-in" && me.isPending)) return <LoadingSkeleton />;
  if (status === "signed-out") return <StatusScreen code={401} />;
  if (isOrganizerOnly(me.data)) return <>{children}</>;

  const admin = isAdmin(me.data);
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center font-['Roboto',sans-serif]">
      <span className="grid size-14 place-items-center rounded-full bg-blush">
        <ShieldAlert className="size-7 text-brand-accent" />
      </span>
      <h1 className="mt-5 text-xl font-bold text-ink">{admin ? "This is the organizer area" : "This area is for organizers"}</h1>
      <p className="mt-2 text-sm leading-6 text-body">
        {me.isError ? "We couldn't load your account. Please try again." : admin ? "Admin accounts manage the platform from the admin portal." : "Become an organizer to host events on TixOza."}
      </p>
      <LinkButton href={admin ? ADMIN_DASHBOARD : "/organizer"} className="mt-6">
        {admin ? "Open admin portal" : "Become an organizer"}
      </LinkButton>
    </div>
  );
}
