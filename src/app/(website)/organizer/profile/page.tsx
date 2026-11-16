import { Suspense } from "react";
import type { Metadata } from "next";
import { OrganizerOnly } from "@/components/organizer-flow/OrganizerOnly";
import { ProfileSettingsView } from "@/components/organizer-flow/profile/ProfileSettingsView";

export const metadata: Metadata = { title: "Profile & Settings | TixOza", robots: { index: false } };

export default function Page() {
  return (
    <OrganizerOnly>
      <Suspense>
        <ProfileSettingsView  />
      </Suspense>
    </OrganizerOnly>
  );
}
