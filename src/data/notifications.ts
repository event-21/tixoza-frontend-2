// Shape of the attendee notifications feed. There's no notifications API yet, so the feed is empty.

export type NotificationKind = "booking" | "advisory" | "refund" | "reminder" | "invoice" | "schedule" | "security";

export interface NotificationLink {
  label: string;
  href: string;
}

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
  /** Pill after the title, e.g. "Priority Notice" */
  badge?: string;
  /** Third meta item: order / venue / ref / category */
  context: string;
  /** Prints the context in bold black instead of grey */
  contextStrong?: boolean;
  link?: NotificationLink;
}
