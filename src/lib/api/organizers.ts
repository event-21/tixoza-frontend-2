// Endpoints for the signed-in organizer: profile, KYC, events, tickets, orders, gate staff, payouts.
// Types follow the backend's own schema at /api/schema/ where it describes a body; analytics and ledger bodies aren't
// described there, so those stay open (docs/BACKEND_REQUIREMENTS.md).
import { z } from "zod";
import { getTokens, setTokens } from "@/lib/auth/tokens";
import { checked, csvFileSchema, cancelEventSchema, eventCreateSchema, eventUpdateSchema, imageFileSchema, invitationIdentitySchema, kycFileSchema, onboardSchema, orgUpdateSchema, refundSchema, reorderSchema, scannerSchema, ticketCreateSchema, ticketUpdateSchema, withdrawalSchema, type EventInput, type TicketInput } from "@/lib/validation";
import { apiFetch, apiFetchAll, seg, UPLOAD_TIMEOUT_MS, type PageResult, type QueryValue } from "./client";

const required = { auth: "required" } as const;
type Open = Record<string, unknown>;

/* ------------------------------------------------------------------ */
/* Profile and KYC                                                      */
/* ------------------------------------------------------------------ */

export interface PayoutAccount {
  account_type: string;
  account_holder_name: string;
  bank_name: string;
  account_number: string;
  ifsc: string;
  branch_name: string;
}

export interface OrganizerProfile extends Open {
  id: string;
  organization_name: string;
  slug?: string;
  short_bio?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  tax_id?: string | null;
  is_verified?: boolean;
  payout_status?: "not_started" | "pending" | "verified" | "failed";
  payout_account?: PayoutAccount | null;
  verification_docs?: OrganizerDoc[];
  is_published?: boolean;
  published_at?: string | null;
  created_at?: string;
  kyc_status?: string | null;
  kyc_rejection_reason?: string | null;
  kyc_documents_request?: { documents?: string[]; message?: string; requested_at?: string } | null;
}

export interface OrganizerDoc extends Open {
  id: string;
  doc_type?: string;
  file: string;
  file_name?: string;
  status?: "pending" | "approved" | "rejected";
  rejection_reason?: string | null;
  uploaded_at: string;
  reviewed: boolean;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
}

/**
 * The response carries a new token pair with the organizer role. It replaces the stored pair so organizer routes work
 * without signing in again.
 */
export async function onboardOrganizer(input: { organization_name: string }): Promise<OrganizerProfile> {
  const body = await apiFetch<OrganizerProfile & { access?: string; refresh?: string }>("organizers/onboard/", { ...required, method: "POST", body: checked(onboardSchema, input) });
  const { access, refresh, ...profile } = body;
  if (access && refresh && getTokens()) setTokens({ access, refresh });
  return profile as OrganizerProfile;
}

export const getMyOrganizer = () => apiFetch<OrganizerProfile>("organizers/me/", required);

/** GET masks the account number ("••••7890"); sending that back would overwrite the real one, so it's left out. */
export function updateMyOrganizer(patch: Partial<Omit<OrganizerProfile, "id">>) {
  const account = patch.payout_account as Partial<PayoutAccount> | null | undefined;
  const masked = !!account && /[•*xX]{3}/.test(account.account_number ?? "");
  const body = masked ? { ...patch, payout_account: { ...account, account_number: undefined } } : patch;
  return apiFetch<OrganizerProfile>("organizers/me/", { ...required, method: "PATCH", body: checked(orgUpdateSchema, body) });
}

export interface UpiVerification {
  vpa: string;
  recipient_name: string;
  /** null for app handles such as @okicici */
  bank_name: string | null;
  verified: boolean;
}

const vpaSchema = z.object({ vpa: z.string().trim().regex(/^[\w.-]{2,256}@[a-zA-Z][\w.-]{1,64}$/, "Enter a valid UPI ID, like name@bank.") });

/** 400 `{vpa: [...]}` for a malformed or unknown VPA; 503 when the lookup is unavailable. */
export const verifyUpiVpa = (vpa: string) =>
  apiFetch<UpiVerification>("organizers/me/payout/upi/verify/", { ...required, method: "POST", body: checked(vpaSchema, { vpa }) });

