// Endpoints for the signed-in organizer: profile, KYC, events, tickets, orders, gate staff, payouts.
// Types follow the backend's own schema at /api/schema/ where it describes a body; analytics and ledger bodies aren't
// described there, so those stay open (docs/BACKEND_REQUIREMENTS.md).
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
}

export interface OrganizerDoc extends Open {
  id: string;
  doc_type?: string;
  file: string;
  uploaded_at: string;
  reviewed: boolean;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
}

export const onboardOrganizer = (input: { organization_name: string }) =>
  apiFetch<OrganizerProfile>("organizers/onboard/", { ...required, method: "POST", body: checked(onboardSchema, input) });

export const getMyOrganizer = () => apiFetch<OrganizerProfile>("organizers/me/", required);

export const updateMyOrganizer = (patch: Partial<Omit<OrganizerProfile, "id">>) =>
  apiFetch<OrganizerProfile>("organizers/me/", { ...required, method: "PATCH", body: checked(orgUpdateSchema, patch) });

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
export const getEventSalesTrend = (eventId: string) => apiFetch<Open | Open[]>(`organizers/me/events/${seg(eventId)}/sales-trend/`, required);
export const getEventCheckinStats = (eventId: string) => apiFetch<Open>(`organizers/me/events/${seg(eventId)}/checkin-stats/`, required);

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

export interface OrganizerOrderParams {
  status?: string;
  event?: string;
  created_at__date?: string;
  search?: string;
  page?: number;
}

/** The list has no buyer email and no event id; only the detail does. */
export interface OrganizerOrder extends Open {
  order_code: string;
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
  buyer_email: string;
  payment_id?: string;
  event?: Open;
  payment_breakdown?: PaymentBreakdown;
  tickets?: { id: string; ticket_type: string; ticket_name: string; uuid: string; checked_in: boolean; checked_in_at: string | null }[];
}

export const listOrganizerOrders = (params: OrganizerOrderParams = {}) =>
  apiFetch<PageResult<OrganizerOrder>>("organizers/me/orders/", { ...required, query: params as Record<string, QueryValue> });
export const listAllOrganizerOrders = (params: Omit<OrganizerOrderParams, "page"> = {}) =>
  apiFetchAll<OrganizerOrder>("organizers/me/orders/", { ...required, query: params as Record<string, QueryValue> });
export const getOrganizerOrder = (code: string) => apiFetch<OrganizerOrderDetail>(`organizers/me/orders/${seg(code)}/`, required);
export const resendOrderTickets = (code: string) => apiFetch<Open>(`organizers/me/orders/${seg(code)}/resend-email/`, { ...required, method: "POST" });
export const refundOrganizerOrder = (code: string, input: { reason: string }) =>
  apiFetch<Open>(`organizers/me/orders/${seg(code)}/refund/`, { ...required, method: "POST", body: checked(refundSchema, input) });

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
  failure_reason?: string;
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
}

export type LedgerEntry = Open;

export const getPassbook = (params: LedgerParams = {}) =>
  apiFetch<PageResult<LedgerEntry>>("ledger/organizer/passbook/", { ...required, query: params as Record<string, QueryValue> });
export const getOrganizerBalance = () => apiFetch<Open>("ledger/organizer/balance/", required);

/* ------------------------------------------------------------------ */
/* Events                                                               */
/* ------------------------------------------------------------------ */

export interface OrganizerEvent extends Open {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "pending_approval" | "published" | "unpublished" | "cancelled";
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

export const listEventReviews = (eventId: string) => apiFetchAll<Open>(`organizers/me/events/${seg(eventId)}/reviews/`, required);
