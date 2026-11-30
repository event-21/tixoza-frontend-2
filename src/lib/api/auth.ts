// Account endpoints (SimpleJWT). Checked against https://tixoza.com/api/ — see docs/API_PAGE_PLAN.md §A2.
import { getTokens, setTokens, type AuthTokens } from "@/lib/auth/tokens";
import { apiFetch } from "./client";

export interface Profile {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  dob: string | null;
  avatar: string | null;
  timezone: string | null;
  city: string | null;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  role: string;
  /**
   * What the person picked on the sign-up form. Not an access role: an organizer still onboards after login.
   * Not sent by the backend yet (docs/BACKEND_REQUIREMENTS.md §9.1).
   */
  signup_role?: SignupRole | null;
  /** False while the account is suspended or scheduled for deletion. */
  is_active?: boolean;
  date_joined: string;
  events_attended: number;
  password_changed_at: string | null;
}

/** 401 "Please verify your email address before logging in." for unverified accounts. */
export async function login(email: string, password: string, remember: boolean) {
  const tokens = await apiFetch<AuthTokens>("accounts/token/", { method: "POST", body: { email, password } });
  setTokens({ access: tokens.access, refresh: tokens.refresh }, remember);
}

export type SignupRole = "attendee" | "organizer";

/**
 * Returns no tokens: the user must verify their email before logging in.
 * `role` is what the sign-up form asked; the backend ignores it until §9.1 of docs/BACKEND_REQUIREMENTS.md ships.
 */
export const register = (input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: SignupRole;
  /** Organizers only; the backend ignores it for now and the frontend onboards with it after the first login. */
  organization_name?: string;
}) =>
  apiFetch<{ id: string; email: string; name: string; phone: string | null }>("accounts/register/", {
    method: "POST",
    body: { ...input, phone: input.phone || undefined },
  });

/** Blacklists the refresh token server-side; local tokens are cleared even if that fails. */
export async function logout() {
  const refresh = getTokens()?.refresh;
  try {
    if (refresh) await apiFetch("accounts/logout/", { method: "POST", body: { refresh }, auth: "required" });
  } catch {
    // Already invalid or offline: nothing left to revoke.
  } finally {
    setTokens(null);
  }
}

export const getMe = () => apiFetch<Profile>("accounts/me/", { auth: "required" });

export const requestPasswordReset = (email: string) =>
  apiFetch("accounts/password-reset/", { method: "POST", body: { email } });

export const confirmPasswordReset = (uid: string, token: string, newPassword: string) =>
  apiFetch("accounts/password-reset/confirm/", { method: "POST", body: { uid, token, new_password: newPassword } });

export const resendVerification = (email: string) =>
  apiFetch("accounts/email-verify/resend/", { method: "POST", body: { email } });

export const confirmEmail = (uid: string, token: string) =>
  apiFetch("accounts/email-verify/confirm/", { method: "POST", body: { uid, token } });
