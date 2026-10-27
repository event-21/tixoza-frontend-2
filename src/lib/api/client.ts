// Thin fetch wrapper for the TixOza backend. Works in server and client components.
import { env } from "@/env";
import { getTokens, setTokens } from "@/lib/auth/tokens";

export type QueryValue = string | number | boolean | null | undefined;

/** DRF error bodies: `{detail}`, `{field: [msg]}`, `{non_field_errors: [msg]}`. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(parseApiError(body) ?? `Request failed (${status})`);
    this.name = "ApiError";
  }
}

export function parseApiError(body: unknown): string | null {
  if (!body || typeof body !== "object") return typeof body === "string" && body ? body : null;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === "string") return record.detail;
  for (const value of Object.values(record)) {
    if (Array.isArray(value) && typeof value[0] === "string") return value[0];
    if (typeof value === "string") return value;
  }
  return null;
}

/**
 * Builds an absolute URL. The backend 301-redirects paths without a trailing slash,
 * which breaks POST/PATCH, so one is always added. Absolute URLs (cursor `next` links) pass through.
 */
export function apiUrl(path: string, query?: Record<string, QueryValue>) {
  const url = /^https?:\/\//.test(path)
    ? new URL(path)
    : new URL(path.replace(/^\/+/, "").replace(/\/?$/, "/"), env.NEXT_PUBLIC_API_BASE_URL);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

interface ApiOptions extends Omit<RequestInit, "body"> {
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Seconds to cache on the server (Next data cache). Ignored in the browser. */
  revalidate?: number;
  /**
   * "required": send the Bearer token; on an expired access token refresh once and retry.
   * "optional": send it when signed in (e.g. for `is_saved`), never refresh.
   */
  auth?: "required" | "optional";
}

async function send(path: string, { query, body, revalidate, headers, auth, ...init }: ApiOptions, access: string | null) {
  if (env.NEXT_PUBLIC_API_MOCK) {
    // Loaded only in mock mode, so the fake dataset stays out of normal bundles' hot path.
    const { handleMock } = await import("./mock/handler");
    const mock = await handleMock(apiUrl(path, query), init.method ?? "GET", body, auth && access ? `Bearer ${access}` : undefined);
    return { res: { ok: mock.status < 400, status: mock.status }, data: mock.data };
  }
  const res = await fetch(apiUrl(path, query), {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(auth && access && { Authorization: `Bearer ${access}` }),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...(revalidate !== undefined && { next: { revalidate } }),
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { res, data };
}

/**
 * 401 `{code: "session_revoked"}`: this device was signed out (from another device, logout, or a password
 * change/reset). Refreshing can't help, so the caller drops the tokens instead.
 */
const isSessionRevoked = (status: number, data: unknown) =>
  status === 401 && !!data && typeof data === "object" && (data as { code?: unknown }).code === "session_revoked";

/** One refresh at a time, shared by every request that hit an expired token. */
let refreshing: Promise<string | null> | null = null;

function refreshAccess(): Promise<string | null> {
  refreshing ??= (async () => {
    const tokens = getTokens();
    if (!tokens) return null;
    const { res, data } = await send("accounts/token/refresh/", { method: "POST", body: { refresh: tokens.refresh } }, null);
    if (!res.ok) {
      setTokens(null);
      return null;
    }
    const next = data as { access: string; refresh?: string };
    setTokens({ access: next.access, refresh: next.refresh ?? tokens.refresh });
    return next.access;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  let { res, data } = await send(path, options, options.auth ? (getTokens()?.access ?? null) : null);

  if (res.status === 401 && options.auth === "required" && getTokens() && !isSessionRevoked(res.status, data)) {
    const access = await refreshAccess();
    if (access) ({ res, data } = await send(path, options, access));
  }
  // Signed out elsewhere: clearing the tokens flips useAuthStatus to signed-out, so RequireAuth shows the login prompt.
  if (isSessionRevoked(res.status, data) && options.auth && getTokens()) setTokens(null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}
