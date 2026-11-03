import type { Metadata } from "next";
import { DashboardView } from "@/components/portal/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard | TixOza Organizer",
};

export default function OrganizerDashboardPage() {
  return <DashboardView />;
}
