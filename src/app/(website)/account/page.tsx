import React from "react";
import type { Metadata } from "next";
import { AccountView } from "@/components/account/AccountView";
import { accountSummary } from "@/data/account";

export const metadata: Metadata = {
  title: "Account & Profile | TixOza",
  robots: { index: false },
};

// Active ticket count and the next pass depend on the current date.
export const dynamic = "force-dynamic";

export default function AccountPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <AccountView summary={accountSummary()} />
    </div>
  );
}
