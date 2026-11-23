// Signed-in attendee endpoints: profile, saved events, orders, refunds.
// List shapes were checked against https://tixoza.com/api/ with a test account; order/ticket fields
// marked "per docs" come from the Postman collection because the test account has no orders yet.
import { setTokens, getTokens } from "@/lib/auth/tokens";
import { bookingSchema, changePasswordSchema, checked, profileUpdateSchema } from "@/lib/validation";
import type { Profile } from "./auth";
import { apiFetch, seg, type PageResult } from "./client";

/* ------------------------------------------------------------------ */
/* Profile                                                              */
/* ------------------------------------------------------------------ */

export type ProfileUpdate = Partial<Pick<Profile, "name" | "email" | "phone" | "dob" | "city" | "timezone">>;

/** 400 "Email already in use." / "Phone already in use." */
export const updateMe = (patch: ProfileUpdate) =>
  apiFetch<Profile>("accounts/me/", { method: "PATCH", body: checked(profileUpdateSchema, patch), auth: "required" });

/**
 * Signs out every session, this one included; the response's token pair belongs to a new session,
 * so it replaces the stored pair (the old one now answers 401 session_revoked).
 */
export async function changePassword(oldPassword: string, newPassword: string) {
  const tokens = await apiFetch<{ access: string; refresh: string }>("accounts/password/change/", {
    method: "POST",
    body: checked(changePasswordSchema, { old_password: oldPassword, new_password: newPassword }),
    auth: "required",
  });
  if (tokens?.access && getTokens()) setTokens({ access: tokens.access, refresh: tokens.refresh });
}

/* ------------------------------------------------------------------ */
/* Sessions (signed-in devices)                                         */
/* ------------------------------------------------------------------ */

export interface ApiSession {
  id: string;
  /** Raw browser string; parsed for display in sessionAdapters.ts */
  user_agent: string;
  ip_address: string | null;
  created_at: string;
  /** Updated at most every 5 minutes */
  last_used_at: string;
  /** The device making this request */
  is_current: boolean;
}

/** Plain array (not paginated), most recently used first. Logins from before sessions existed aren't listed. */
export const listSessions = () => apiFetch<ApiSession[]>("accounts/sessions/", { auth: "required" });

/** 204. Revokes that device's access and refresh tokens at once; 404 if not yours or already signed out. */
export const revokeSession = (id: string) =>
  apiFetch<null>(`accounts/sessions/${seg(id)}/`, { method: "DELETE", auth: "required" });

/** Signs out every device except this one; `revoked` can be 0. */
export const revokeOtherSessions = () =>
  apiFetch<{ revoked: number }>("accounts/sessions/", { method: "DELETE", auth: "required" });

/* ------------------------------------------------------------------ */
/* Saved events                                                         */
/* ------------------------------------------------------------------ */

export interface ApiSavedEvent {
  id: string | number;
  event: {
    id: string;
    title: string;
    slug: string;
    organizer_name?: string;
    /** Venue name; some responses nest the full venue object instead */
    venue: string | { venue?: string; city?: string };
    city?: string;
    country?: string;
    tags?: string[];
    image: string | null;
    category: string;
    start_at: string;
    end_at: string;
  };
  created_at: string;
  min_price: number | string | null;
}

/** Plain array (no pagination), newest first. */
export const listSaved = () => apiFetch<ApiSavedEvent[]>("attendee/saved/", { auth: "required" });

/** `eventId` is the event UUID. 400 if already saved. */
export const saveEvent = (eventId: string) =>
  apiFetch<ApiSavedEvent>("attendee/saved/", { method: "POST", body: { event_id: eventId }, auth: "required" });

/** Path takes the event UUID, not the saved-item id. */
export const unsaveEvent = (eventId: string) =>
  apiFetch<null>(`attendee/saved/${seg(eventId)}/`, { method: "DELETE", auth: "required" });

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

/** "pending" lists reserved, unpaid orders. */
export type OrderTab = "upcoming" | "past" | "cancelled" | "pending";

export interface ApiOrderItem {
  ticket_type: string;
  name: string;
  quantity: number;
  unit_price: string;
}

export interface ApiOrderListItem {
  id: string;
  order_code: string;
  event: string;
  event_title: string;
  event_slug: string;
  event_image: string | null;
  event_start_at: string;
  event_end_at: string;
  venue_name: string;
  city: string;
  organizer_name: string;
  quantity: number;
  items: ApiOrderItem[];
  /** e.g. "2× VIP, 1× Early Bird" */
  ticket_summary: string;
  total_amount: string;
  currency: string;
  status: string;
  created_at: string;
  refund_initiated_at: string | null;
  refund_type: string | null;
  refund_amount: string | null;
}

export const listOrders = (tab: OrderTab, pageSize = 100) =>
  apiFetch<PageResult<ApiOrderListItem>>("attendee/orders/", { query: { tab, page_size: pageSize }, auth: "required" });

export type PassStatus = "valid" | "scanned" | "refunded" | "cancelled" | "expired";

/** Per docs: tickets stay listed after cancel/refund. */
export interface ApiOrderTicket {
  uuid?: string;
  id?: string;
  ticket_type?: string;
  ticket_type_name?: string;
  name?: string;
  price: string;
  status: "active" | "used" | "voided";
  pass_status: PassStatus;
  checked_in?: boolean;
}

/** Same shape in order detail and ticket detail. Coordinates arrive as strings ("19.004700") from ticket detail. */
export interface ApiEventDetails {
  id: string;
  title: string;
  slug: string;
  image: string | null;
  start_at: string;
  end_at: string;
  timezone: string;
  venue: {
    venue: string;
    address: string;
    city: string;
    country: string;
    latitude: number | string | null;
    longitude: number | string | null;
  };
}

