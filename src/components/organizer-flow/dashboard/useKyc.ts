"use client";

import { kycStateOf, organizerBalance, useOrganizerBalance, useOrganizerDocs, useOrganizerProfile } from "@/lib/organizer-flow/dashboard";

/** KYC, payout readiness and balance, shared by the banner and the Payouts tab. */
export function useKyc() {
  const profile = useOrganizerProfile();
  const docsInProfile = Array.isArray(profile.data?.verification_docs);
  const docs = useOrganizerDocs(profile.isSuccess && !docsInProfile);
  const balance = useOrganizerBalance();
  const docCount = docsInProfile ? profile.data!.verification_docs!.length : docs.data ? docs.data.length : null;
  const state = kycStateOf(profile.data, docCount);
  const figures = organizerBalance(balance.data);
  const loading = profile.isPending || (!docsInProfile && profile.isSuccess && docs.isPending);
  return { profile, balance, state, figures, loading };
}
