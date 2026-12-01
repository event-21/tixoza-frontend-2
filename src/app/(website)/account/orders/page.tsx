import { redirect } from "next/navigation";

// Orders & Payments is hidden for attendees for now; OrdersScreen in AttendeeScreens is kept for when it comes back.
export default function OrdersPage() {
  redirect("/account");
}
