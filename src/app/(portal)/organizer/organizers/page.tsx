import type { Metadata } from "next";
import { OrganizersView } from "@/components/portal/organizers/OrganizersView";

export const metadata: Metadata = {
  title: "Organizer Management | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerDirectoryPage() {
  return <OrganizersView />;
}