export function uploadOrganizerDoc(file: File, docType?: string) {
  const form = new FormData();
  form.append("file", checked(kycFileSchema, file));
  if (docType) form.append("doc_type", docType);
  return apiFetch<OrganizerDoc>("organizers/me/docs/", { ...required, method: "POST", body: form, timeoutMs: UPLOAD_TIMEOUT_MS });
}

export const listOrganizerDocs = () => apiFetchAll<OrganizerDoc>("organizers/me/docs/view/", required);

/** Only documents that haven't been reviewed can be removed. */
export const deleteOrganizerDoc = (id: string) => apiFetch<null>(`organizers/me/docs/${seg(id)}/`, { ...required, method: "DELETE" });

/* ------------------------------------------------------------------ */
/* Analytics                                                            */
/* ------------------------------------------------------------------ */

export const getOrganizerKpis = () => apiFetch<Open>("organizers/me/analytics/kpis/", required);
export const getMonthlyTicketSales = () => apiFetch<Open | Open[]>("organizers/me/analytics/monthly-tickets-sales/", required);
export type TrendRange = "7d" | "30d" | "90d";

export interface SalesTrendPoint {
  date: string;
  tickets_sold: number;
  /** Net to the organizer */
  revenue: number;
  gross_revenue?: number;
}

export const getEventSalesTrend = (eventId: string, range: TrendRange = "30d") =>
  apiFetch<SalesTrendPoint[]>(`organizers/me/events/${seg(eventId)}/sales-trend/`, { ...required, query: { range } });
export const getEventCheckinStats = (eventId: string) => apiFetch<Open>(`organizers/me/events/${seg(eventId)}/checkin-stats/`, required);

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

export interface OrganizerOrderParams {
  status?: string;
  event_id?: string;
  created_at__date?: string;
  search?: string;
  page?: number;
}

export interface OrganizerOrder extends Open {
  order_code: string;
  event_id?: string;
  buyer_email?: string;
  buyer_name?: string;
  quantity?: number;
  total_amount: string;
  status?: string;
  created_at: string;
  event_title: string;
}

export interface PaymentBreakdown {
  gross_amount: string;
  convenience_fee?: string;
  promo_discount?: string;
  platform_fee?: string;
  gateway_fee?: string;
  tax_amount?: string;
  net_to_organizer: string;
  total_paid_by_buyer: string;
  currency?: string;
}

export interface OrganizerOrderDetail extends OrganizerOrder {
  payment_id?: string;
  event?: Open;
  payment_breakdown?: PaymentBreakdown;
  tickets?: { id: string; ticket_type: string; ticket_name: string; uuid: string; checked_in: boolean; checked_in_at: string | null; status?: string; price?: string }[];
}

export const listOrganizerOrders = (params: OrganizerOrderParams = {}) =>
  apiFetch<PageResult<OrganizerOrder>>("organizers/me/orders/", { ...required, query: params as Record<string, QueryValue> });
export const listAllOrganizerOrders = (params: Omit<OrganizerOrderParams, "page"> = {}) =>
  apiFetchAll<OrganizerOrder>("organizers/me/orders/", { ...required, query: params as Record<string, QueryValue> });
export const getOrganizerOrder = (code: string) => apiFetch<OrganizerOrderDetail>(`organizers/me/orders/${seg(code)}/`, required);
export const resendOrderTickets = (code: string) => apiFetch<Open>(`organizers/me/orders/${seg(code)}/resend-email/`, { ...required, method: "POST" });
export const refundOrganizerOrder = (code: string, input: { reason: string }) =>
  apiFetch<Open>(`organizers/me/orders/${seg(code)}/refund/`, { ...required, method: "POST", body: checked(refundSchema, input) });

/** Voids an unpaid (pending/reserved) or free order and its QR codes. A paid order answers 400: refund it instead. */
export const cancelOrganizerOrder = (code: string, input: { reason: string }) =>
  apiFetch<{ order_code: string; status: string; tickets_voided: number }>(`organizers/me/orders/${seg(code)}/cancel/`, {
    ...required,
    method: "POST",
    body: checked(refundSchema, input),
  });

