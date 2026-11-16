import type { Metadata } from "next";
import { EventReviewDetailView } from "@/components/portal/events/EventReviewDetailView";

export const metadata: Metadata = {
  title: "Event Details | TixOza Admin",
  robots: { index: false },
};

export default async function AdminEventReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventReviewDetailView id={decodeURIComponent(id)} />;
}
