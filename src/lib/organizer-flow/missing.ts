// Actions the organizer flow's design shows but the API doesn't offer yet. Each one throws, and its control is
// disabled ("Coming soon"). Remove a stub when the backend ships the route and wire the real call instead.

const notAvailable = (): never => {
  throw new Error("Not available yet");
};

/** Profile → Organizer Profile → Payout Settings → UPI (VPA) → "Save Payout Information": `payout_account` only takes a bank. */
// TODO(backend): accept account_type "upi" with `vpa` on PATCH organizers/me/ payout_account, and return it (with its verified state) on GET.
export const saveUpiPayout = (_vpa: string): Promise<never> => Promise.resolve().then(notAvailable);
