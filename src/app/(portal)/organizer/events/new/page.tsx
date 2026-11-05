import type { Metadata } from "next";
import { CreateEventView } from "@/components/portal/events/CreateEventView";

export const metadata: Metadata = {
  title: "Create Event | TixOza Organizer",
  robots: { index: false },
};

export default function Page() {
  return <CreateEventView />;
}
