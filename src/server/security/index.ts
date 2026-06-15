import { NextResponse } from "next/server";

// Rate limiting cache (IP -> request timestamps)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 100;          // Max requests per window

/**
 * Basic in-memory IP Rate Limiter
 */
export function rateLimiter(ip: string): boolean {
  const now = Date.now();
  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, [now]);
    return true;
  }

  const timestamps = rateLimitMap.get(ip)!;
  // Filter out timestamps outside the window
  const activeTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW);
  
  if (activeTimestamps.length >= RATE_LIMIT_MAX) {
    return false; // Rate limit exceeded
  }

  activeTimestamps.push(now);
  rateLimitMap.set(ip, activeTimestamps);
  return true;
}

/**
 * Validates CSRF double-submit token synchrony
 */
export function verifyCsrf(cookieToken?: string, headerToken?: string): boolean {
  if (!cookieToken || !headerToken) return false;
  return cookieToken === headerToken;
}

/**
 * Injects security headers into Next.js Response
 */
export function applySecurityHeaders(response: NextResponse): NextResponse {
  const headers = response.headers;

  // Strict CSP: Allow Google Fonts, local APIs, and self-hosted resources
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval';
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' data: blob:;
    connect-src 'self';
    frame-ancestors 'none';
    object-src 'none';
    base-uri 'self';
  `.replace(/\s{2,}/g, " ").trim();

  headers.set("Content-Security-Policy", cspHeader);
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");

  return response;
}
