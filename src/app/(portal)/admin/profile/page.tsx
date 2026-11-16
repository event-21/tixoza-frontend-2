import type { Metadata } from "next";
import { ProfileView } from "@/components/portal/profile/ProfileView";

export const metadata: Metadata = {
  title: "My Profile | TixOza Admin",
  robots: { index: false },
};

export default function AdminProfilePage() {
  return <ProfileView />;
}
