// Thin fetch wrapper for the TixOza backend. Works in server and client components.
import { env } from "@/env";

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
}

export async function apiFetch<T>(path: string, { query, body, revalidate, headers, ...init }: ApiOptions = {}): Promise<T> {
  const res = await fetch(apiUrl(path, query), {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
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
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}
