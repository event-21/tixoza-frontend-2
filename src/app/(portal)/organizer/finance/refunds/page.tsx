import type { Metadata } from "next";
import { RefundsView } from "@/components/portal/finance/RefundsView";
import { AdminOnly } from "@/components/portal/OrganizerGate";

export const metadata: Metadata = {
  title: "Refund Requests | TixOza Organizer",
  robots: { index: false },
};

export default function Page() {
  return (
    <AdminOnly>
      <RefundsView />
    </AdminOnly>
  );
}
