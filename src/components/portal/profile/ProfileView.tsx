"use client";

import React from "react";
import Link from "next/link";
import { Crumbs, KeyValues, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { ADMIN_DASHBOARD } from "@/lib/organizer";
import { formatDate } from "@/lib/portal/peopleAdapters";
import { useCurrentUser } from "@/lib/session";
import { AppearanceSettings } from "@/components/ui/AppearanceSettings";

function AccountPanel() {
  const me = useCurrentUser().data;
  return (
    <Panel
      title="Account"
      action={
        <Link href="/account" className="text-xs font-medium text-brand-accent hover:underline">
          Account settings →
        </Link>
      }
    >
      <KeyValues
        items={[
          { label: "Name", value: me?.name || "—" },
          {
            label: "Email",
            node: (
              <span title={me?.email} className="block truncate">
                {me?.email || "—"}
              </span>
            ),
          },
          { label: "Phone", value: me?.phone || "—" },
          { label: "City", value: me?.city || "—" },
          { label: "Role", value: me?.role || "—" },
          { label: "Member Since", value: formatDate(me?.date_joined ?? "") },
        ]}
      />
    </Panel>
  );
}

/** The admin's own account. Organizers manage their profile at /organizer/profile. */
export function ProfileView() {
  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform", href: ADMIN_DASHBOARD }, { label: "My Profile" }]} />
      <div className="mt-5 max-w-2xl">
        <AccountPanel />
        <Panel title="Display" className="mt-5">
          <AppearanceSettings className="px-5 py-4" />
        </Panel>
      </div>
    </div>
  );
}
