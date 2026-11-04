// Finance Overview sample data. There are no admin or ledger APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`, `ledger/*`).

export type TransactionStatus = "successful" | "pending" | "refunded";
export type PaymentMethod = "upi" | "card" | "netbanking";

export interface FinanceTransaction {
  id: string;
  event: string;
  orderRef: string;
  organizer: string;
  date: string;
  amount: string;
  method: PaymentMethod;
  methodLabel: string;
  /** QR icon instead of the bank one for this UPI row */
  qr?: boolean;
  status: TransactionStatus;
}

export interface RevenuePoint {
  label: string;
  /** Lakh rupees */
  net: number;
  /** Lakh rupees */
  prior: number;
  /** Dot on the line */
  marker?: boolean;
}

export type RevenueView = "Daily" | "Weekly" | "Cumulative";

export const FINANCE_SUMMARY = {
  revenue: "₹38,59,616",
  growth: 8.4,
  revenueNote: "Net marketplace commission and ticketing platform margin",
  prevCycle: "₹35,60,530",
  cards: [
    { label: "Gross Volume", value: "₹4,82,45,200", note: "Gross ticket sales", footLabel: "Success Rate", footValue: "99.4%" },
    { label: "Refunds", value: "₹2,45,800", note: "Processed & in-flight", footLabel: "Dispute Ratio", footValue: "0.05%", footAccent: true },
    { label: "Organizer Payouts", value: "₹84,12,500", note: "Settled & queued batch", footLabel: "Next Payout Run", footValue: "Today, 18:00" },
  ],
};

/** The design's pinned peak card. */
export const REVENUE_PEAK = { label: "Peak Day: 25 Feb 2026", value: "₹2,84,320", change: "+22.4%" };

export const TRANSACTION_TOTAL = 1482;
export const TRANSACTIONS_PER_PAGE = 6;

const NET = [12.3, 14.2, 16.3, 18.3, 20, 21, 20.4, 20, 21.6, 24.4, 27, 29.8, 32.4, 34, 34.4, 33.9, 33.1, 33.6, 35.3, 37.4, 39.7, 41.6, 43.6, 45.2, 46.2, 46.6, 45.4, 43.9, 43];
const PRIOR = [8.8, 8.6, 8.6, 9.5, 10.8, 12.2, 13.7, 14.8, 15.1, 14.7, 14.2, 14, 14.2, 15.5, 17.5, 20, 21.8, 23, 23.5, 24, 25.2, 24.6, 24.2, 25, 27.3, 29.6, 30.6, 30.6, 30.4];
const MARKERS = new Set([6, 12, 18, 28]);

const dayLabel = (i: number) => (i === 28 ? "Mar 01" : `Feb ${String(i + 1).padStart(2, "0")}`);

const DAILY: RevenuePoint[] = NET.map((net, i) => ({ label: dayLabel(i), net, prior: PRIOR[i]!, ...(MARKERS.has(i) && { marker: true }) }));

const sum = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 10) / 10;

export const PEAK_INDEX = 24;

export function revenueSeries(view: RevenueView): RevenuePoint[] {
  if (view === "Daily") return DAILY;
  if (view === "Cumulative") {
    return DAILY.map((p, i) => ({ label: p.label, net: sum(NET.slice(0, i + 1)), prior: sum(PRIOR.slice(0, i + 1)), marker: p.marker }));
  }
  return Array.from({ length: 4 }, (_, w) => ({
    label: `Week ${w + 1}`,
    net: sum(NET.slice(w * 7, w * 7 + 7)),
    prior: sum(PRIOR.slice(w * 7, w * 7 + 7)),
    marker: true,
  }));
}

export const RECENT_TRANSACTIONS: FinanceTransaction[] = [
  { id: "TXN-9482019", event: "Suvarn Navratri Premium Dome", orderRef: "ORD-7721", organizer: "Gujarat Heritage Trust", date: "28 Feb 2026, 14:32 IST", amount: "₹4,999", method: "upi", methodLabel: "UPI (GPay)", status: "successful" },
  { id: "TXN-9482018", event: "Arijit Singh Symphony Arena Live", orderRef: "ORD-7720", organizer: "LivePulse Entertainment", date: "28 Feb 2026, 14:18 IST", amount: "₹12,450", method: "card", methodLabel: "Credit Card (HDFC)", status: "successful" },
  { id: "TXN-9482017", event: "Sunburn Beach Electronic Fest", orderRef: "ORD-7719", organizer: "Percept Live India", date: "28 Feb 2026, 14:02 IST", amount: "₹3,500", method: "upi", methodLabel: "UPI (PhonePe)", qr: true, status: "pending" },
  { id: "TXN-9482016", event: "India vs England T20 Warm-up", orderRef: "ORD-7718", organizer: "BCCI Stadium Operations", date: "28 Feb 2026, 13:51 IST", amount: "₹8,000", method: "card", methodLabel: "Debit Card (ICICI)", status: "refunded" },
  { id: "TXN-9482015", event: "Comic Con India SuperPass Gold", orderRef: "ORD-7715", organizer: "Comic Con Media Group", date: "28 Feb 2026, 13:40 IST", amount: "₹2,899", method: "netbanking", methodLabel: "Net Banking (SBI)", status: "successful" },
  { id: "TXN-9482014", event: "Zomaland Food & Music Fest VIP", orderRef: "ORD-7712", organizer: "Zomato Live Experiences", date: "28 Feb 2026, 13:22 IST", amount: "₹5,400", method: "upi", methodLabel: "UPI (Paytm)", status: "successful" },
];