export interface RefundBreakdown {
  ticket_amount: string;
  convenience_fee?: string;
  platform_fee?: string;
  gateway_fee?: string;
  tax_amount?: string;
  promo_discount?: string;
}

export interface OrderRefundPreview {
  order_code: string;
  eligible: boolean;
  /** Why it isn't eligible */
  reason: string | null;
  refund_amount: string;
  breakdown?: RefundBreakdown;
  currency?: string;
}

export const getOrderRefundPreview = (code: string) => apiFetch<OrderRefundPreview>(`organizers/me/orders/${seg(code)}/refund/preview/`, required);

export interface EventCancelPreview {
  event_id?: string;
  paid_orders: number;
  refund_total: string;
  currency?: string;
}

export const getEventCancelPreview = (eventId: string) => apiFetch<EventCancelPreview>(`organizers/me/events/${seg(eventId)}/cancel/preview/`, required);

/** Refunds every paid order of the event; `cancel_event` also cancels the event itself. */
export const cancelOrganizerEvent = (eventId: string, input: { reason: string; cancel_event: boolean }) =>
  apiFetch<Open>(`organizers/me/events/${seg(eventId)}/cancel/`, { ...required, method: "POST", body: checked(cancelEventSchema, input) });

/* ------------------------------------------------------------------ */
/* Withdrawals and ledger                                               */
/* ------------------------------------------------------------------ */

export interface Withdrawal extends Open {
  id: string;
  amount: string;
  status: "pending" | "approved" | "processing" | "settled" | "failed" | "rejected";
  requested_at: string;
  processed_at?: string | null;
  settled_at?: string | null;
  failure_reason?: string | null;
  /** "bank_account" or "upi" */
  method?: string;
  /** "HDFC ••••7890" */
  destination?: string;
  rejection_reason?: string | null;
}

export interface WithdrawalRefusal {
  detail: string;
  balance?: string | number;
  min_required?: string | number;
  shortfall?: string | number;
  requested?: string | number;
}

/** 400 with `WithdrawalRefusal` below the minimum or above the balance. */
export const createWithdrawal = (input: { amount: number }) =>
  apiFetch<Withdrawal>("organizers/me/withdrawals/", { ...required, method: "POST", body: checked(withdrawalSchema, input) });
export const listWithdrawals = () => apiFetchAll<Withdrawal>("organizers/me/withdrawals/", required);
export const deleteWithdrawal = (id: string) => apiFetch<null>(`organizers/me/withdrawals/${seg(id)}/`, { ...required, method: "DELETE" });

export interface LedgerParams {
  tx_type?: string;
  event_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  search?: string;
}

export interface LedgerEntry extends Open {
  id: string;
  entry_type?: "CREDIT" | "DEBIT";
  amount: string;
  signed_amount?: string;
  running_balance?: string;
  currency?: string;
  tx_type: string;
  tx_type_display?: string;
  account_name?: string;
  order_code?: string | null;
  event_title?: string | null;
  narration?: string;
  created_at: string;
  /** Detail only */
  account_type?: string;
  event_id?: string | null;
  tx_ref?: string;
}

export const getPassbook = (params: LedgerParams = {}) =>
  apiFetch<PageResult<LedgerEntry>>("ledger/organizer/passbook/", { ...required, query: params as Record<string, QueryValue> });
export const getPassbookEntry = (id: string) => apiFetch<LedgerEntry>(`ledger/organizer/passbook/${seg(id)}/`, required);

export interface OrganizerBalance extends Open {
  current_balance: string;
  total_earned?: string;
  total_held?: string;
  withdrawable_balance?: string;
  total_withdrawn?: string;
  min_payout?: string;
  pending_settlement?: string;
  next_payout_at?: string;
  currency?: string;
}

export const getOrganizerBalance = () => apiFetch<OrganizerBalance>("ledger/organizer/balance/", required);

export interface RevenueSeries {
  range: TrendRange;
  series: { date: string; gross: string; net: string }[];
}

