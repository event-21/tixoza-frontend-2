import type { Metadata } from "next";
import { FinanceView } from "@/components/portal/finance/FinanceView";

export const metadata: Metadata = {
  title: "Finance Overview | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerFinancePage() {
  return <FinanceView />;
}
