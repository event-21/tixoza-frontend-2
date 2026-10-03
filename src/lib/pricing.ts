// Single source of truth for ticket pricing so event detail and checkout always agree.
// Rates reproduce the checkout design figures (₹6,397 → ₹180 fee, ₹128 tax);
// confirm the final fee/GST rules with finance before going live.

export const PLATFORM_FEE_PER_TICKET = 60;
export const TAX_RATE = 0.02;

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

export function priceOrder(subtotal: number, ticketCount: number, promo?: PromoCode | null): PriceBreakdown {
  const platformFee = PLATFORM_FEE_PER_TICKET * ticketCount;
  const taxes = Math.round(subtotal * TAX_RATE);
  const discount = promo ? promo.discount(subtotal) : 0;
  return { subtotal, platformFee, taxes, discount, total: subtotal + platformFee + taxes - discount };
}
