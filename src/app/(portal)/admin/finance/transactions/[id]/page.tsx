import type { Metadata } from "next";
import { TransactionDetailView } from "@/components/portal/orders/TransactionDetailView";

export const metadata: Metadata = {
  title: "Transaction Details | TixOza Organizer",
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TransactionDetailView id={decodeURIComponent(id)} />;
}