export const getOrganizerRevenueSeries = (range: TrendRange = "30d") => apiFetch<RevenueSeries>("ledger/organizer/revenue-series/", { ...required, query: { range } });

/* ------------------------------------------------------------------ */
/* Events                                                               */
/* ------------------------------------------------------------------ */

export interface OrganizerEvent extends Open {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "pending_approval" | "published" | "unpublished" | "cancelled" | "rejected" | "changes_requested" | "archived";
  start_at: string;
  end_at: string;
  capacity?: number;
  available_capacity?: number;
  image?: string | null;
  category?: string;
  attachments_data?: EventAttachment[];
  total_tickets_sold?: number;
  ticket_sales_by_type?: unknown;
  revenue?: string | number;
  /** Detail only */
  gross_revenue?: string | number;
  net_revenue?: string | number;
  tags?: string[];
  total_views?: number;
  unique_visitors?: number;
}

export interface EventAttachment {
  id: string;
  file: string;
  caption?: string;
  order?: number;
  uploaded_at: string;
}

/** The API takes multipart forms: booleans as "true"/"false" and lists as JSON strings. */
function eventForm(input: Record<string, unknown>, image?: File, attachments: File[] = []) {
  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null) continue;
    form.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
  }
  if (image) form.append("image", checked(imageFileSchema, image));
  for (const file of attachments) form.append("attachments", checked(imageFileSchema, file));
  return form;
}

export const createEvent = (organizerId: string, input: EventInput, image?: File, attachments?: File[]) =>
  apiFetch<OrganizerEvent>("organizers/me/events/", {
    ...required,
    method: "POST",
    body: eventForm({ organizer: organizerId, ...checked(eventCreateSchema, input) }, image, attachments),
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });

export const listMyEvents = () => apiFetchAll<OrganizerEvent>("organizers/me/events/", required);
export const getMyEvent = (id: string) => apiFetch<OrganizerEvent>(`organizers/me/events/${seg(id)}/`, required);

export const updateEvent = (id: string, patch: Partial<EventInput>, image?: File) =>
  apiFetch<OrganizerEvent>(`organizers/me/events/${seg(id)}/`, { ...required, method: "PATCH", body: eventForm(checked(eventUpdateSchema, patch), image), timeoutMs: UPLOAD_TIMEOUT_MS });

/** 400 once the event has orders. */
export const deleteEvent = (id: string) => apiFetch<null>(`organizers/me/events/${seg(id)}/`, { ...required, method: "DELETE" });

/** Removes the cover image (204). */
export const removeEventImage = (eventId: string) => apiFetch<null>(`organizers/me/events/${seg(eventId)}/image/`, { ...required, method: "DELETE" });

export function addEventAttachments(eventId: string, files: File[]) {
  const form = new FormData();
  for (const file of files) form.append("attachments", checked(imageFileSchema, file));
  return apiFetch<Open>(`organizers/me/events/${seg(eventId)}/attachments/add/`, { ...required, method: "POST", body: form, timeoutMs: UPLOAD_TIMEOUT_MS });
}
export const reorderEventAttachments = (eventId: string, order: { id: string | number; order: number }[]) =>
  apiFetch<Open>(`organizers/me/events/${seg(eventId)}/attachments/reorder/`, { ...required, method: "POST", body: checked(reorderSchema, order) });
export const removeEventAttachment = (eventId: string, attachmentId: string | number) =>
  apiFetch<null>(`organizers/me/events/${seg(eventId)}/attachments/remove/`, { ...required, method: "DELETE", query: { id: attachmentId } });

/* ------------------------------------------------------------------ */
/* Ticket types                                                         */
/* ------------------------------------------------------------------ */

export interface OrganizerTicketType extends Open {
  id: string;
  name: string;
  description?: string;
  price: string | number;
  quantity: number;
  is_active: boolean;
  sales_start?: string;
  sales_end?: string;
  max_per_order?: number;
}

const ticketsPath = (eventId: string) => `organizers/me/events/${seg(eventId)}/tickets/`;

