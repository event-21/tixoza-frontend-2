"use client";

// Profile & Settings (/organizer/profile): the account, the organizer profile with KYC documents and payout account,
// and the password. Query keys come from ORG_KEYS so the dashboard's KYC banner refreshes after a change here.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { changePassword, updateMe, type ProfileUpdate } from "@/lib/api/attendee";
import { requestPasswordReset, type Profile } from "@/lib/api/auth";
import { ApiError, apiFieldErrors } from "@/lib/api/client";
import { deleteOrganizerDoc, getMyOrganizer, listOrganizerDocs, onboardOrganizer, updateMyOrganizer, uploadOrganizerDoc, type OrganizerDoc, type OrganizerProfile } from "@/lib/api/organizers";
import { ME_QUERY_KEY } from "@/lib/session";
import { kycFileSchema } from "@/lib/validation";
import { ORG_KEYS } from "./keys";

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
const retryUnless404 = (count: number, error: unknown) => !isNotFound(error) && count < 1;

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */

/** A 404 means the account hasn't been onboarded yet; the Organizer Profile tab then shows the onboarding form. */
export const useMyOrganizerProfile = () => useQuery({ queryKey: ORG_KEYS.profile, queryFn: getMyOrganizer, retry: retryUnless404 });

export const useMyOrganizerDocs = (enabled: boolean) => useQuery({ queryKey: ORG_KEYS.docs, queryFn: listOrganizerDocs, enabled });

/* ------------------------------------------------------------------ */
/* Mutations                                                            */
/* ------------------------------------------------------------------ */

export function useUpdateMe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: ProfileUpdate) => updateMe(patch),
    onSuccess: (me) => {
      // The PATCH answers with the saved profile: use it, and only fetch again when it didn't come back whole.
      if (me && typeof me === "object" && "id" in me) client.setQueryData<Profile>(ME_QUERY_KEY, me);
      else return client.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

export function useUpdateOrganizer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Parameters<typeof updateMyOrganizer>[0]) => updateMyOrganizer(patch),
    onSuccess: (org) => {
      // Same here: the response is the saved organizer profile, so no second GET unless it's missing.
      if (org && typeof org === "object" && "id" in org) client.setQueryData<OrganizerProfile>(ORG_KEYS.profile, org);
      else return client.invalidateQueries({ queryKey: ORG_KEYS.profile });
    },
  });
}

export function useOnboardOrganizer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: onboardOrganizer,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ORG_KEYS.all }), client.invalidateQueries({ queryKey: ME_QUERY_KEY })]),
  });
}

/** Documents also appear inside the profile (`verification_docs`), which the dashboard's KYC banner reads. */
const refreshDocs = (client: ReturnType<typeof useQueryClient>) =>
  Promise.all([client.invalidateQueries({ queryKey: ORG_KEYS.docs }), client.invalidateQueries({ queryKey: ORG_KEYS.profile })]);

export function useUploadOrganizerDoc() {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ file, docType }: { file: File; docType: string }) => uploadOrganizerDoc(file, docType), onSuccess: () => refreshDocs(client) });
}

export function useDeleteOrganizerDoc() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: string) => deleteOrganizerDoc(id), onSuccess: () => refreshDocs(client) });
}

/** The new token pair is stored by `changePassword`; every other session is signed out by the backend. */
export const useChangePassword = () => useMutation({ mutationFn: ({ current, next }: { current: string; next: string }) => changePassword(current, next) });

export const useRequestPasswordReset = () => useMutation({ mutationFn: (email: string) => requestPasswordReset(email) });

/* ------------------------------------------------------------------ */
/* Forms                                                                */
/* ------------------------------------------------------------------ */

/** The design's own rule ("at least 8 characters with a number and a symbol"); the API also wants a letter. */
export const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Add at least one letter")
  .regex(/\d/, "Add at least one number")
  .regex(/[^A-Za-z0-9\s]/, "Add at least one symbol");

export const passwordFormSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: newPasswordSchema,
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords don't match" })
  .refine((v) => !v.current || v.current !== v.next, { path: ["next"], message: "Choose a different password" });

const MB = 1024 * 1024;
/** The design caps documents at 5 MB; the shared `kycFileSchema` (10 MB, the API's own check) still runs on upload. */
export const KYC_MAX_MB = 5;
export const KYC_ACCEPT = "image/jpeg,image/png,application/pdf";
export const kycUploadSchema = kycFileSchema
  .refine((f) => f.size <= KYC_MAX_MB * MB, `The document must be under ${KYC_MAX_MB} MB`)
  .refine((f) => KYC_ACCEPT.split(",").includes(f.type), "Use a JPG, JPEG, PNG or PDF file");

/**
 * `doc_type` has no documented list of values (docs/BACKEND_REQUIREMENTS.md); the readable label is sent so the admin
 * review screen can show it as is.
 */
export const DOC_TYPES = ["PAN Card", "Aadhaar Card", "GST Certificate", "Address Proof", "Bank Proof", "Other"] as const;

/** Per-field messages from a 400, including the nested `payout_account` object. */
export function fieldErrorsOf(error: unknown): Record<string, string> {
  const out = apiFieldErrors(error);
  if (error instanceof ApiError && error.body && typeof error.body === "object") {
    const nested = (error.body as Record<string, unknown>).payout_account;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      for (const [key, value] of Object.entries(nested as Record<string, unknown>)) {
        if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
      }
    }
  }
  return out;
}

export const errorText = (error: unknown) => (error instanceof Error && error.message ? error.message : "That didn't work. Please try again.");

/* ------------------------------------------------------------------ */
/* Display                                                              */
/* ------------------------------------------------------------------ */

/** "Akshil" from "Akshil Shah"; the email's local part when the name is empty. */
export const firstNameOf = (me: Pick<Profile, "name" | "email"> | undefined) => (me?.name?.trim().split(/\s+/)[0] || me?.email?.split("@")[0] || "").trim();

/** "MW" from "MusicWorld Events" (its first two capitals), "AE" from "acme events". */
export function orgInitials(name: string) {
  const capitals = name.match(/\p{Lu}/gu) ?? [];
  if (capitals.length >= 2) return capitals.slice(0, 2).join("");
  const words = name.split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => [...w][0]!.toUpperCase()).join("") || "?";
}

/** File name from the document's URL ("PAN_Card_MusicWorld.pdf"); falls back to the document type. */
export function docFileName(doc: OrganizerDoc) {
  if (doc.file_name) return doc.file_name;
  try {
    const last = new URL(doc.file, "https://x.invalid").pathname.split("/").filter(Boolean).at(-1);
    if (last) return decodeURIComponent(last);
  } catch {
    // Not a URL: use the type below.
  }
  return doc.doc_type || "Document";
}

/** Year the organizer profile was created, when the API sends `created_at`. */
export function organizerSince(org: OrganizerProfile) {
  const raw = typeof org.created_at === "string" ? org.created_at : "";
  const time = raw ? Date.parse(raw) : NaN;
  return Number.isNaN(time) ? null : new Date(time).getFullYear();
}

/** 10 digits from a stored "+91 98765 43210" for the +91 input. */
export const localPhone = (phone: string | null | undefined) => {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length > 10 && digits.startsWith("91") ? digits.slice(-10) : digits;
};

/** "98765 43210" for display in a read-only field. */
export const prettyPhone = (phone: string | null | undefined) => {
  const local = localPhone(phone);
  return local.length === 10 ? `${local.slice(0, 5)} ${local.slice(5)}` : (phone ?? "");
};
