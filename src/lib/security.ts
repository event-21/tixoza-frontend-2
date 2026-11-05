// Small guards for values that come from URLs or API responses.

/** Same-site path for post-login style redirects. Anything else (`//evil.com`, `https://…`, `/\evil`) falls back. */
export function safeInternalPath(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

/** Only http(s) links from API data may reach an href or src, which rules out `javascript:` and `data:` URLs. */
export function safeHttpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** "••••••7890": bank details and the like are never shown in full. */
export const maskTail = (value: string | null | undefined, visible = 4) => (value ? `••••••${value.slice(-visible)}` : "");
