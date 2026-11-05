import type { Metadata } from "next";
import { AdminOnly } from "@/components/portal/OrganizerGate";
import { PlatformRulesView } from "@/components/portal/settings/PlatformRulesView";

export const metadata: Metadata = {
  title: "Platform Fee Rules | TixOza Organizer",
  robots: { index: false },
};

export default function Page() {
  return (
    <AdminOnly>
      <PlatformRulesView />
    </AdminOnly>
  );
}
