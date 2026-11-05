// Sample detail records behind the portal's user, organizer, booking and transaction pages.
// Rows without a hand-written record get a summary derived from their list row.

export type DetailStatus = "success" | "warning" | "danger" | "info" | "neutral";

export interface LabelValue {
  label: string;
  value: string;
}

export interface OrderLine {
  item: string;
  note?: string;
  qty: string;
  unit: string;
  total: string;
}

export interface TimelineEntry {
  label: string;
  time: string;
  tone: "neutral" | "success" | "warning" | "danger";
}

export interface OrderDetail {
  id: string;
  amount: string;
  amountNote: string;
  lines: OrderLine[];
  timeline: TimelineEntry[];
  customer: { name: string; userId?: string; email: string; phone: string };
  payment: { gateway: string; method: string; reference: string };
  event: { name: string; date: string; organizer: string };
  ticketCount: number;
  ticketName: string;
  fee: string;
  feeNote: string;
  gst: string;
  gstNote: string;
  payout: string;
  payoutNote: string;
  subtitle: string;
  eventDay: string;
}

export interface UserHistoryRow {
  order: string;
  tickets: string;
  event: string;
  date: string;
  amount: string;
  status: "Confirmed" | "Refunded" | "Cancelled";
}

export const USER_SAMPLE_ID = 84920;

export const USER_SAMPLE = {
  phone: "+91 98250 11842",
  city: "Ahmedabad, Gujarat",
  lastLogin: "Today, 09:12 AM",
  verification: "Email & Phone verified",
  signup: "Google OAuth",
  stats: { bookingsNote: "+3 this month", gmvNote: "Top 12% buyer", refunds: "2", refundsNote: "₹1,198 refunded", attended: "11", attendedNote: "79% attendance" },
  history: [
    { order: "TX-89241", tickets: "2 tickets", event: "Ahmedabad Indie Nights 2026", date: "24 Oct 2026", amount: "₹1,413", status: "Confirmed" },
    { order: "TX-87402", tickets: "3 passes", event: "Suvarn Navratri Premium Dome", date: "17 Oct 2026", amount: "₹2,397", status: "Confirmed" },
    { order: "TX-85110", tickets: "1 ticket", event: "RR vs RCB – IPL 2026", date: "20 Oct 2026", amount: "₹1,500", status: "Refunded" },
    { order: "TX-80022", tickets: "2 tickets", event: "Comedy Night – Sunday Prime", date: "02 Nov 2026", amount: "₹998", status: "Cancelled" },
  ] satisfies UserHistoryRow[],
  activity: [
    { label: "Logged in from Chrome on macOS", time: "Today, 09:12 AM" },
    { label: "Booked 2 tickets – Ahmedabad Indie Nights", time: "12 Oct, 04:20 PM" },
    { label: "Refund processed ₹1,198", time: "08 Oct, 11:05 AM" },
    { label: "Phone number verified", time: "14 Oct 2024" },
  ],
};

export const ORGANIZER_SAMPLE_ID = "ORG-74192";

export const ORGANIZER_SAMPLE = {
  registered: "02 Mar 2023",
  bookingsNote: "+6.2% vs last qtr",
  gmv: "₹4.82 Cr",
  gmvNote: "Top 5 organizer",
  documents: [
    { name: "PAN Card", meta: "AAICS4821K", status: "verified" },
    { name: "GST Certificate", meta: "24AAICS4821K1Z3", status: "verified" },
    { name: "Bank Account Proof", meta: "HDFC ****4410 • Cancelled cheque", status: "verified" },
    { name: "Address Proof", meta: "Office lease agreement – expired 30 Sep 2026", status: "action" },
  ],
  events: [
    { name: "Sunburn Arena – Ahmedabad", venue: "GMDC Ground", date: "14 Nov 2026", sold: "18,402", status: "Published" },
    { name: "Sunburn Goa 2026", venue: "Vagator Beach", date: "27 Dec 2026", sold: "42,110", status: "Published" },
    { name: "Sunburn Campus – Pune", venue: "Amanora Park", date: "08 Feb 2027", sold: "—", status: "Draft" },
  ],
  business: [
    { label: "Legal Entity", value: "Sunburn Live Pvt. Ltd." },
    { label: "Entity Type", value: "Private Limited" },
    { label: "Contact", value: "Karan Mehta (Ops Head)" },
    { label: "Phone", value: "+91 98200 41422" },
    { label: "City", value: "Mumbai, Maharashtra" },
  ],
  payout: [
    { label: "Bank", value: "HDFC Bank" },
    { label: "A/C", value: "****4410" },
    { label: "IFSC", value: "HDFC0000123" },
    { label: "Settlement", value: "T+3 days" },
    { label: "Last Payout", value: "₹38.2L • 28 Oct" },
    { label: "Pending", value: "₹12.6L" },
  ],
};

