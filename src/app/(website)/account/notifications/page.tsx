import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { NotificationsScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "Notifications | TixOza",
  robots: { index: false },
};

export default function NotificationsPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <RequireAuth>
        <NotificationsScreen />
      </RequireAuth>
    </div>
  );
}
