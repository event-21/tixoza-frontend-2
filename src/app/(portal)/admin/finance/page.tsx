import type { Metadata } from "next";
import { FinanceView } from "@/components/portal/finance/FinanceView";

export const metadata: Metadata = {
  title: "Finance Overview | TixOza Admin",
  robots: { index: false },
};

export default function AdminFinancePage() {
  return <FinanceView />;
}
