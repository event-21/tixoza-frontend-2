import type { Metadata } from "next";
import { BookingDetailView } from "@/components/portal/orders/BookingDetailView";

export const metadata: Metadata = {
  title: "Booking Details | TixOza Organizer",
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingDetailView id={decodeURIComponent(id)} />;
}
