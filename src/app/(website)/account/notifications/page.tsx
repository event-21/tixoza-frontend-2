import { redirect } from "next/navigation";

// Notifications is hidden for attendees for now; NotificationsScreen in AttendeeScreens is kept for when it comes back.
export default function NotificationsPage() {
  redirect("/account");
}
