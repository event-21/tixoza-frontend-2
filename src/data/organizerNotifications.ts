// Header notifications sample data.
import { ORGANIZER_DIRECTORY, ORGANIZER_EVENT_REVIEW, ORGANIZER_FINANCE, ORGANIZER_USERS } from "@/lib/organizer";

export interface PortalNotification {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  tone: "warning" | "info" | "success" | "danger" | "user";
  href: string;
  unread: boolean;
}

export const PORTAL_NOTIFICATIONS: PortalNotification[] = [
  { id: "n1", title: "14 events pending review", subtitle: "SLA breach risk on 3 submissions", time: "2m ago", tone: "warning", href: ORGANIZER_EVENT_REVIEW, unread: true },
  { id: "n2", title: "New organizer KYC submitted", subtitle: "Garba Heritage India • ORG-74210", time: "18m ago", tone: "info", href: `${ORGANIZER_DIRECTORY}/ORG-74192`, unread: true },
  { id: "n3", title: "Payout batch #PB-2291 settled", subtitle: "₹42.6L to 128 organizers", time: "1h ago", tone: "success", href: ORGANIZER_FINANCE, unread: true },
  { id: "n4", title: "Refund spike detected", subtitle: "Sunburn Arena — 4.2% dispute ratio", time: "3h ago", tone: "danger", href: ORGANIZER_FINANCE, unread: false },
  { id: "n5", title: "312 new users today", subtitle: "+8.6% vs. yesterday", time: "Yesterday", tone: "user", href: ORGANIZER_USERS, unread: false },
];

/** The design's badge counts more unread items than the five listed here. */
export const NEW_NOTIFICATION_COUNT = 6;

