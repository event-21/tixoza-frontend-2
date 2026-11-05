import type { Metadata } from "next";
import { EditEventView } from "@/components/portal/events/CreateEventView";

export const metadata: Metadata = {
  title: "Edit Event | TixOza Organizer",
  robots: { index: false },
};

export default async function OrganizerEventEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditEventView id={decodeURIComponent(id)} />;
}
