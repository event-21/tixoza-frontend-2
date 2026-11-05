import type { Metadata } from "next";
import { AdminOnly } from "@/components/portal/OrganizerGate";
import { OrganizerDetailView } from "@/components/portal/organizers/OrganizerDetailView";

export const metadata: Metadata = {
  title: "Organizer Details | TixOza Organizer",
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminOnly>
      <OrganizerDetailView id={decodeURIComponent(id)} />
    </AdminOnly>
  );
}
