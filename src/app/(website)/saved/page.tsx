import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SavedEventsView } from "@/components/saved/SavedEventsView";
import { SAVED_EVENTS } from "@/data/saved";

export const metadata: Metadata = {
  title: "Saved Events | TixOza",
  robots: { index: false },
};

export default function SavedPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <RequireAuth>
        <SavedEventsView events={SAVED_EVENTS} />
      </RequireAuth>
    </div>
  );
}
