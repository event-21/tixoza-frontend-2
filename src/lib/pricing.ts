// Single source of truth for ticket pricing so event detail and checkout always agree.
// API events: the event's convenience fee per paid ticket and no GST (backend rule).
// Mock events keep the design figures (₹60/ticket + 2% → ₹6,397 → ₹180 fee, ₹128 tax) until checkout is on the API.

import type { EventDetail } from "@/data/eventDetails";

export const PLATFORM_FEE_PER_TICKET = 60;
export const TAX_RATE = 0.02;

export interface PricingRules {
  feePerTicket: number;
  taxRate: number;
}

const MOCK_RULES: PricingRules = { feePerTicket: PLATFORM_FEE_PER_TICKET, taxRate: TAX_RATE };

export function pricingRules(event: Pick<EventDetail, "convenienceFee">): PricingRules {
  return event.convenienceFee === undefined ? MOCK_RULES : { feePerTicket: event.convenienceFee, taxRate: 0 };
}

export interface PromoCode {
  code: string;
  /** Shown after the saved amount, e.g. "festival savings" */
  label: string;
  /** Returns the discount in rupees for a given subtotal */
  discount: (subtotal: number) => number;
}

export const PROMO_CODES: Record<string, PromoCode> = {
  INDIE2026: { code: "INDIE2026", label: "festival savings", discount: (s) => Math.min(500, s) },
  TIXOZA10: { code: "TIXOZA10", label: "member savings", discount: (s) => Math.min(300, Math.round(s * 0.1)) },
};

export function findPromo(input: string): PromoCode | null {
  return PROMO_CODES[input.trim().toUpperCase()] ?? null;
}

export interface PriceBreakdown {
  subtotal: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
}

/** `ticketCount` = paid tickets; free tickets carry no fee. */
export function priceOrder(
  subtotal: number,
  ticketCount: number,
  promo?: PromoCode | null,
  rules: PricingRules = MOCK_RULES,
): PriceBreakdown {
  const platformFee = rules.feePerTicket * ticketCount;
  const taxes = Math.round(subtotal * rules.taxRate);
  const discount = promo ? promo.discount(subtotal) : 0;
  return { subtotal, platformFee, taxes, discount, total: subtotal + platformFee + taxes - discount };
}
