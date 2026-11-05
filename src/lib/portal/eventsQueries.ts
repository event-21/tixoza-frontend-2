"use client";

// React Query hooks for the portal's event screens. Everything sits under EVENTS_KEY so a write refreshes every open view.
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAdminEvent, listAdminEvents, updateAdminEvent, type AdminEventUpdate } from "@/lib/api/admin";
import {
  cancelOrganizerEvent,
  deleteEvent,
  getEventCheckinStats,
  getEventSalesTrend,
  getMyEvent,
  getMyOrganizer,
  listEventReviews,
  listInvitations,
  listMyEvents,
  listScanners,
  listTicketTypes,
  updateEvent,
} from "@/lib/api/organizers";
import { getEventsMeta } from "@/lib/api/platform";
import { useCurrentUser, usePortalRole } from "@/lib/session";
import { PENDING_STATUS, reviewNeeds, savedEventChecklist, toEventDetail, toEventRow, toTicketRow } from "./eventsAdapters";

export const EVENTS_KEY = ["portal", "events"] as const;

/** usePortalRole says "organizer" until the profile loads, so nothing role-specific runs before that. */
function useRole() {
  const me = useCurrentUser();
  return { role: usePortalRole(), ready: !!me.data };
}

const toRows = (rows: unknown[]) => rows.map(toEventRow);

export function useEventRows() {
  const { role, ready } = useRole();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "list", role],
    queryFn: () => (role === "admin" ? listAdminEvents() : listMyEvents()),
    enabled: ready,
    select: toRows,
  });
}

/** `AdminEventList` has no category or city, so admins can only filter on those on the server. */
export function useAdminFilteredEvents(filters: { category?: string; city?: string }) {
  const { role, ready } = useRole();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "list", "admin", filters],
    queryFn: () => listAdminEvents(filters),
    enabled: ready && role === "admin" && !!(filters.category || filters.city),
    select: toRows,
  });
}

export function usePendingEvents(category = "") {
  const { role, ready } = useRole();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "pending", category],
    queryFn: () => listAdminEvents({ status: PENDING_STATUS, category }),
    enabled: ready && role === "admin",
    select: toRows,
  });
}

export function useAdminEvent(id: string) {
  const { role, ready } = useRole();
  return useQuery({ queryKey: [...EVENTS_KEY, "admin", id], queryFn: () => getAdminEvent(id), enabled: ready && role === "admin", select: toEventDetail });
}

export function useMyEvent(id: string) {
  const { role, ready } = useRole();
  return useQuery({ queryKey: [...EVENTS_KEY, "mine", id], queryFn: () => getMyEvent(id), enabled: ready && role === "organizer", select: toEventDetail });
}

export function useMyOrganizer() {
  const { role, ready } = useRole();
  return useQuery({ queryKey: ["portal", "organizer", "me"], queryFn: getMyOrganizer, enabled: ready && role === "organizer" });
}

export const useEventsMeta = () => useQuery({ queryKey: ["portal", "events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000 });

/** One filtered list per category: the admin rows carry no category to count locally. */
export function useCategoryCounts(categories: string[]) {
  const { role, ready } = useRole();
  return useQueries({
    queries: categories.map((category) => ({
      queryKey: [...EVENTS_KEY, "list", "admin", { category }],
      queryFn: () => listAdminEvents({ category }),
      enabled: ready && role === "admin",
      select: (rows: unknown[]) => rows.length,
    })),
  });
}

export const useTicketTypes = (eventId: string, enabled = true) =>
  useQuery({ queryKey: [...EVENTS_KEY, "tickets", eventId], queryFn: () => listTicketTypes(eventId), select: (rows) => rows.map(toTicketRow), enabled });
export const useScanners = (eventId: string) => useQuery({ queryKey: [...EVENTS_KEY, "scanners", eventId], queryFn: () => listScanners(eventId) });
export const useInvitations = (eventId: string) => useQuery({ queryKey: [...EVENTS_KEY, "invitations", eventId], queryFn: () => listInvitations(eventId) });
export const useCheckinStats = (eventId: string) => useQuery({ queryKey: [...EVENTS_KEY, "checkin", eventId], queryFn: () => getEventCheckinStats(eventId) });
export const useSalesTrend = (eventId: string) => useQuery({ queryKey: [...EVENTS_KEY, "trend", eventId], queryFn: () => getEventSalesTrend(eventId) });
export const useEventReviews = (eventId: string) => useQuery({ queryKey: [...EVENTS_KEY, "reviews", eventId], queryFn: () => listEventReviews(eventId) });

/* Writes */

/** A write that refreshes the portal's event data on success. Callers handle errors, usually with `toastError`. */
export function useEventWrite<V, R>(fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY }) });
}

export const toastError = (err: unknown, fallback = "That didn't work. Please try again.") => {
  toast.error(err instanceof Error ? err.message : fallback);
};

export interface Named {
  id: string;
  name: string;
}

export interface BulkResult {
  done: Named[];
  failed: { item: Named; message: string }[];
}

async function settle(items: Named[], run: (id: string) => Promise<unknown>): Promise<BulkResult> {
  const results = await Promise.allSettled(items.map((item) => run(item.id)));
  const out: BulkResult = { done: [], failed: [] };
  results.forEach((result, i) => {
    const item = items[i]!;
    if (result.status === "fulfilled") out.done.push(item);
    else out.failed.push({ item, message: result.reason instanceof Error ? result.reason.message : "Request failed" });
  });
  return out;
}

/** Says how many went through and names what didn't; a partial failure is never a success toast. */
export function reportBulk({ done, failed }: BulkResult, verb: string) {
  const total = done.length + failed.length;
  const noun = total === 1 ? "event" : "events";
  if (!failed.length) return void toast.success(`${done.length} ${noun} ${verb}`);
  const first = failed[0]!;
  const more = failed.length > 1 ? ` and ${failed.length - 1} more` : "";
  toast.error(`${done.length} of ${total} ${noun} ${verb}`, { description: `${first.item.name}: ${first.message}${more}` });
}

/** List rows don't carry what the checklist needs, so the list's submit actions load it first. */
async function submitForReview(id: string) {
  const [event, tiers] = await Promise.all([getMyEvent(id), listTicketTypes(id)]);
  const needs = reviewNeeds(savedEventChecklist(toEventDetail(event), tiers.length > 0));
  if (needs.length) throw new Error(`Add ${needs.join(", ")} first`);
  return updateEvent(id, { status: PENDING_STATUS });
}

export function useChangeEventStatus() {
  const role = usePortalRole();
  return useEventWrite(({ events, status }: { events: Named[]; status: string }) =>
    settle(events, (id) => {
      if (role === "admin") return updateAdminEvent(id, { status: status as AdminEventUpdate["status"] });
      return status === PENDING_STATUS ? submitForReview(id) : updateEvent(id, { status: "draft" });
    }),
  );
}

export const useDeleteEvents = () => useEventWrite((events: Named[]) => settle(events, deleteEvent));
export const useCancelEvent = () => useEventWrite(({ id, reason }: { id: string; reason: string }) => cancelOrganizerEvent(id, { reason, cancel_event: true }));
export const useAdminEventPatch = () => useEventWrite(({ id, patch }: { id: string; patch: AdminEventUpdate }) => updateAdminEvent(id, patch));
