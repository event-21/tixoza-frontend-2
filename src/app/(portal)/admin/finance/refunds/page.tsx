import type { Metadata } from "next";
import { RefundsView } from "@/components/portal/finance/RefundsView";

export const metadata: Metadata = {
  title: "Refund Requests | TixOza Admin",
  robots: { index: false },
};

export default function Page() {
  return <RefundsView />;
}
