// Signed-in attendee endpoints: profile, saved events, orders, refunds.
// List shapes were checked against https://tixoza.com/api/ with a test account; order/ticket fields
// marked "per docs" come from the Postman collection because the test account has no orders yet.
import { setTokens, getTokens } from "@/lib/auth/tokens";
import type { Profile } from "./auth";
import { apiFetch } from "./client";

/* ------------------------------------------------------------------ */
/* Profile                                                              */
/* ------------------------------------------------------------------ */

export type ProfileUpdate = Partial<Pick<Profile, "name" | "email" | "phone" | "dob" | "city" | "timezone">>;

/** 400 "Email already in use." / "Phone already in use." */
export const updateMe = (patch: ProfileUpdate) =>
  apiFetch<Profile>("accounts/me/", { method: "PATCH", body: patch, auth: "required" });

/**
 * Signs out every session, this one included; the response's token pair belongs to a new session,
 * so it replaces the stored pair (the old one now answers 401 session_revoked).
 */
export async function changePassword(oldPassword: string, newPassword: string) {
  const tokens = await apiFetch<{ access: string; refresh: string }>("accounts/password/change/", {
    method: "POST",
    body: { old_password: oldPassword, new_password: newPassword },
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
  apiFetch<null>(`accounts/sessions/${encodeURIComponent(id)}/`, { method: "DELETE", auth: "required" });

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
  apiFetch<null>(`attendee/saved/${encodeURIComponent(eventId)}/`, { method: "DELETE", auth: "required" });

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

export type OrderTab = "upcoming" | "past" | "cancelled";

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

export interface PageResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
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
  apiFetch<ApiOrderDetail>(`attendee/orders/${encodeURIComponent(code)}/`, { auth: "required" });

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
  apiFetch<ApiTicketDetail>(`attendee/tickets/${encodeURIComponent(uuid)}/`, { auth: "required" });

/** Per docs */
export interface ApiRefundPreview {
  hours_until_event: number;
  refund_percentage: number;
  breakdown: { total_refund_amount: string | number } & Record<string, string | number>;
  policy_message: string;
}

export const getRefundPreview = (code: string) =>
  apiFetch<ApiRefundPreview>(`attendee/orders/${encodeURIComponent(code)}/refund/preview/`, { auth: "required" });
