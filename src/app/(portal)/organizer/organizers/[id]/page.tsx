import type { Metadata } from "next";
import { OrganizerDetailView } from "@/components/portal/organizers/OrganizerDetailView";

export const metadata: Metadata = {
  title: "Organizer Details | TixOza Organizer",
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrganizerDetailView id={decodeURIComponent(id)} />;
}
