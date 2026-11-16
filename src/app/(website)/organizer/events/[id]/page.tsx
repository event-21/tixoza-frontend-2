import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganizerOnly } from "@/components/organizer-flow/OrganizerOnly";
import { EventDetailView } from "@/components/organizer-flow/event/EventDetailView";

export const metadata: Metadata = { title: "Event Details | TixOza", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <OrganizerOnly>
      <Suspense>
        <EventDetailView eventId={(await params).id} />
      </Suspense>
    </OrganizerOnly>
  );
}
