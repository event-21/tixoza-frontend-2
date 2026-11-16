import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganizerOnly } from "@/components/organizer-flow/OrganizerOnly";
import { EventWizard } from "@/components/organizer-flow/wizard/EventWizard";

export const metadata: Metadata = { title: "Edit Event | TixOza", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <OrganizerOnly>
      <Suspense>
        <EventWizard eventId={(await params).id} />
      </Suspense>
    </OrganizerOnly>
  );
}
