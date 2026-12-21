import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AccountScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "Account & Profile | TixOza",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <AccountScreen />
      </RequireAuth>
    </div>
  );
}