export const listTicketTypes = (eventId: string) => apiFetchAll<OrganizerTicketType>(ticketsPath(eventId), required);
export const createTicketType = (eventId: string, input: TicketInput) =>
  apiFetch<OrganizerTicketType>(ticketsPath(eventId), { ...required, method: "POST", body: checked(ticketCreateSchema, input) });
/** PATCH only: PUT answers 405. */
export const updateTicketType = (eventId: string, ticketId: string, patch: Partial<TicketInput>) =>
  apiFetch<OrganizerTicketType>(`${ticketsPath(eventId)}${seg(ticketId)}/`, { ...required, method: "PATCH", body: checked(ticketUpdateSchema, patch) });
export const deleteTicketType = (eventId: string, ticketId: string) => apiFetch<null>(`${ticketsPath(eventId)}${seg(ticketId)}/`, { ...required, method: "DELETE" });

/* ------------------------------------------------------------------ */
/* Entry, gate staff, guest list, reviews                               */
/* ------------------------------------------------------------------ */

const ticketCheck = (eventId: string, action: "verify" | "check-in", ticketUuid: string) =>
  apiFetch<Open>(`organizers/me/events/${seg(eventId)}/ticket/${action}/`, { ...required, method: "POST", body: { ticket_uuid: ticketUuid } });

export const verifyEventTicket = (eventId: string, ticketUuid: string) => ticketCheck(eventId, "verify", ticketUuid);
export const checkInEventTicket = (eventId: string, ticketUuid: string) => ticketCheck(eventId, "check-in", ticketUuid);

export interface ScannerAccount extends Open {
  id: string;
  name: string;
  access_code: string;
  is_active?: boolean;
  created_at: string;
  last_login?: string | null;
}

const scannersPath = (eventId: string) => `organizers/me/events/${seg(eventId)}/scanners/`;

export const createScanner = (eventId: string, input: { name: string }) =>
  apiFetch<ScannerAccount>(scannersPath(eventId), { ...required, method: "POST", body: checked(scannerSchema, input) });
export const listScanners = (eventId: string) => apiFetchAll<ScannerAccount>(scannersPath(eventId), required);
export const getScannerAccount = (eventId: string, id: string) => apiFetch<ScannerAccount>(`${scannersPath(eventId)}${seg(id)}/`, required);
/** Pause/resume (`is_active`) or rename. */
export const updateScanner = (eventId: string, id: string, patch: { is_active?: boolean; name?: string }) =>
  apiFetch<ScannerAccount>(`${scannersPath(eventId)}${seg(id)}/`, {
    ...required,
    method: "PATCH",
    body: patch.name === undefined ? patch : { ...patch, ...checked(scannerSchema, { name: patch.name }) },
  });
/** Issues a new access code; the old one stops working. */
export const rotateScannerCode = (eventId: string, id: string) =>
  apiFetch<{ id: string; access_code: string }>(`${scannersPath(eventId)}${seg(id)}/rotate-code/`, { ...required, method: "POST" });
export const deleteScanner = (eventId: string, id: string) => apiFetch<null>(`${scannersPath(eventId)}${seg(id)}/`, { ...required, method: "DELETE" });

const invitationsPath = (eventId: string) => `organizers/me/events/${seg(eventId)}/invitations/`;

export const listInvitations = (eventId: string) => apiFetchAll<Open>(invitationsPath(eventId), required);
export function uploadInvitations(eventId: string, file: File) {
  const form = new FormData();
  form.append("file", checked(csvFileSchema, file));
  return apiFetch<Open>(`${invitationsPath(eventId)}upload/`, { ...required, method: "POST", body: form, timeoutMs: UPLOAD_TIMEOUT_MS });
}
export const removeInvitation = (eventId: string, identity: string) =>
  apiFetch<null>(`${invitationsPath(eventId)}remove/`, { ...required, method: "DELETE", query: { identity: checked(invitationIdentitySchema, identity) } });

export interface EventReview extends Open {
  id: string;
  reviewer_name: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
}

/** Paginated; the body also carries `avg_rating` next to `results`. */
export const listEventReviews = (eventId: string) => apiFetchAll<EventReview>(`organizers/me/events/${seg(eventId)}/reviews/`, required);
