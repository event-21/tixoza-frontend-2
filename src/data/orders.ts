// Orders & payments for the signed-in attendee (Orders / Payments page), adapted from GET attendee/orders/
// by `orderToPaymentOrder` in src/lib/api/attendeeAdapters.ts.

export type OrderStatus = "paid" | "refunded" | "failed";

export interface PaymentOrder {
  orderId: string;
  status: OrderStatus;
  /** Booked on (paid / refunded) or attempted on (failed) */
  createdAt: string;
  /** GST invoice for paid orders, credit note for refunds; the API doesn't return one yet */
  documentNo?: string;
  /** Failed orders: why the order didn't go through */
  failureReason?: string;
  kicker: string;
  title: string;
  image: string;
  startsAt: string;
  venue: string;
  /** Middle column: "Pass Type & Qty", "Ticket Details", ... */
  itemsLabel: string;
  itemsValue: string;
  itemsNote: string;
  /** Small line under the note; `highlight` prints it in the accent colour */
  itemsExtra: string;
  itemsExtraHighlight?: boolean;
  /** Payment column */
  paymentLabel: string;
  paymentMethod: string;
  paymentNote: string;
  /** Total paid, refund amount or cart total */
  amount: number;
  refundRef?: string;
  /** Gate pass for paid orders */
  ticketHref: string;
  /** Event page, for Retry Booking */
  eventHref: string;
}

/** Header numbers: every order counts as a booking; spend from paid ones; each paid or refunded order has a PDF record. */
export function orderStats(orders: PaymentOrder[]) {
  const paid = orders.filter((o) => o.status === "paid");
  return {
    bookings: orders.length,
    spent: paid.reduce((sum, o) => sum + o.amount, 0),
    invoices: orders.filter((o) => o.status !== "failed").length,
  };
}
