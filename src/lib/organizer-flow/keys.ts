// Query keys for the organizer flow. Everything sits under "organizer" so a logout's queryClient.clear() drops it, and
// a write in one screen can refresh the others by prefix (e.g. invalidate ORG_KEYS.event(id) after an edit).
export const ORG_KEYS = {
  all: ["organizer"] as const,
  profile: ["organizer", "profile"] as const,
  docs: ["organizer", "docs"] as const,
  kpis: ["organizer", "kpis"] as const,
  monthlySales: ["organizer", "monthly-sales"] as const,
  events: ["organizer", "events"] as const,
  event: (id: string) => ["organizer", "event", id] as const,
  eventTickets: (id: string) => ["organizer", "event", id, "tickets"] as const,
  eventScanners: (id: string) => ["organizer", "event", id, "scanners"] as const,
  eventReviews: (id: string) => ["organizer", "event", id, "reviews"] as const,
  eventSales: (id: string) => ["organizer", "event", id, "sales"] as const,
  eventCheckins: (id: string) => ["organizer", "event", id, "checkins"] as const,
  orders: ["organizer", "orders"] as const,
  order: (code: string) => ["organizer", "order", code] as const,
  balance: ["organizer", "balance"] as const,
  withdrawals: ["organizer", "withdrawals"] as const,
};
