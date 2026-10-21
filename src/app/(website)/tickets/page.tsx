import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { TicketsView } from "@/components/tickets/TicketsView";
import { getBookings } from "@/data/bookings";

export const metadata: Metadata = {
  title: "My Tickets | TixOza",
  robots: { index: false },
};

// Bookings move between Upcoming and Past over time, so render per request.
export const dynamic = "force-dynamic";

export default function TicketsPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <RequireAuth>
        <TicketsView bookings={getBookings()} />
      </RequireAuth>
    </div>
  );
}
