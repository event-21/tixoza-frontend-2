import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SettingsScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "Settings | TixOza",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <SettingsScreen />
      </RequireAuth>
    </div>
  );
}
