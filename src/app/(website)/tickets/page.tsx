import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { TicketsScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "My Tickets | TixOza",
  robots: { index: false },
};

export default function TicketsPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <TicketsScreen />
      </RequireAuth>
    </div>
  );
}
