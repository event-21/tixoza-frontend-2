// Thin fetch wrapper for the TixOza backend. Works in server and client components.
import { env } from "@/env";
import { getTokens, setTokens } from "@/lib/auth/tokens";

export type QueryValue = string | number | boolean | null | undefined;

/** Default for JSON calls; uploads pass their own, longer `timeoutMs`. */
const TIMEOUT_MS = 30_000;
export const UPLOAD_TIMEOUT_MS = 120_000;
/** Stops a backend that keeps returning `next` from looping forever. */
const MAX_LIST_PAGES = 20;

/** DRF error bodies: `{detail}`, `{field: [msg]}`, `{non_field_errors: [msg]}`. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(parseApiError(body) ?? (status >= 500 ? "Something went wrong on our side. Please try again." : `Request failed (${status})`));
    this.name = "ApiError";
  }
}

export function parseApiError(body: unknown): string | null {
  // nginx and Django error pages are HTML: never show those to a user.
  if (!body || typeof body !== "object") return typeof body === "string" && body && !body.trimStart().startsWith("<") ? body.slice(0, 300) : null;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === "string") return record.detail;
  for (const value of Object.values(record)) {
    if (Array.isArray(value) && typeof value[0] === "string") return value[0];
    if (typeof value === "string") return value;
  }
  return null;
}

/** Per-field messages from a 400, for showing next to form inputs. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.body || typeof error.body !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(error.body as Record<string, unknown>)) {
    if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
  }
  return out;
}

/**
 * One URL path segment from a value that may come from a URL or the API. Encoded so it can't add a path or query,
 * and "." / ".." are refused because URL parsing would resolve them even when encoded.
 */
export function seg(value: string | number) {
  const text = String(value);
  if (!text || text === "." || text === "..") throw new Error("Invalid identifier");
  return encodeURIComponent(text);
}

const apiBase = () => new URL(env.NEXT_PUBLIC_API_BASE_URL);

/**
 * Builds an absolute URL. The backend 301-redirects paths without a trailing slash, which breaks POST/PATCH, so one is
 * always added. Absolute URLs (`next` links) keep only their path and query: the Bearer token must never leave the
 * configured API origin, even if a response carries another host.
 */
export function apiUrl(path: string, query?: Record<string, QueryValue>) {
  const base = apiBase();
  let url: URL;
  if (/^https?:\/\//i.test(path)) {
    const given = new URL(path);
    url = new URL(given.pathname + given.search, base.origin);
  } else {
    url = new URL(path.replace(/^\/+/, "").replace(/\/?$/, "/"), base);
  }
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

interface ApiOptions extends Omit<RequestInit, "body"> {
  query?: Record<string, QueryValue>;
  /** Plain objects go as JSON; FormData as multipart (the browser sets the boundary). */
  body?: unknown;
  /** Seconds to cache on the server (Next data cache). Ignored in the browser. */
  revalidate?: number;
  /**
   * "required": send the Bearer token; on an expired access token refresh once and retry.
   * "optional": send it when signed in (e.g. for `is_saved`), never refresh.
   */
  auth?: "required" | "optional";
  /** A token other than the signed-in user's (the gate scanner's). Never refreshed. */
  bearer?: string;
  timeoutMs?: number;
  /** "blob" for file downloads. */
  as?: "json" | "blob";
}

async function send(path: string, { query, body, revalidate, headers, timeoutMs, as, signal, method, cache }: ApiOptions, access: string | null) {
  if (env.NEXT_PUBLIC_API_MOCK) {
    // Loaded only in mock mode, so the fake dataset stays out of normal bundles' hot path.
    const { handleMock } = await import("./mock/handler");
    const mock = await handleMock(apiUrl(path, query), method ?? "GET", body, access ? `Bearer ${access}` : undefined);
    return { res: { ok: mock.status < 400, status: mock.status }, data: mock.data };
  }
  const multipart = body instanceof FormData;
  const timeout = AbortSignal.timeout(timeoutMs ?? TIMEOUT_MS);
  const res = await fetch(apiUrl(path, query), {
    method,
    cache,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && !multipart && { "Content-Type": "application/json" }),
      ...(access && { Authorization: `Bearer ${access}` }),
      ...headers,
    },
    body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    ...(revalidate !== undefined && { next: { revalidate } }),
  });
  if (as === "blob" && res.ok) return { res, data: await res.blob() as unknown };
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
  let { res, data } = await send(path, options, options.bearer ?? (options.auth ? (getTokens()?.access ?? null) : null));

  if (res.status === 401 && options.auth && getTokens() && !isSessionRevoked(res.status, data)) {
    const access = await refreshAccess();
    if (access) ({ res, data } = await send(path, options, access));
    // Optional auth: a dead session must not break a public call, so fall back to anonymous.
    else if (options.auth === "optional") ({ res, data } = await send(path, options, null));
  }
  // Signed out elsewhere: clearing the tokens flips useAuthStatus to signed-out, so RequireAuth shows the login prompt.
  if (isSessionRevoked(res.status, data) && options.auth && getTokens()) setTokens(null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export interface PageResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** Some endpoints return a plain array, others a DRF page. */
export const unwrapList = <T>(data: T[] | { results?: T[] } | null | undefined): T[] => (Array.isArray(data) ? data : (data?.results ?? []));

/** Every row of a list, following `next`. The admin lists have no documented search params, so filtering happens client-side. */
export async function apiFetchAll<T>(path: string, options: ApiOptions = {}): Promise<T[]> {
  const rows: T[] = [];
  let page = await apiFetch<T[] | Partial<PageResult<T>>>(path, { ...options, query: { page_size: 100, ...options.query } });
  rows.push(...unwrapList(page));
  for (let i = 1; i < MAX_LIST_PAGES && !Array.isArray(page) && page.next; i++) {
    page = await apiFetch<Partial<PageResult<T>>>(page.next, { ...options, query: undefined });
    rows.push(...unwrapList(page));
  }
  return rows;
}
