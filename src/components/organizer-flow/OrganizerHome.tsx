"use client";

import React from "react";
import { isOrganizerOnly } from "@/lib/organizer";
import { useAuthStatus, useCurrentUser } from "@/lib/session";
import { OrganizerDashboard } from "./dashboard/OrganizerDashboard";

/**
 * /organizer: organizers get their dashboard, everyone else the "Host Events" landing page. The landing renders until
 * the session is known, so it stays server-rendered for visitors and search engines.
 */
export function OrganizerHome({ landing }: { landing: React.ReactNode }) {
  const status = useAuthStatus();
  const me = useCurrentUser();
  return status === "signed-in" && isOrganizerOnly(me.data) ? <OrganizerDashboard /> : <>{landing}</>;
}
