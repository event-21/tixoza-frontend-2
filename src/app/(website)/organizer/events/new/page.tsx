import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganizerOnly } from "@/components/organizer-flow/OrganizerOnly";
import { EventWizard } from "@/components/organizer-flow/wizard/EventWizard";

export const metadata: Metadata = { title: "Create New Event | TixOza", robots: { index: false } };

export default function Page() {
  return (
    <OrganizerOnly>
      <Suspense>
        <EventWizard  />
      </Suspense>
    </OrganizerOnly>
  );
}
