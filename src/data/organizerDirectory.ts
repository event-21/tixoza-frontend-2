// Organizer directory sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`),
// so only these rows can be filtered or exported.

export type VerificationStatus = "pending" | "verified" | "rejected";
export type OrganizerAccountStatus = "active" | "suspended";
export type OrganizerTone = "rose" | "slate" | "pink" | "amber" | "blue";

export interface DirectoryOrganizer {
  /** Display ID, e.g. ORG-74192 */
  id: string;
  name: string;
  initials: string;
  tone: OrganizerTone;
  email: string;
  registeredYear: number;
  events: number;
  /** Line under the event count */
  eventsNote: string;
  /** Highlights a brand-new applicant */
  newApplicant?: boolean;
  bookings: number;
  gmv: string;
  /** Greys the GMV: nothing live to report */
  gmvMuted?: boolean;
  verification: VerificationStatus;
  verificationNote?: string;
  account: OrganizerAccountStatus;
  accountNote?: string;
}

export const ORGANIZER_KPIS = {
  total: 1845,
  addedThisWeek: 18,
  active: 1712,
  activePercent: 92.8,
  pendingVerification: 86,
  suspended: 47,
};

/** Listed newest first. */
export const DIRECTORY_ORGANIZERS: DirectoryOrganizer[] = [
  { id: "ORG-74192", name: "Sunburn Festival India", initials: "SB", tone: "rose", email: "ops@sunburnlive.in", registeredYear: 2025, events: 24, eventsNote: "18 completed, 6 active", bookings: 84920, gmv: "₹4.82 Cr", verification: "pending", account: "active" },
  { id: "ORG-49210", name: "Gujarat Heritage & Garba Trust", initials: "GH", tone: "slate", email: "contact@gujaratnavratri.org", registeredYear: 2025, events: 12, eventsNote: "10 completed, 2 active", bookings: 42150, gmv: "₹2.15 Cr", verification: "verified", account: "active" },
  { id: "ORG-68314", name: "Indie Soundwave Collective", initials: "IS", tone: "pink", email: "curator@indiesoundwave.live", registeredYear: 2025, events: 7, eventsNote: "5 completed, 2 active", bookings: 9420, gmv: "₹48.6 L", verification: "verified", account: "active" },
  { id: "ORG-51092", name: "Apex Arena Promotions", initials: "AA", tone: "rose", email: "legal@apexarena.co", registeredYear: 2025, events: 3, eventsNote: "0 active", bookings: 1210, gmv: "₹6.4 L", gmvMuted: true, verification: "verified", account: "suspended", accountNote: "Safety policy breach" },
  { id: "ORG-82901", name: "Urban Standup Comedy Club", initials: "US", tone: "amber", email: "booking@urbancomedy.in", registeredYear: 2024, events: 31, eventsNote: "28 completed, 3 active", bookings: 18340, gmv: "₹82.5 L", verification: "verified", account: "active" },
  { id: "ORG-91433", name: "Metro Sports & Marathon Ltd", initials: "MS", tone: "rose", email: "marathon.ops@metrosports.org", registeredYear: 2024, events: 2, eventsNote: "New applicant", newApplicant: true, bookings: 0, gmv: "₹0", gmvMuted: true, verification: "pending", verificationNote: "Documentation submitted", account: "active" },
  { id: "ORG-33918", name: "Starlight Midnight Productions", initials: "SM", tone: "blue", email: "hello@starlightnight.biz", registeredYear: 2024, events: 0, eventsNote: "Archived catalog", bookings: 0, gmv: "₹0", gmvMuted: true, verification: "rejected", verificationNote: "Invalid GSTIN details", account: "suspended" },
  { id: "ORG-62184", name: "Ahmedabad Food & Wine Carnival", initials: "AF", tone: "pink", email: "admin@ahmedabadcarnival.com", registeredYear: 2024, events: 5, eventsNote: "4 completed, 1 active", bookings: 14890, gmv: "₹67.2 L", verification: "verified", account: "active" },
];
