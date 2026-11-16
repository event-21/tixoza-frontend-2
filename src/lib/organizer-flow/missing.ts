// Actions and data the organizer flow's design shows but the API doesn't offer yet. Each one throws, and its control is
// disabled ("Coming soon") or shows "—". Remove a stub when the backend ships the route and wire the real call instead.

const notAvailable = (): never => {
  throw new Error("Not available yet");
};

/** Event Detail → Orders → "Cancel" (modal 27): void an order and its QR codes without refunding it. */
// TODO(backend): POST organizers/me/orders/{code}/cancel/ → 200 with the updated order (status "cancelled").
export const cancelOrganizerOrder = (_orderCode: string): Promise<never> => Promise.resolve().then(notAvailable);

/** Dashboard → Overview → "Average Event Rating": no organizer-wide rating; only per-event review lists. */
// TODO(backend): add `average_rating` and `reviews_count` to GET organizers/me/analytics/kpis/.
export const getOrganizerAverageRating = (): Promise<{ average_rating: number; reviews_count: number }> => Promise.resolve().then(notAvailable);

/** Dashboard → Payouts → balance card: "Pending settlement: ₹2,300.00 · Next payout window: Nov 15, 2026". */
// TODO(backend): add `pending_settlement` (decimal) and `next_payout_at` (ISO date) to GET ledger/organizer/balance/.
export const getPayoutSchedule = (): Promise<{ pending_settlement: string; next_payout_at: string }> => Promise.resolve().then(notAvailable);

/** Dashboard → Payouts → Payout History "Method" column: withdrawal rows don't say where the money went. */
// TODO(backend): add `method` ("bank" | "upi") and a masked destination to WithdrawalRequest rows.
export const getWithdrawalMethod = (_withdrawalId: string): Promise<{ method: "bank" | "upi"; destination: string }> => Promise.resolve().then(notAvailable);

/** Profile → Organizer Profile → Payout Settings → UPI (VPA) → "Verify": look up the VPA's registered recipient. */
// TODO(backend): POST organizers/me/payout/upi/verify/ {vpa} → 200 {vpa, recipient_name, bank_name} or 400 when unknown.
export const verifyUpiVpa = (_vpa: string): Promise<{ vpa: string; recipient_name: string; bank_name: string }> => Promise.resolve().then(notAvailable);

/** Profile → Organizer Profile → Payout Settings → UPI (VPA) → "Save Payout Information": `payout_account` only takes a bank. */
// TODO(backend): accept account_type "upi" with `vpa` on PATCH organizers/me/ payout_account, and return it (with its verified state) on GET.
export const saveUpiPayout = (_vpa: string): Promise<never> => Promise.resolve().then(notAvailable);
