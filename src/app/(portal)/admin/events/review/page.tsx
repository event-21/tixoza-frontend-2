import type { Metadata } from "next";
import { EventReviewView } from "@/components/portal/events/EventReviewView";

export const metadata: Metadata = {
  title: "Event Review & Approval | TixOza Admin",
  robots: { index: false },
};

export default function AdminEventReviewPage() {
  return <EventReviewView />;
}
