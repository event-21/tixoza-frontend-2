// Event Review & Approval sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`),
// so only these rows can be filtered.

export type ReviewStatus = "pending" | "ready" | "changes";
export type OrganizerBadge = "verified" | "enterprise";
export type SubmittedBucket = "today" | "yesterday" | "earlier";

const photo = (id: string) => `https://images.unsplash.com/${id}?q=80&w=120&auto=format&fit=crop`;

export interface ReviewSubmission {
  id: string;
  name: string;
  venue: string;
  image: string;
  organizer: string;
  badge: OrganizerBadge;
  category: string;
  /** Indigo pill instead of the rose one */
  categoryAlt?: boolean;
  date: string;
  time: string;
  submitted: string;
  bucket: SubmittedBucket;
  /** SLA text; only submissions awaiting review carry one */
  sla?: string;
  status: ReviewStatus;
  note: string;
  /** Row-height detail from the design: a long note gets extra room */
  roomy?: boolean;
}

export const REVIEW_KPIS = { pending: 14, urgentSla: 3, changes: 6, approved: 42, approvedGrowth: 18, rejected: 3 };

/** Size of the whole sample queue; the eight rows below are its first page. */
export const REVIEW_QUEUE_TOTAL = 14;

export const REVIEW_SYNC_ID = "#LOG-8819-OK";
export const REVIEW_SYNC_TIME = "09:41:20";

export const REVIEW_SUBMISSIONS: ReviewSubmission[] = [
  { id: "EVT-88104", name: "Maha Navratri Utsav 2026", venue: "MMRDA Grounds, BKC, Mumbai", image: photo("photo-1585699324551-f6c309eedeca"), organizer: "Garba Heritage India", badge: "verified", category: "Folk & Cultural", date: "12–21 Oct 2026", time: "9 Daily Sessions • 07:00 PM", submitted: "Today, 09:20 AM", bucket: "today", sla: "4.8h", status: "pending", note: "1 req outstanding" },
  { id: "EVT-90412", name: "Sunburn Arena Tour feat. KSHMR", venue: "JLN Stadium, New Delhi", image: photo("photo-1470225620780-dba8ba36b745"), organizer: "Spacebound Ent.", badge: "enterprise", category: "EDM / Concert", categoryAlt: true, date: "15 Nov 2026", time: "04:00 PM – 11:30 PM", submitted: "Today, 08:05 AM", bucket: "today", sla: "2.1h", status: "pending", note: "Awaiting sound permit" },
  { id: "EVT-76340", name: "Symphony of the Strings", venue: "NCPA Tata Theatre, Nariman Point", image: photo("photo-1511671782779-c97d3d27a1d4"), organizer: "NCPA Cultural Trust", badge: "verified", category: "Classical Music", date: "28 Oct 2026", time: "06:30 PM – 09:30 PM", submitted: "Yesterday, 04:15 PM", bucket: "yesterday", status: "ready", note: "All 6 checks passed" },
  { id: "EVT-82915", name: "The Grub Fest: Autumn Carnival", venue: "Ambience Lawns, Gurugram", image: photo("photo-1555396273-367ea4eb4db5"), organizer: "Taste Makers Guild", badge: "verified", category: "Food & Drinks", date: "06–08 Nov 2026", time: "12:00 PM – 10:00 PM", submitted: "Yesterday, 02:40 PM", bucket: "yesterday", status: "changes", note: "FSSAI license re-upload", roomy: true },
  { id: "EVT-93112", name: "Zakir Khan Live — Papa Bolte Hain", venue: "Kedarnath Sahni Auditorium, Delhi", image: photo("photo-1514525253161-7a46d19cd819"), organizer: "OML Entertainment", badge: "enterprise", category: "Standup Comedy", categoryAlt: true, date: "02 Dec 2026", time: "08:00 PM – 10:00 PM", submitted: "Yesterday, 11:10 AM", bucket: "yesterday", sla: "6.2h", status: "pending", note: "Safety clearance" },
  { id: "EVT-95120", name: "India FinTech Conclave 2026", venue: "Jio World Convention Centre, Mumbai", image: photo("photo-1540747913346-19e32dc3e97e"), organizer: "FinTech Founders Council", badge: "verified", category: "Conference", date: "18–19 Nov 2026", time: "09:00 AM – 06:00 PM", submitted: "22 Oct, 05:45 PM", bucket: "earlier", status: "ready", note: "All 6 checks passed" },
  { id: "EVT-77298", name: "Mumbai Coastal Half Marathon", venue: "Bandra Reclamation, Mumbai", image: photo("photo-1540747913346-19e32dc3e97e"), organizer: "Runners Pride India", badge: "verified", category: "Sports & Fitness", categoryAlt: true, date: "14 Dec 2026", time: "05:30 AM – 10:30 AM", submitted: "22 Oct, 03:10 PM", bucket: "earlier", status: "changes", note: "Route map missing" },
  { id: "EVT-91844", name: "Prateek Kuhad: Silhouettes Tour", venue: "Manpho Convention Centre, Bengaluru", image: photo("photo-1514525253161-7a46d19cd819"), organizer: "BigBadWolf Live", badge: "verified", category: "Concert / Indie", date: "20 Dec 2026", time: "07:00 PM – 10:30 PM", submitted: "22 Oct, 11:20 AM", bucket: "earlier", sla: "9.4h", status: "pending", note: "Ticket quota check" },
];
