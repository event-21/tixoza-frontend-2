// Per-order checkout state that must survive a refresh of the payment page but belongs to this tab only.
import type { ApiBooking } from "@/lib/api/attendee";
import type { BookingAmounts } from "@/lib/api/attendeeAdapters";

export interface OrderSession {
  /** Order detail doesn't return expires_at or the fee split, so they're kept from the booking response. */
  booking?: BookingAmounts;
  /** Razorpay prefill only; the booking API has no phone field. */
  phone?: string;
  idempotencyKey?: string;
  /** The gateway reported success: the page confirms instead of offering to pay again. */
  submitted?: boolean;
}

const keyFor = (code: string) => `tixoza-order:${code}`;

export function readOrderSession(code: string): OrderSession {
  try {
    return JSON.parse(window.sessionStorage.getItem(keyFor(code)) ?? "{}") as OrderSession;
  } catch {
    return {};
  }
}

export function patchOrderSession(code: string, patch: OrderSession) {
  try {
    window.sessionStorage.setItem(keyFor(code), JSON.stringify({ ...readOrderSession(code), ...patch }));
  } catch {
    // Storage blocked: the countdown is lost, payment still works.
  }
}

export function rememberBooking(booking: ApiBooking, phone: string) {
  const { ticket_amount, convenience_fee, promo_discount, tax_amount, expires_at } = booking;
  patchOrderSession(booking.order_code, {
    booking: { ticket_amount, convenience_fee, promo_discount, tax_amount, expires_at },
    phone: phone.trim() || undefined,
  });
}

/** Stable across retries and refreshes, so a repeat returns the same payment intent instead of a second charge. */
export function idempotencyKeyFor(code: string) {
  const existing = readOrderSession(code).idempotencyKey;
  if (existing) return existing;
  const key = crypto.randomUUID();
  patchOrderSession(code, { idempotencyKey: key });
  return key;
}