const SAMPLE_LINES: OrderLine[] = [
  { item: "Phase 2 General Admission", note: "Ahmedabad Indie Nights 2026", qty: "2", unit: "₹599", total: "₹1,198" },
  { item: "Booking & convenience fee", qty: "1", unit: "₹180", total: "₹180" },
  { item: "GST (18%)", qty: "—", unit: "—", total: "₹128" },
  { item: "Promo INDIE2026", qty: "—", unit: "—", total: "−₹93" },
];

const SAMPLE_TIMELINE: TimelineEntry[] = [
  { label: "Order created", time: "12 Oct, 04:18 PM", tone: "neutral" },
  { label: "Payment authorized (UPI)", time: "12 Oct, 04:20 PM", tone: "success" },
  { label: "Payment captured", time: "12 Oct, 04:20 PM", tone: "success" },
  { label: "Tickets issued (2 QR passes)", time: "12 Oct, 04:21 PM", tone: "success" },
  { label: "Organizer settlement scheduled", time: "15 Oct, 06:00 PM", tone: "warning" },
];

const SAMPLE_ORDER: Omit<OrderDetail, "id" | "subtitle"> = {
  amount: "₹1,413",
  amountNote: "Captured",
  lines: SAMPLE_LINES,
  timeline: SAMPLE_TIMELINE,
  customer: { name: "Aarav Sharma", userId: "USR-84920", email: "aarav.sharma92@gmail.com", phone: "+91 98250 11842" },
  payment: { gateway: "Razorpay", method: "UPI (GPay ****9876)", reference: "pay_NzX8a1Qw2" },
  event: { name: "Ahmedabad Indie Nights 2026", date: "24 Oct 2026, 6:30 PM", organizer: "WeOne Entertainers" },
  ticketCount: 2,
  ticketName: "Phase 2 General Admission",
  fee: "₹180",
  feeNote: "12.7% take rate",
  gst: "₹128",
  gstNote: "18% itemized",
  payout: "₹1,105",
  payoutNote: "Settles 15 Oct",
  eventDay: "24 Oct 2026",
};

export const SAMPLE_TRANSACTION: OrderDetail = { ...SAMPLE_ORDER, id: "TX-89241", subtitle: "Paid via Razorpay UPI • 12 Oct 2026, 04:20 PM IST" };
export const SAMPLE_BOOKING: OrderDetail = { ...SAMPLE_ORDER, id: "BKG-30481", amountNote: "Paid via UPI", subtitle: "Booked via Tixoza Web • 12 Oct 2026, 04:20 PM IST" };

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** A summary for rows without a hand-written record, keeping the row's own amount. */
export function deriveOrder(input: {
  id: string;
  amount: string;
  event: string;
  organizer: string;
  date: string;
  method?: string;
  customer: OrderDetail["customer"];
  tickets?: string;
  subtitle: string;
}): OrderDetail {
  const amount = Number(input.amount.replace(/[^\d]/g, ""));
  const fee = Math.round(amount * 0.127);
  const gst = Math.round(fee * 0.18);
  const ticketValue = amount - fee - gst;
  const count = Number.parseInt(input.tickets ?? "1", 10) || 1;
  return {
    id: input.id,
    subtitle: input.subtitle,
    amount: input.amount,
    amountNote: "Captured",
    lines: [
      { item: input.tickets ?? "Ticket order", note: input.event, qty: String(count), unit: rupees(Math.round(ticketValue / count)), total: rupees(ticketValue) },
      { item: "Booking & convenience fee", qty: "1", unit: rupees(fee), total: rupees(fee) },
      { item: "GST (18%)", qty: "—", unit: "—", total: rupees(gst) },
    ],
    timeline: [
      { label: "Order created", time: input.date, tone: "neutral" },
      { label: "Payment captured", time: input.date, tone: "success" },
      { label: "Organizer settlement scheduled", time: "T+3 days", tone: "warning" },
    ],
    customer: input.customer,
    payment: { gateway: "Razorpay", method: input.method ?? "UPI", reference: `pay_${input.id.replace(/\W/g, "")}` },
    event: { name: input.event, date: input.date, organizer: input.organizer },
    ticketCount: count,
    ticketName: input.tickets ?? "Ticket order",
    fee: rupees(fee),
    feeNote: "12.7% take rate",
    gst: rupees(gst),
    gstNote: "18% itemized",
    payout: rupees(amount - fee - gst),
    payoutNote: "Settles T+3 days",
    eventDay: input.date,
  };
}
