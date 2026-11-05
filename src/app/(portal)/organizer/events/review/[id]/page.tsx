import type { Metadata } from "next";
import { EventReviewDetailView } from "@/components/portal/events/EventReviewDetailView";

export const metadata: Metadata = {
  title: "Event Details | TixOza Organizer",
  robots: { index: false },
};

export default async function OrganizerEventReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventReviewDetailView id={decodeURIComponent(id)} />;
}
