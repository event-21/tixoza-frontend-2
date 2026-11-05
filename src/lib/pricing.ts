// Pre-booking estimate for the event page and the checkout summary, built from the event's own API fields:
// ticket price + the event's convenience fee per paid ticket. Once an order exists every amount comes from the API.

import type { EventDetail } from "@/data/eventDetails";

/** Design fixtures only (src/data/passes.ts). */
export const PLATFORM_FEE_PER_TICKET = 60;
export const TAX_RATE = 0.02;

export interface PriceBreakdown {
  subtotal: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
}

/** `paidTickets` = tickets with a price; free tickets carry no fee. */
export function priceOrder(subtotal: number, paidTickets: number, event: Pick<EventDetail, "convenienceFee">): PriceBreakdown {
  const platformFee = (event.convenienceFee ?? 0) * paidTickets;
  return { subtotal, platformFee, taxes: 0, discount: 0, total: subtotal + platformFee };
}
