import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventReviewDetailView } from "@/components/portal/events/EventReviewDetailView";
import { hasReviewDetail } from "@/data/organizerEventReviewDetail";

export const metadata: Metadata = {
  title: "Event Details | TixOza Organizer",
  robots: { index: false },
};

export default async function OrganizerEventReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasReviewDetail(id)) notFound();
  return <EventReviewDetailView />;
}
