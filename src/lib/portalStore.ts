"use client";

// In-memory state for the organizer portal's sample data. Actions change it for the current tab so flows can be
// clicked through; a reload restores the sample data. Replace these functions when the admin APIs arrive.
import { useSyncExternalStore } from "react";
import { EVENT_CATEGORIES, type EventCategoryRow } from "@/data/organizerCategories";
import { PORTAL_BOOKINGS, type PortalBooking } from "@/data/organizerBookings";
import { DIRECTORY_ORGANIZERS, type DirectoryOrganizer, type VerificationStatus } from "@/data/organizerDirectory";
import { REVIEW_SUBMISSIONS, type ReviewSubmission } from "@/data/organizerEventReview";
import { CATALOG_EVENTS, type CatalogEvent, type CatalogStatus } from "@/data/organizerEvents";
import { RECENT_TRANSACTIONS, type FinanceTransaction } from "@/data/organizerFinance";
import { PORTAL_NOTIFICATIONS } from "@/data/organizerNotifications";
import { PORTAL_USERS, type PortalUser } from "@/data/organizerUsers";

export interface PortalState {
  users: PortalUser[];
  organizers: DirectoryOrganizer[];
  events: CatalogEvent[];
  archivedEvents: CatalogEvent[];
  submissions: ReviewSubmission[];
  categories: EventCategoryRow[];
  bookings: PortalBooking[];
  transactions: FinanceTransaction[];
  notifications: typeof PORTAL_NOTIFICATIONS;
}

const initial: PortalState = {
  users: PORTAL_USERS,
  organizers: DIRECTORY_ORGANIZERS,
  events: CATALOG_EVENTS,
  archivedEvents: [],
  submissions: REVIEW_SUBMISSIONS,
  categories: EVENT_CATEGORIES,
  bookings: PORTAL_BOOKINGS,
  transactions: RECENT_TRANSACTIONS,
  notifications: PORTAL_NOTIFICATIONS,
};

let state = initial;
const listeners = new Set<() => void>();

const update = (patch: Partial<PortalState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function usePortalStore<T>(select: (s: PortalState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(initial),
  );
}

/** Random enough for sample records; the client is the only writer. */
const newId = () => String(10000 + Math.floor(Math.random() * 89999));

export const portalActions = {
  suspendUser(id: number, reason: string) {
    update({ users: state.users.map((u) => (u.id === id ? { ...u, status: "suspended", suspensionReason: reason } : u)) });
  },
  reactivateUser(id: number) {
    update({ users: state.users.map((u) => (u.id === id ? { ...u, status: "active", suspensionReason: undefined } : u)) });
  },

  addOrganizer(input: Pick<DirectoryOrganizer, "name" | "email">) {
    const words = input.name.split(/\s+/).filter(Boolean);
    const organizer: DirectoryOrganizer = {
      ...input,
      id: `ORG-${newId()}`,
      initials: (words[0]![0]! + (words[1]?.[0] ?? "")).toUpperCase(),
      tone: "rose",
      registeredYear: 2026,
      events: 0,
      eventsNote: "New applicant",
      newApplicant: true,
      bookings: 0,
      gmv: "₹0",
      gmvMuted: true,
      verification: "pending",
      verificationNote: "Documentation pending",
      account: "active",
    };
    update({ organizers: [organizer, ...state.organizers] });
    return organizer.id;
  },
  setVerification(id: string, verification: VerificationStatus, verificationNote?: string) {
    update({ organizers: state.organizers.map((o) => (o.id === id ? { ...o, verification, verificationNote } : o)) });
  },
  reactivateOrganizer(id: string) {
    update({ organizers: state.organizers.map((o) => (o.id === id ? { ...o, account: "active", accountNote: undefined } : o)) });
  },

  setEventStatus(ids: string[], status: CatalogStatus) {
    update({ events: state.events.map((e) => (ids.includes(e.id) ? { ...e, status } : e)) });
  },
  archiveEvents(ids: string[]) {
    update({
      events: state.events.filter((e) => !ids.includes(e.id)),
      archivedEvents: [...state.events.filter((e) => ids.includes(e.id)), ...state.archivedEvents],
    });
  },
  addEvent(event: CatalogEvent, submission?: ReviewSubmission) {
    update({ events: [event, ...state.events], submissions: submission ? [submission, ...state.submissions] : state.submissions });
  },

  /** Approved or rejected submissions leave the queue. */
  closeSubmission(id: string) {
    update({ submissions: state.submissions.filter((s) => s.id !== id) });
  },
  requestChanges(id: string, note: string) {
    update({ submissions: state.submissions.map((s) => (s.id === id ? { ...s, status: "changes", note, sla: undefined } : s)) });
  },

  addCategory(category: EventCategoryRow) {
    update({ categories: [category, ...state.categories] });
  },
  updateCategory(slug: string, patch: Partial<EventCategoryRow>) {
    update({ categories: state.categories.map((c) => (c.slug === slug ? { ...c, ...patch } : c)) });
  },
  deleteCategory(slug: string) {
    update({ categories: state.categories.filter((c) => c.slug !== slug) });
  },

  cancelBooking(id: string) {
    update({ bookings: state.bookings.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b)) });
  },
  refundTransaction(id: string) {
    update({ transactions: state.transactions.map((t) => (t.id === id ? { ...t, status: "refunded" } : t)) });
  },

  markNotificationsRead() {
    update({ notifications: state.notifications.map((n) => ({ ...n, unread: false })) });
  },
};
