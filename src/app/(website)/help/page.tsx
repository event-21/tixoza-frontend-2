import React from "react";
import type { Metadata } from "next";
import { HelpView } from "@/components/help/HelpView";

export const metadata: Metadata = {
  title: "Help Center | TixOza",
  description: "Answers to common questions, and a way to reach the TixOza support team.",
};

export default function HelpPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <HelpView />
    </div>
  );
}
