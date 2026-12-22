"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { isAdmin, isOrganizer, ORGANIZER_DASHBOARD } from "@/lib/organizer";
import { useAuthStatus, useCurrentUser } from "@/lib/session";

/** While the account loads: the page's own layout in skeleton form, not a spinner. */
const Spinner = () => <DashboardSkeleton className="mx-auto max-w-[1440px] p-4 sm:p-6" />;

/** Admin portal gate: signed-out users get the 401 login screen, attendees a "not an organizer" notice (organizers and admins pass on to AdminOnly). */
export function OrganizerGate({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();
  const me = useCurrentUser();

  if (status === "loading" || (status === "signed-in" && me.isPending)) return <Spinner />;
  if (status === "signed-out") {
    // StatusScreen's ticket notches are white, so it sits on white rather than the portal's grey.
    return (
      <div className="bg-surface">
        <StatusScreen code={401} />
      </div>
    );
  }
  if (!isOrganizer(me.data)) {
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-blush">
          <ShieldAlert className="size-7 text-brand-accent" />
        </span>
        <h1 className="mt-5 text-xl font-semibold text-zinc-900">This area is for organizers</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-500">
          {me.isError
            ? "We couldn't load your account. Please try again."
            : `${me.data?.email ?? "This account"} is an attendee account. Become an organizer to host events on TixOza.`}
        </p>
        <Link
          href={ORGANIZER_DASHBOARD}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-accent dark:bg-[#c73f50] px-6 text-sm font-semibold text-white hover:bg-hex-b23546"
        >
          Become an organizer
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

/** Inside OrganizerGate: pages that only make sense for platform admins. The API refuses these calls for anyone else too. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const me = useCurrentUser();
  if (me.isPending) return <Spinner />;
  if (isAdmin(me.data)) return <>{children}</>;
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-blush">
        <ShieldAlert className="size-7 text-brand-accent" />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-zinc-900">Admins only</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-500">This page is for TixOza platform admins.</p>
    </div>
  );
}
