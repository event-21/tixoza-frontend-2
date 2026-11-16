import type { Metadata } from "next";
import { EventsView } from "@/components/portal/events/EventsView";

export const metadata: Metadata = {
  title: "Event Management | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerEventsPage() {
  return <EventsView />;
}
