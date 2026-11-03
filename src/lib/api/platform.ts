// Platform-wide public endpoints used by the organizer pricing page. See docs/API_PAGE_PLAN.md §A1.
import { apiFetch } from "./client";

const REVALIDATE = 300;

/** Organizer fee tier: `percentage` of the ticket price for prices in [min_amount, max_amount] (null = no cap). */
export interface PlatformFeeTier {
  id: string;
  min_amount: number;
  max_amount: number | null;
  percentage: string;
}

/** Sorted by price band; the API returns them unordered. */
export const getPlatformFeeTiers = () =>
  apiFetch<PlatformFeeTier[]>("public/v1/platform-rules/", { revalidate: REVALIDATE }).then((tiers) =>
    [...tiers].sort((a, b) => a.min_amount - b.min_amount),
  );
