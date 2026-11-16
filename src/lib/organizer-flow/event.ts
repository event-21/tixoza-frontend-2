"use client";

// Data for the organizer's Event Detail page (/organizer/events/:id): the event, its tickets, scanners, uploads, orders
// and reviews. Reads reuse the portal adapters, which already tolerate the API's undocumented keys. Every write
// refreshes through ORG_KEYS so the dashboard and this page stay in step.
import { useMemo } from "react";
import { useMutation, useQueries, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import {
  addEventAttachments,
  cancelOrganizerEvent,
  createScanner,
  createTicketType,
  deleteEvent,
  deleteScanner,
  deleteTicketType,
  getEventSalesTrend,
  getMyEvent,
  getOrganizerOrder,
  getScannerAccount,
  listAllOrganizerOrders,
  listEventReviews,
  listScanners,
  listTicketTypes,
  refundOrganizerOrder,
  removeEventAttachment,
  updateEvent,
  updateTicketType,
  type OrganizerOrder,
  type ScannerAccount,
} from "@/lib/api/organizers";
import type { TicketInput } from "@/lib/validation";
import { savedEventChecklist, toEventDetail, toReviewRow, toSalesTrend, toTicketRow, type EventDetailData, type TicketRow } from "@/lib/portal/eventsAdapters";
import { ORG_KEYS } from "./keys";

export type { EventDetailData, TicketRow };

/* ------------------------------------------------------------------ */
/* Reads                                                                */
/* ------------------------------------------------------------------ */

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;

export function useOrgEvent(id: string) {
  return useQuery({
    queryKey: ORG_KEYS.event(id),
    queryFn: () => getMyEvent(id),
    select: toEventDetail,
    enabled: !!id,
    // A 404 won't heal on its own; anything else gets the usual retries.
    retry: (count, error) => !isNotFound(error) && count < 2,
  });
}

export function useEventTickets(id: string) {
  return useQuery({ queryKey: ORG_KEYS.eventTickets(id), queryFn: () => listTicketTypes(id), select: (rows) => rows.map(toTicketRow), enabled: !!id });
}

export function useEventScanners(id: string) {
  return useQuery({ queryKey: ORG_KEYS.eventScanners(id), queryFn: () => listScanners(id), enabled: !!id });
}

/** The list may leave the access code out; the single-scanner route has it. */
export function useScannerCode(eventId: string, scanner: ScannerAccount | null) {
  return useQuery({
    queryKey: [...ORG_KEYS.eventScanners(eventId), scanner?.id ?? ""],
    queryFn: () => getScannerAccount(eventId, scanner!.id),
    enabled: !!scanner && !scanner.access_code,
    select: (s) => s.access_code,
    gcTime: 0,
  });
}

export function useEventReviews(id: string) {
  return useQuery({ queryKey: ORG_KEYS.eventReviews(id), queryFn: () => listEventReviews(id), select: (rows) => rows.map(toReviewRow), enabled: !!id });
}

export function useEventSalesTrend(id: string) {
  return useQuery({ queryKey: ORG_KEYS.eventSales(id), queryFn: () => getEventSalesTrend(id), select: toSalesTrend, enabled: !!id });
}

/** Every organizer order, shared with the dashboard's Orders tab. */
const ALL_ORDERS_KEY = [...ORG_KEYS.orders, "all"] as const;

/**
 * Orders of one event. List rows carry only `event_title` (no event id), so this matches on the title; two events with
 * the same title would share orders here. Gap: gaps-orgflow-event.md.
 */
export function useEventOrders(eventTitle: string | undefined) {
  const query = useQuery({ queryKey: ALL_ORDERS_KEY, queryFn: () => listAllOrganizerOrders(), enabled: !!eventTitle });
  const rows = useMemo(() => {
    const key = eventTitle?.trim().toLowerCase();
    return key ? (query.data ?? []).filter((o) => o.event_title?.trim().toLowerCase() === key) : [];
  }, [query.data, eventTitle]);
  return { ...query, rows };
}

export const isPaid = (o: Pick<OrganizerOrder, "status">) => o.status?.toLowerCase() === "paid";
export const toAmount = (value: unknown) => {
  const n = typeof value === "number" ? value : Number(value ?? NaN);
  return Number.isFinite(n) ? n : null;
};

/** Above this many paid orders the per-order breakdown isn't fetched, and net revenue reads "—". */
const MAX_BREAKDOWNS = 25;

/**
 * Net revenue isn't on the event. It's the sum of `payment_breakdown.net_to_organizer` over paid orders, read from each
 * order's detail. `null` while loading, when there are too many orders, or when any breakdown is missing.
 */
export function useNetRevenue(paidOrders: OrganizerOrder[]) {
  const codes = paidOrders.length <= MAX_BREAKDOWNS ? paidOrders.map((o) => o.order_code) : [];
  const details = useQueries({
    queries: codes.map((code) => ({ queryKey: ORG_KEYS.order(code), queryFn: () => getOrganizerOrder(code), staleTime: 60_000 })),
  });
  if (paidOrders.length > MAX_BREAKDOWNS) return { loading: false, rows: null };
  if (details.some((d) => d.isPending)) return { loading: true, rows: null };
  const rows = details.map((d) => {
    const b = d.data?.payment_breakdown;
    return { createdAt: d.data?.created_at ?? "", net: toAmount(b?.net_to_organizer), gross: toAmount(b?.gross_amount) };
  });
  return { loading: false, rows: rows.every((r) => r.net !== null) ? (rows as { createdAt: string; net: number; gross: number | null }[]) : null };
}

/* ------------------------------------------------------------------ */
/* Writes                                                               */
/* ------------------------------------------------------------------ */

function useWrite<V, R>(fn: (vars: V) => Promise<R>, keys: (QueryKey | false)[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(keys.filter((k): k is QueryKey => !!k).map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}

export const useSaveTicket = (eventId: string, ticketId?: string) =>
  useWrite((input: TicketInput | Partial<TicketInput>) => (ticketId ? updateTicketType(eventId, ticketId, input) : createTicketType(eventId, input as TicketInput)), [
    ORG_KEYS.eventTickets(eventId),
    ORG_KEYS.event(eventId),
  ]);

export const useDeleteTicket = (eventId: string) => useWrite((ticketId: string) => deleteTicketType(eventId, ticketId), [ORG_KEYS.eventTickets(eventId), ORG_KEYS.event(eventId)]);

export const useCreateScanner = (eventId: string) => useWrite((name: string) => createScanner(eventId, { name }), [ORG_KEYS.eventScanners(eventId)]);
export const useDeleteScanner = (eventId: string) => useWrite((id: string) => deleteScanner(eventId, id), [ORG_KEYS.eventScanners(eventId)]);

export const useReplaceThumbnail = (eventId: string) => useWrite((file: File) => updateEvent(eventId, {}, file), [ORG_KEYS.event(eventId), ORG_KEYS.events]);
export const useAddPhotos = (eventId: string) => useWrite((files: File[]) => addEventAttachments(eventId, files), [ORG_KEYS.event(eventId)]);
export const useRemovePhoto = (eventId: string) => useWrite((id: string) => removeEventAttachment(eventId, id), [ORG_KEYS.event(eventId)]);

/** Organizers can only ask for review; publishing is an admin action. */
export const useSubmitForReview = (eventId: string) => useWrite(() => updateEvent(eventId, { status: "pending_approval" }), [ORG_KEYS.event(eventId), ORG_KEYS.events]);

export const useRefundOrder = () => useWrite(({ code, reason }: { code: string; reason: string }) => refundOrganizerOrder(code, { reason }), [ORG_KEYS.orders, ORG_KEYS.kpis, ORG_KEYS.balance]);

/** `cancel_event: false` refunds every paid order (Bulk Refund); `true` also cancels the event. */
export const useCancelEvent = (eventId: string) =>
  useWrite((input: { reason: string; cancel_event: boolean }) => cancelOrganizerEvent(eventId, input), [
    ORG_KEYS.event(eventId),
    ORG_KEYS.events,
    ORG_KEYS.orders,
    ORG_KEYS.kpis,
    ORG_KEYS.balance,
  ]);

export function useDeleteEvent(eventId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => deleteEvent(eventId),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ORG_KEYS.event(eventId) });
      return Promise.all([qc.invalidateQueries({ queryKey: ORG_KEYS.events }), qc.invalidateQueries({ queryKey: ORG_KEYS.kpis })]);
    },
  });
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** What still blocks Submit for Review (poster, tier, basics), as short phrases. */
export const reviewBlockers = (event: EventDetailData, hasTier: boolean) => savedEventChecklist(event, hasTier).filter((i) => !i.done).map((i) => i.need);

/** "Dec 20, 2026 · Vadodara" for the event mini-card in dialogs. */
export const eventMeta = (event: EventDetailData, date: string) => [date, event.city || event.venue].filter((v) => v && v !== "—").join(" · ");

/** IST calendar day ("2026-11-06") of an ISO time. */
export function istDay(iso: string) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/** The last `days` IST calendar days, oldest first. */
export function lastDays(days: number, now = new Date()) {
  return Array.from({ length: days }, (_, i) => istDay(new Date(now.getTime() - (days - 1 - i) * 86_400_000).toISOString()));
}
