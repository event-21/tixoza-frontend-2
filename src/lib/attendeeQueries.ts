"use client";

// React Query hooks for the signed-in attendee's data. Every key sits under "attendee" so logout's
// queryClient.clear() and a save/unsave invalidate the right caches.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelOrder,
  getOrder,
  getRefundPreview,
  getRefundStatus,
  getTicket,
  listOrders,
  listSaved,
  listSessions,
  revokeOtherSessions,
  revokeSession,
  saveEvent,
  unsaveEvent,
  type OrderTab,
} from "@/lib/api/attendee";
import { createReview, listMyReviews, updateReview, type Review } from "@/lib/api/reviews";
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

/** A single ticket by its uuid (gate pass deep links). */
export function useTicket(uuid: string) {
  return useQuery({ queryKey: ["attendee", "ticket", uuid], queryFn: () => getTicket(uuid), enabled: useSignedIn() && !!uuid });
}

/* Signed-in devices. Kept under "attendee" so logout's queryClient.clear() drops them too. */
const SESSIONS_KEY = ["attendee", "sessions"] as const;

export function useSessions() {
  return useQuery({ queryKey: SESSIONS_KEY, queryFn: listSessions, enabled: useSignedIn() });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => revokeSession(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeOtherSessions,
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });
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

const REFUND_IN_PROGRESS = ["pending", "approved", "processing"];

/** 404 means the order has no refund. The endpoint syncs with the gateway, so it's re-read until the refund settles. */
export function useRefundStatus(code: string, enabled: boolean) {
  return useQuery({
    queryKey: ["attendee", "refund-status", code],
    queryFn: () => getRefundStatus(code),
    enabled: useSignedIn() && enabled,
    retry: false,
    refetchInterval: (query) => (REFUND_IN_PROGRESS.includes(query.state.data?.status ?? "") ? 15_000 : false),
  });
}

/** Order, tickets, lists and refund state all change, so everything under "attendee" is refreshed. */
export function useCancelOrder(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => cancelOrder(code, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["attendee"] }),
  });
}

const MY_REVIEWS_KEY = ["attendee", "reviews"] as const;

export function useMyReviews(enabled: boolean) {
  return useQuery({ queryKey: MY_REVIEWS_KEY, queryFn: listMyReviews, enabled: useSignedIn() && enabled });
}

export function useSaveReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, order, ...fields }: { id?: Review["id"]; order: string; rating: number; title: string; body: string }) =>
      id === undefined ? createReview({ order, ...fields }) : updateReview(id, fields),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_REVIEWS_KEY });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
  });
}
