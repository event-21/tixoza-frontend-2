"use client";

// React Query hooks for the signed-in attendee's data. Every key sits under "attendee" so logout's
// queryClient.clear() and a save/unsave invalidate the right caches.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOrder,
  getRefundPreview,
  listOrders,
  listSaved,
  saveEvent,
  unsaveEvent,
  type OrderTab,
} from "@/lib/api/attendee";
import { useSignedIn } from "@/lib/session";

export const SAVED_KEY = ["attendee", "saved"] as const;
const ordersKey = (tab: OrderTab) => ["attendee", "orders", tab] as const;

export function useSavedEvents() {
  return useQuery({ queryKey: SAVED_KEY, queryFn: listSaved, enabled: useSignedIn() });
}

/** Event UUIDs the user has saved, for hearts on cards (empty while signed out). */
export function useSavedIds() {
  const { data } = useSavedEvents();
  return new Set(data?.map((s) => s.event.id) ?? []);
}

export function useToggleSaved() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, saved }: { eventId: string; saved: boolean }) =>
      saved ? unsaveEvent(eventId) : saveEvent(eventId),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SAVED_KEY });
      // Public lists carry is_saved too.
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useOrders(tab: OrderTab) {
  return useQuery({ queryKey: ordersKey(tab), queryFn: () => listOrders(tab), enabled: useSignedIn() });
}

export function useOrder(code: string) {
  return useQuery({ queryKey: ["attendee", "order", code], queryFn: () => getOrder(code), enabled: useSignedIn() && !!code });
}

/** Only refundable, still-cancellable orders have a preview; others answer 400. */
export function useRefundPreview(code: string, enabled: boolean) {
  return useQuery({
    queryKey: ["attendee", "refund-preview", code],
    queryFn: () => getRefundPreview(code),
    enabled: useSignedIn() && enabled,
    retry: false,
  });
}
