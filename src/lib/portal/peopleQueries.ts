"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  downloadKycDocument,
  getAdminUser,
  getAdminUserStats,
  listAdminUserOrders,
  listAdminUsers,
  publishOrganizer,
  rejectOrganizerKyc,
  requestOrganizerDocuments,
  updateAdminUser,
  type AdminUserUpdate,
} from "@/lib/api/admin";
import { requestPasswordReset } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { onboardOrganizer } from "@/lib/api/organizers";
import { ME_QUERY_KEY } from "@/lib/session";
import { toPeople, toPerson } from "./peopleAdapters";

const USERS_KEY = ["admin", "users"] as const;
const MY_ORG_KEY = ["organizer", "profile"] as const;

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
const retryUnless404 = (count: number, error: unknown) => !isNotFound(error) && count < 1;

/** Pass a stable `filters` object; it's part of the query key. */
export const useAdminUsers = (filters: Record<string, string> = {}) => useQuery({ queryKey: [...USERS_KEY, "list", filters], queryFn: () => listAdminUsers(filters), select: toPeople });

export const useAdminUser = (id: string) => useQuery({ queryKey: [...USERS_KEY, id], queryFn: () => getAdminUser(id), select: toPerson, retry: retryUnless404 });

export const useAdminUserStats = () => useQuery({ queryKey: [...USERS_KEY, "stats"], queryFn: getAdminUserStats });

/** The user's list row, which carries `bookings_count` and `gmv` that the detail route doesn't. Found by searching their email. */
export function useAdminUserListRow(id: string, email: string) {
  return useQuery({
    queryKey: [...USERS_KEY, "row", id],
    queryFn: () => listAdminUsers({ search: email }),
    enabled: !!id && !!email && email !== "—",
    select: (rows) => toPeople(rows).find((p) => p.id === id) ?? null,
  });
}

export const useAdminUserOrders = (id: string) => useQuery({ queryKey: [...USERS_KEY, id, "orders"], queryFn: () => listAdminUserOrders(id), enabled: !!id });

export function useRejectKyc() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ organizerId, reason }: { organizerId: string; reason: string }) => rejectOrganizerKyc(organizerId, { reason }),
    onSuccess: () => client.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export function useRequestDocuments() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ organizerId, ...input }: { organizerId: string; documents: string[]; message?: string }) => requestOrganizerDocuments(organizerId, input),
    onSuccess: () => client.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export function useUpdateAdminUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: AdminUserUpdate }) => updateAdminUser(id, patch),
    onSuccess: () => client.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export function usePublishOrganizer() {
  const client = useQueryClient();
  return useMutation({ mutationFn: publishOrganizer, onSuccess: () => client.invalidateQueries({ queryKey: USERS_KEY }) });
}

export const useSendPasswordReset = () => useMutation({ mutationFn: requestPasswordReset });

export function useOnboardOrganizer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: onboardOrganizer,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: MY_ORG_KEY });
      client.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

// A blob: URL runs with this site's origin, so an uploaded HTML or SVG opened in a tab could read the session.
// Only types a browser displays without running scripts open inline; anything else is saved to disk.
const INLINE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
/** Long enough for the new tab to load the file. */
const TAB_URL_LIFETIME_MS = 60_000;

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[^\w.-]+/g, "-");
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadKycFile(id: string, name: string) {
  saveBlob(await downloadKycDocument(id), name);
}

/** The tab has to open inside the click, before the fetch, or popup blockers stop it. */
export async function openKycFile(id: string, name: string) {
  const tab = window.open("", "_blank");
  try {
    const blob = await downloadKycDocument(id);
    if (!tab || !INLINE_TYPES.has(blob.type.split(";")[0]!.trim().toLowerCase())) {
      tab?.close();
      saveBlob(blob, name);
      return;
    }
    const url = URL.createObjectURL(blob);
    tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), TAB_URL_LIFETIME_MS);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
