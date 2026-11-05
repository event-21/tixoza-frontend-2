// Platform-admin endpoints (`admins/*`, `ledger/admin/*`). List rows follow the backend's own schema at /api/schema/;
// detail, ledger and analytics bodies aren't described there, so those stay open (docs/BACKEND_REQUIREMENTS.md).
import { adminEventUpdateSchema, adminRefundSchema, adminUserUpdateSchema, checked, failureSchema, platformRuleSchema, rejectionSchema } from "@/lib/validation";
import { apiFetch, apiFetchAll, seg, type PageResult, type QueryValue } from "./client";

const required = { auth: "required" } as const;
export type AdminRow = Record<string, unknown>;
type Filters = Record<string, QueryValue>;

/* Users and organizers */

export interface AdminUser extends AdminRow {
  id: string;
  email: string;
  name?: string;
  role?: "user" | "organizer" | "admin";
  is_active?: boolean;
  created_at: string;
  is_email_verified?: boolean;
}

/** Filters: search, role, is_active, created_after, created_before. */
export const listAdminUsers = (filters: Filters = {}) => apiFetchAll<AdminUser>("admins/users/", { ...required, query: filters });
export const getAdminUser = (id: string) => apiFetch<AdminRow>(`admins/users/${seg(id)}/`, required);

export interface AdminUserUpdate {
  name?: string;
  phone?: string;
  is_active?: boolean;
  organizer_profile?: { organization_name?: string; tax_id?: string; is_verified?: boolean };
  verification_docs?: { id: string | number; reviewed: boolean }[];
}

export const updateAdminUser = (id: string, patch: AdminUserUpdate) =>
  apiFetch<AdminRow>(`admins/users/${seg(id)}/update/`, { ...required, method: "PATCH", body: checked(adminUserUpdateSchema, patch) });

/** Shows or hides an organizer on the public site. */
export const publishOrganizer = (input: { organizer_id: string; publish: boolean }) =>
  apiFetch<AdminRow>("organizers/admin/publish/", { ...required, method: "POST", body: input });

/** KYC files are private: fetched with the admin's token and opened as a blob, never as a public link. */
export const downloadKycDocument = (id: string) => apiFetch<Blob>(`admins/documents/${seg(id)}/download/`, { ...required, as: "blob" });

/* Events */

export interface AdminEventUpdate {
  status?: string;
  is_featured?: boolean;
  featured_weight?: number;
  is_refundable?: boolean;
  requires_approval?: boolean;
  tags?: string[];
  convenience_fee?: { amount: string };
  ticket_types?: { id: string; platform_fee_percentage: { percentage: string; currency: string } }[];
}

export type EventStatus = "draft" | "pending_approval" | "published" | "unpublished" | "cancelled";

export interface AdminEvent extends AdminRow {
  id: string;
  title: string;
  slug: string;
  organizer: string;
  organizer_name: string;
  is_refundable?: boolean;
  status?: EventStatus;
  privacy_type?: "public" | "private";
  is_featured?: boolean;
  featured_weight?: number;
  requires_approval?: boolean;
  start_at: string;
  end_at: string;
  created_at: string;
}

/** Filters: search, status, category, city, organizer_id, is_featured, upcoming, created_after, created_before. */
export const listAdminEvents = (filters: Filters = {}) => apiFetchAll<AdminEvent>("admins/events/", { ...required, query: filters });
export const getAdminEvent = (id: string) => apiFetch<AdminRow>(`admins/events/${seg(id)}/`, required);
export const updateAdminEvent = (id: string, patch: AdminEventUpdate) =>
  apiFetch<AdminRow>(`admins/events/${seg(id)}/update/`, { ...required, method: "PATCH", body: checked(adminEventUpdateSchema, patch) });

/* Orders and tickets */

export type OrderStatus = "pending" | "reserved" | "paid" | "cancelled" | "expired" | "refund_pending" | "refund_failed" | "refunded";

export interface AdminOrder extends AdminRow {
  order_code: string;
  event?: string;
  event_title: string;
  organizer?: string;
  organizer_name: string;
  buyer_email: string;
  buyer_name?: string;
  total_amount: string;
  currency?: string;
  status?: OrderStatus;
  created_at: string;
}

export interface AdminTicket extends AdminRow {
  uuid: string;
  order: string;
  ticket_type: string;
  ticket_type_name: string;
  buyer_email: string;
  status?: "active" | "voided" | "used";
  voided_at?: string | null;
  voided_reason?: string;
  checked_in?: boolean;
  checked_in_at?: string | null;
  scanned_by_name?: string;
}

/** Filters: search, status, event_id, organizer_id, min_amount, max_amount, created_after, created_before. */
export const listAdminOrders = (filters: Filters = {}) => apiFetchAll<AdminOrder>("admins/orders/", { ...required, query: filters });
export const getAdminOrder = (code: string) => apiFetch<AdminRow>(`admins/orders/${seg(code)}/`, required);
/** Filters: search, status, checked_in, event_id, order_code, ticket_type_id, created_after, created_before. */
export const listAdminTickets = (filters: Filters = {}) => apiFetchAll<AdminTicket>("admins/tickets/", { ...required, query: filters });
export const createAdminRefund = (code: string, input: { reason: string; refund_on_behalf_of: "organizer" | "user" }) =>
  apiFetch<AdminRow>(`admins/orders/${seg(code)}/refund/`, { ...required, method: "POST", body: checked(adminRefundSchema, input) });

