import type { Metadata } from "next";
import { PayoutsView } from "@/components/portal/finance/PayoutsView";

export const metadata: Metadata = {
  title: "Payouts | TixOza Admin",
  robots: { index: false },
};

export default function Page() {
  return <PayoutsView />;
}
