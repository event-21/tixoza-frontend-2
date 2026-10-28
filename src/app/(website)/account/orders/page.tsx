import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrdersScreen } from "@/components/attendee/AttendeeScreens";

export const metadata: Metadata = {
  title: "Orders & Payments | TixOza",
  robots: { index: false },
};

export default function OrdersPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <RequireAuth>
        <OrdersScreen />
      </RequireAuth>
    </div>
  );
}
