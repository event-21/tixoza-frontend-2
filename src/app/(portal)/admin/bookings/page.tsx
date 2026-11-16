import type { Metadata } from "next";
import { BookingsView } from "@/components/portal/bookings/BookingsView";

export const metadata: Metadata = {
  title: "Booking Management | TixOza Admin",
  robots: { index: false },
};

export default function Page() {
  return <BookingsView />;
}