/* Refund requests */

export interface AdminPendingRefund extends AdminRow {
  refund_request_id: string;
  order_code: string;
  event_title: string;
  event_id: string;
  organizer_name: string;
  organizer_id: string;
  buyer_email: string;
  refund_type: "user_cancellation" | "organizer_specific" | "organizer_bulk" | "admin";
  total_refund_amount: string;
  organizer_liability: string;
  reason?: string;
  initiated_by: string;
  created_at: string;
  requires_approval?: boolean;
}

/** Filters: search, status, refund_type, organizer_id, created_after, created_before. */
export const listPendingRefunds = (filters: Filters = {}) => apiFetchAll<AdminPendingRefund>("admins/refunds/pending/", { ...required, query: filters });
export const getRefundAnalytics = () => apiFetch<AdminRow>("admins/refunds/analytics/", required);
export const approveRefund = (id: string) => apiFetch<AdminRow>(`admins/refunds/${seg(id)}/approve/`, { ...required, method: "POST" });
export const rejectRefund = (id: string, input: { rejection_reason: string }) =>
  apiFetch<AdminRow>(`admins/refunds/${seg(id)}/reject/`, { ...required, method: "POST", body: checked(rejectionSchema, input) });

/* Withdrawals. pending → approved → processing → settled; pending or approved → rejected; processing → failed. */

export type WithdrawalStatus = "pending" | "approved" | "processing" | "settled" | "failed" | "rejected";

export interface AdminWithdrawal extends AdminRow {
  id: string;
  organizer_id: string;
  organizer_name: string;
  organizer_email: string;
  amount: string;
  status: WithdrawalStatus;
  razorpay_payout_id: string;
  failure_reason: string;
  requested_at: string;
  processed_at: string | null;
  settled_at: string | null;
}

/** Filters: search, status, organizer_id, min_amount, max_amount, requested_after, requested_before, ordering. */
export const listAdminWithdrawals = (filters: Filters = {}) => apiFetchAll<AdminWithdrawal>("admins/withdrawals/", { ...required, query: filters });
const withdrawalAction = (id: string, action: string, body?: unknown) => apiFetch<AdminRow>(`admins/withdrawals/${seg(id)}/${action}/`, { ...required, method: "POST", body });

export const approveWithdrawal = (id: string) => withdrawalAction(id, "approve");
export const rejectWithdrawal = (id: string, input: { rejection_reason: string }) => withdrawalAction(id, "reject", checked(rejectionSchema, input));
/** `razorpay_payout_id` is optional, for tracking the manual transfer. */
export const processWithdrawal = (id: string, razorpayPayoutId?: string) => withdrawalAction(id, "processing", razorpayPayoutId ? { razorpay_payout_id: razorpayPayoutId } : undefined);
export const failWithdrawal = (id: string, input: { failure_reason: string }) => withdrawalAction(id, "fail", checked(failureSchema, input));
export const settleWithdrawal = (id: string) => withdrawalAction(id, "settle");

/* Platform fee rules */

export interface AdminPlatformRule extends AdminRow {
  id: string;
  amount_range?: string;
  min_amount?: number;
  max_amount?: number | null;
  percentage?: string;
}

export const listPlatformRules = () => apiFetchAll<AdminPlatformRule>("admins/settings/platform-rules/", required);
export const createPlatformRule = (input: { amount_range: [number, number | null]; percentage: number }) =>
  apiFetch<AdminPlatformRule>("admins/settings/platform-rules/", { ...required, method: "POST", body: checked(platformRuleSchema, input) });
export const updatePlatformRule = (id: string, patch: { amount_range?: [number, number | null]; percentage?: number }) =>
  apiFetch<AdminPlatformRule>(`admins/settings/platform-rules/${seg(id)}/`, { ...required, method: "PATCH", body: checked(platformRuleSchema.partial(), patch) });
export const deletePlatformRule = (id: string) => apiFetch<null>(`admins/settings/platform-rules/${seg(id)}/`, { ...required, method: "DELETE" });

/* Ledger */

export interface AdminLedgerParams {
  organizer_id?: string;
  event_id?: string;
  tx_type?: string;
  account_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export const listLedgerEntries = (params: AdminLedgerParams = {}) =>
  apiFetch<PageResult<AdminRow>>("ledger/admin/entries/", { ...required, query: params as Record<string, QueryValue> });
export const listLedgerBalances = (accountType?: string) => apiFetchAll<AdminRow>("ledger/admin/balances/", { ...required, query: { account_type: accountType } });
export const getSettlementReport = () => apiFetch<AdminRow>("ledger/admin/settlement/", required);
