import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganizerHome } from "@/components/organizer-flow/OrganizerHome";
import { OrganizerLanding } from "@/components/organizer/OrganizerLanding";

export const metadata: Metadata = {
  title: "For Organizers | TixOza",
  description: "Create events, sell tickets, and manage your attendees — all in one place.",
};

export default function OrganizerPage() {
  return (
    <Suspense>
      <OrganizerHome landing={<OrganizerLanding />} />
    </Suspense>
  );
}
