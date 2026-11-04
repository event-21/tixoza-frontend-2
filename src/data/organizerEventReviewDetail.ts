// Sample review file for one queue submission. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`).

export interface ReviewDocument {
  title: string;
  meta: string;
  icon: "file" | "shield" | "fire" | "sound";
  /** Needs action instead of verified */
  flagged?: boolean;
}

export interface ReviewTicketTier {
  name: string;
  description: string;
  price: string;
  quantity: string;
  limit: string;
  period: string;
  yield: string;
}

export interface ComplianceGate {
  title: string;
  detail: string;
  evidence: string;
  /** Next action; a blocked gate has one, a passed gate doesn't */
  nextAction?: string;
}

export const REVIEW_DETAIL = {
  id: "EVT-88104",
  name: "Suvarn Navratri Premium Dome 2026",
  statusLabel: "Pending Review • 1 Requirement Outstanding",
  workflow: "Workflow: Version 1.0 Submittal",
  poster: "/organizer/navratri-poster-sample.webp",
  summary: [
    { label: "Organizer", value: "Gujarat Heritage Trust", note: "Verified Org • #GJ-882190", accent: true },
    { label: "Schedule", value: "12–21 Oct 2026", note: "9 Sessions • 07:30 PM" },
    { label: "Venue & Capacity", value: "Navlakhi Ground, Vadodara", note: "30,000 / day max" },
    { label: "Submitted Timestamp", value: "Today, 09:20 AM", note: "Standard Direct Pipeline" },
  ],
  sla: { remaining: "4.8h remaining", note: "Critical Decision SLA" },
  alert: {
    title: "Action Needed: Sound decibel permit renewal required",
    body: "CPCB permit expired for session extensions beyond 10:00 PM. District Magistrate renewal endorsement receipt is mandatory prior to unconditional marketplace ticketing.",
  },
  category: "Folk & Cultural Festival • Multiday Traditional Garba Gathering",
  description:
    "Experience the grandest cultural celebration in Gujarat with over 30,000 nightly revellers under an air-conditioned mega dome structure at Navlakhi Ground. Featuring leading folk vocalists, acoustic surround resonance arrays, dedicated heritage food pavilions, and state-of-the-art climate-controlled guest enclosures.",
  address: "Navlakhi Ground, Rajmahal Road, Vadodara, Gujarat 390001",
  specs: [
    { icon: "calendar", label: "Dates • 9 Consecutive Nights", value: "12 Oct – 21 Oct 2026" },
    { icon: "clock", label: "Operational Hours", value: "Gates: 06:30 PM | Sessions: 07:30 PM – 01:00 AM" },
    { icon: "users", label: "Age Policy", value: "All Ages Welcome (Under 5 free with guardian)" },
    { icon: "door", label: "Entry Turnstiles", value: "Gates A, B • VIP East (12 Automated RFID Bays)" },
  ],
  entity: {
    name: "Gujarat Heritage Trust",
    registration: "Trust Reg: #GJ-882190 • Verified NGO Darpan, Tier-1",
    contact: "Jignesh Trivedi (Secretary)",
    phone: "+91 98250 44120",
    email: "ops@gujarat-heritage.org",
  },
  documentsSummary: "3 Verified / 1 Action Required",
  tiersSummary: "4 Active Tiers Configured",
  inventory: {
    capacity: "30,000 / day",
    potential: "₹8.45 Cr Gross",
    fee: "3.5% (TixOZA Take-rate)",
    escrow: "70% post-event audit + 30% advance on verified statutory clearances",
  },
  policies: [
    {
      title: "1. Refund & Cancellation Policy",
      body: "Strict 48-Hour Refund Window before Day 1 kickoff. 100% automatic refund guaranteed if rain or statutory curfew imposes cancellation under TixOZA Escrow protection protocols.",
      tag: "Policy Rule Standardized",
    },
    {
      title: "2. Entry Rules & Security Protocol",
      body: "Mandatory digital QR pass verification. Physical barcode wristbands distributed at turnstiles. Outside food/alcohol strictly prohibited. Metal detector screening at all 12 entrance bays.",
      tag: "High Crowd Safety Profile",
    },
    {
      title: "3. Medical & Emergency Amenities",
      body: "2 on-site 24/7 cardiac ambulances, 6 first-aid relief booths, and dedicated women's helpline kiosk coordinated with Vadodara City Emergency Health Response.",
      tag: "Rapid Response Units Active",
    },
  ],
  blockedGate: "Gate 5 Blocked",
  systemNote: {
    meta: "14 Oct, 10:15 AM • Audit Record #AD-4902",
    author: "System Lead",
    body: "Previous year had zero security incidents. Escrow deposit verified ₹50,00,000 in Kotak escrow custody. Conditional approval recommended once sound permit rider arrives.",
  },
  revisionDirective:
    "Please upload the official District Magistrate permit letter extending permissible acoustic loudspeaker hours to 12:00 AM midnight. The submitted NOC currently only covers up to 10:00 PM.",
  auditId: "#AUD-9912-EVT",
};

