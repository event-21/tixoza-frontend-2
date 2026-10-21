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

/** Other sessions are logged out; this one continues with the new token pair. */
export async function changePassword(oldPassword: string, newPassword: string) {
  const tokens = await apiFetch<{ access: string; refresh: string }>("accounts/password/change/", {
    method: "POST",
    body: { old_password: oldPassword, new_password: newPassword },
    auth: "required",
  });
  if (tokens?.access && getTokens()) setTokens({ access: tokens.access, refresh: tokens.refresh });
}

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
  event_details: {
    id: string;
    title: string;
    slug: string;
    image: string | null;
    start_at: string;
    end_at: string;
    timezone: string;
    venue: { venue: string; address: string; city: string; country: string; latitude: number | null; longitude: number | null };
  };
  items: ApiOrderItem[];
  tickets: ApiOrderTicket[];
  can_cancel: boolean;
  is_order_refundable: boolean;
}

export const getOrder = (code: string) =>
  apiFetch<ApiOrderDetail>(`attendee/orders/${encodeURIComponent(code)}/`, { auth: "required" });

/** Per docs */
export interface ApiRefundPreview {
  hours_until_event: number;
  refund_percentage: number;
  breakdown: { total_refund_amount: string | number } & Record<string, string | number>;
  policy_message: string;
}

export const getRefundPreview = (code: string) =>
  apiFetch<ApiRefundPreview>(`attendee/orders/${encodeURIComponent(code)}/refund/preview/`, { auth: "required" });
