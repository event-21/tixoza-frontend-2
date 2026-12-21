import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SavedScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "Saved Events | TixOza",
  robots: { index: false },
};

export default function SavedPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <SavedScreen />
      </RequireAuth>
    </div>
  );
}
