"use client";

// Signed-in state shared by the navbar, mobile tab bar and account pages, backed by the JWT store.
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/api/auth";
import { getTokens, subscribeTokens } from "@/lib/auth/tokens";
import { isAdmin } from "@/lib/organizer";

/** "loading" during SSR and hydration, so signed-in pages don't flash the sign-in screen. */
export type AuthStatus = "loading" | "signed-in" | "signed-out";

const snapshot = (): AuthStatus => (getTokens() ? "signed-in" : "signed-out");

export function useAuthStatus(): AuthStatus {
  return useSyncExternalStore(subscribeTokens, snapshot, () => "loading");
}

export function useSignedIn() {
  return useAuthStatus() === "signed-in";
}

export const ME_QUERY_KEY = ["me"] as const;

/** The signed-in user's profile; undefined while signed out or loading. */
export function useCurrentUser() {
  const signedIn = useSignedIn();
  // No retry: an auth failure has already been through the token refresh in apiFetch.
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe, enabled: signedIn, staleTime: 5 * 60_000, retry: false });
}

/** Which API family the portal should use. Admin pages also check this; the backend still enforces it on every call. */
export function usePortalRole(): "admin" | "organizer" {
  return isAdmin(useCurrentUser().data) ? "admin" : "organizer";
}