/** Per docs */
export interface ApiOrderDetail {
  id: string;
  order_code: string;
  buyer_name: string;
  buyer_email: string;
  status: string;
  total_amount: string;
  ticket_amount?: string;
  convenience_fee?: string;
  currency: string;
  event: string;
  event_details: ApiEventDetails;
  items: ApiOrderItem[];
  tickets: ApiOrderTicket[];
  can_cancel: boolean;
  is_order_refundable: boolean;
}

export const getOrder = (code: string) =>
  apiFetch<ApiOrderDetail>(`attendee/orders/${seg(code)}/`, { auth: "required" });

/** One ticket with its order and event. The order-detail ticket fields plus the ones below. */
export interface ApiTicketDetail {
  id: string;
  ticket_type: string;
  ticket_name: string;
  price: string;
  buyer_email: string;
  /** Also the QR value */
  uuid: string;
  checked_in: boolean;
  checked_in_at: string | null;
  status: "active" | "used" | "voided";
  pass_status: PassStatus;
  voided_at: string | null;
  voided_reason: string;
  is_valid: boolean;
  order_code: string;
  order_status: string;
  buyer_name: string;
  organizer_name: string;
  event_details: ApiEventDetails;
}

/** `uuid` is the ticket's uuid (= its QR value). 404 if unknown or not in one of your orders. */
export const getTicket = (uuid: string) =>
  apiFetch<ApiTicketDetail>(`attendee/tickets/${seg(uuid)}/`, { auth: "required" });

/** Per docs */
export interface ApiRefundPreview {
  order_code?: string;
  hours_until_event: number;
  refund_percentage: number;
  breakdown: { total_refund_amount: string | number } & Record<string, string | number>;
  policy_message: string;
}

export const getRefundPreview = (code: string) =>
  apiFetch<ApiRefundPreview>(`attendee/orders/${seg(code)}/refund/preview/`, { auth: "required" });

/* ------------------------------------------------------------------ */
/* Booking and payment                                                  */
/* ------------------------------------------------------------------ */

export interface BookingInput {
  buyer_email: string;
  buyer_name?: string;
  items: { ticket_type: string; quantity: number }[];
  promo_code?: string;
}

export interface ApiBooking {
  order_code: string;
  total_amount: string;
  ticket_amount: string;
  convenience_fee: string;
  promo_discount: string;
  tax_amount: string;
  items: ApiOrderItem[];
  /** The reservation holds for about 20 minutes. */
  expires_at: string;
}

/** Reserves the tickets and creates the order. Prices come from this response, never from the client. */
export const createBooking = (input: BookingInput) =>
  apiFetch<ApiBooking>("attendee/book/", { method: "POST", auth: "required", body: checked(bookingSchema, input) });

/** `provider_key` is the gateway's public key, `payment_id` its order id. A free or already-paid order answers status "paid". */
export interface ApiPaymentIntent {
  order_code: string;
  status: string;
  /** Rupees, e.g. "1630.00". Absent when the order is already paid. */
  amount?: string | number;
  payment_id?: string;
  payment_provider?: string;
  client_secret?: string;
  provider_key?: string;
  /** Older name of `provider_key`, still read in case a backend sends it. */
  provider_id?: string;
  currency?: string;
  redirect_url?: string;
}

/** The key makes a retry return the same payment intent instead of a second charge. Keep it for the whole attempt. */
export const createPayment = (code: string, idempotencyKey: string, returnUrl?: string) =>
  apiFetch<ApiPaymentIntent>(`attendee/orders/${seg(code)}/pay/`, {
    method: "POST",
    auth: "required",
    headers: { "Idempotency-Key": idempotencyKey },
    body: returnUrl ? { return_url: returnUrl } : {},
  });

/** Gives back the seats of a reserved, unpaid order. 400 once the order is paid, so a late payment is never undone. */
export const releaseOrder = (code: string) =>
  apiFetch<{ order_code: string; status: string }>(`attendee/orders/${seg(code)}/release/`, { method: "POST", auth: "required" });

/* ------------------------------------------------------------------ */
/* Cancellation                                                         */
/* ------------------------------------------------------------------ */

export interface ApiCancelResult {
  refund_request_id: string;
  order_code: string;
  status: string;
  refund_percentage: number;
  estimated_refund: string | number;
  message: string;
}

/** Cancels the whole order; single tickets can't be cancelled. */
export const cancelOrder = (code: string, reason?: string) =>
  apiFetch<ApiCancelResult>(`attendee/orders/${seg(code)}/cancel/`, { method: "POST", auth: "required", body: reason ? { reason } : {} });

export interface ApiRefundStatus {
  refund_request_id: string;
  status: "pending" | "approved" | "processing" | "completed" | "failed" | "rejected";
  refund_type: "user_cancellation" | "organizer_specific" | "organizer_bulk" | "admin";
  /** e.g. "razorpay" */
  refund_method?: string | null;
  /** The gateway's refund id, e.g. "rfnd_…" */
  refund_reference?: string | null;
  /** ticket_amount, *_refunded fees, promo_discount_adjustment and total_refund_amount */
  breakdown: { total_refund_amount?: string | number } & Record<string, string | number>;
  created_at: string;
  completed_at: string | null;
  message?: string;
}

/** 404 when the order has no refund. */
export const getRefundStatus = (code: string) =>
  apiFetch<ApiRefundStatus>(`attendee/orders/${seg(code)}/refund/status/`, { auth: "required" });
