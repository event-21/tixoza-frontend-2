import type { Metadata } from "next";
import { UsersView } from "@/components/portal/users/UsersView";

export const metadata: Metadata = {
  title: "User Management | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerUsersPage() {
  return <UsersView />;
}
