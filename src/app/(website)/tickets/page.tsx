import React from "react";
import type { Metadata } from "next";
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
      <TicketsView bookings={getBookings()} />
    </div>
  );
}
