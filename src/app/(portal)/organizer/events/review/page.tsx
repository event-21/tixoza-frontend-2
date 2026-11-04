import type { Metadata } from "next";
import { EventReviewView } from "@/components/portal/events/EventReviewView";

export const metadata: Metadata = {
  title: "Event Review & Approval | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerEventReviewPage() {
  return <EventReviewView />;
}