export const REVIEW_DOCUMENTS: ReviewDocument[] = [
  { title: "1. Venue Lease Agreement & Municipal NOC", meta: "PDF • 4.2 MB • Signed by Municipal Commissioner, Vadodara Mahanagar Seva Sadan", icon: "file" },
  { title: "2. Police & Traffic Department Clearance", meta: "PDF • 1.8 MB • City Commissionerate Protocol Attached • Route 4 Diversion Plans", icon: "shield" },
  { title: "3. Fire Safety & Structural Stability Certificate", meta: "PDF • 3.1 MB • VFD-2026-90 with load test validation • Structural Dome Engineer Stamp", icon: "fire" },
  { title: "4. CPCB Sound Decibel Exemption Permit", meta: "PDF • 850 KB • Expired Extension Rider: 10:00 PM cutoff instead of midnight approval", icon: "sound", flagged: true },
];

export const REVIEW_TIERS: ReviewTicketTier[] = [
  { name: "Season Pass (9 Days)", description: "All-access pass with RFID wristband", price: "₹3,500", quantity: "10,000 passes", limit: "4 passes / user", period: "01 Sep – 12 Oct", yield: "₹3,50,00,000" },
  { name: "Single Day General", description: "Standard arena enclosure access", price: "₹599", quantity: "15,000 passes / day", limit: "6 passes / user", period: "01 Sep – 21 Oct", yield: "₹89,85,000" },
  { name: "VIP Silver Lounge", description: "Elevated stage-view terrace & refreshments", price: "₹1,800", quantity: "3,500 passes", limit: "4 passes / user", period: "01 Sep – 12 Oct", yield: "₹63,00,000" },
  { name: "VVIP Royal Pavilion", description: "Private air-cooled bay + valet parking pass", price: "₹4,500", quantity: "1,500 passes", limit: "2 passes / user", period: "01 Sep – 12 Oct", yield: "₹67,50,000" },
];

export const REVIEW_GATES: ComplianceGate[] = [
  { title: "Gate 1: Organizer KYC & Entity Verification", detail: "Trust registration #GJ-882190 verified against NGO Darpan registrar", evidence: "Verified Entity Registry #GJ-882190" },
  { title: "Gate 2: Venue Booking Confirmation", detail: "Navlakhi Ground municipal allotment valid for 12–21 October 2026", evidence: "Municipal allotment letter ref #VMC-PARK-2026" },
  { title: "Gate 3: Fire & Emergency Safety Clearance", detail: "Vadodara Fire Dept stamp #VFD-2026-90 with structural dome inspection", evidence: "Inspection report filed 04 Oct 2026" },
  { title: "Gate 4: Tax & Invoicing Compliance", detail: "GSTIN 24AAACG1234F1Z9 verified with GST Portal - Active Taxpayer", evidence: "GST Portal Active status verified" },
  { title: "Gate 5: Sound Decibel & Post-10PM Statutory Clearance", detail: "Pending District Magistrate extension permit letter for midnight audio", evidence: "Rider covers up to 10:00 PM only", nextAction: "Require updated DM NOC through 12:00 AM midnight" },
  { title: "Gate 6: Emergency Medical Response Protocol", detail: "Paramedic MOU and on-site ambulance contract attached and authenticated", evidence: "Paramedic service agreement with GMERS Hospital" },
];

export const hasReviewDetail = (id: string) => id === REVIEW_DETAIL.id;
