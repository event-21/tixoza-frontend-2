"use client";

// React Query hooks for the admin portal's event screens. Everything sits under EVENTS_KEY so a write refreshes every open view.
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cancelAdminEvent, getAdminEvent, listAdminEvents, rejectAdminEvent, requestEventChanges, updateAdminEvent, type AdminEventUpdate, type RefundOnBehalfOf } from "@/lib/api/admin";
import { getEventsMeta } from "@/lib/api/platform";
import { isAdmin } from "@/lib/organizer";
import { useCurrentUser } from "@/lib/session";
import { PENDING_STATUS, toEventDetail, toEventRow } from "./eventsAdapters";

export const EVENTS_KEY = ["portal", "events"] as const;

/** Admin routes only run once the profile has loaded and says admin, so nobody else triggers a 403. */
function useAdminReady() {
  return isAdmin(useCurrentUser().data);
}

const toRows = (rows: unknown[]) => rows.map(toEventRow);

export function useEventRows() {
  const admin = useAdminReady();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "list", "admin"],
    queryFn: () => listAdminEvents(),
    enabled: admin,
    select: toRows,
  });
}

/** `AdminEventList` has no category or city, so admins can only filter on those on the server. */
export function useAdminFilteredEvents(filters: { category?: string; city?: string }) {
  const admin = useAdminReady();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "list", "admin", filters],
    queryFn: () => listAdminEvents(filters),
    enabled: admin && !!(filters.category || filters.city),
    select: toRows,
  });
}

export function usePendingEvents(category = "") {
  const admin = useAdminReady();
  return useQuery<unknown[], Error, ReturnType<typeof toRows>>({
    queryKey: [...EVENTS_KEY, "pending", category],
    queryFn: () => listAdminEvents({ status: PENDING_STATUS, category }),
    enabled: admin,
    select: toRows,
  });
}

export function useAdminEvent(id: string) {
  const admin = useAdminReady();
  return useQuery({ queryKey: [...EVENTS_KEY, "admin", id], queryFn: () => getAdminEvent(id), enabled: admin, select: toEventDetail });
}

/** Same key as the events listing, city picker and profile form, so one `events/meta` call serves them all. */
export const useEventsMeta = () => useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000 });

/** One filtered list per category: the admin rows carry no category to count locally. */
export function useCategoryCounts(categories: string[]) {
  const admin = useAdminReady();
  return useQueries({
    queries: categories.map((category) => ({
      queryKey: [...EVENTS_KEY, "list", "admin", { category }],
      queryFn: () => listAdminEvents({ category }),
      enabled: admin,
      select: (rows: unknown[]) => rows.length,
    })),
  });
}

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

export function useChangeEventStatus() {
  return useEventWrite(({ events, status }: { events: Named[]; status: string }) => settle(events, (id) => updateAdminEvent(id, { status: status as AdminEventUpdate["status"] })));
}

export const useAdminEventPatch = () => useEventWrite(({ id, patch }: { id: string; patch: AdminEventUpdate }) => updateAdminEvent(id, patch));

export const useRejectEvent = () => useEventWrite(({ id, reason }: { id: string; reason: string }) => rejectAdminEvent(id, { reason }));
export const useRequestEventChanges = () =>
  useEventWrite(({ id, ...input }: { id: string; items?: string[]; message?: string; deadline?: string }) => requestEventChanges(id, input));
export const useCancelAdminEvent = () =>
  useEventWrite(({ id, ...input }: { id: string; reason: string; cancel_event: boolean; refund_on_behalf_of?: RefundOnBehalfOf }) => cancelAdminEvent(id, input));
