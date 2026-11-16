import type { Metadata } from "next";
import { ProfileView } from "@/components/portal/profile/ProfileView";

export const metadata: Metadata = {
  title: "My Profile | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerProfilePage() {
  return <ProfileView />;
}
