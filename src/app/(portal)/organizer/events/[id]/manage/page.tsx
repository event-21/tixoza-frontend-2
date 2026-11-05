import type { Metadata } from "next";
import { EventManageView } from "@/components/portal/events/manage/EventManageView";

export const metadata: Metadata = {
  title: "Manage Event | TixOza Organizer",
  robots: { index: false },
};

export default async function OrganizerEventManagePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  return <EventManageView id={decodeURIComponent(id)} initialTab={tab} />;
}
