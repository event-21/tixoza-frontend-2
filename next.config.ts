import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

const isDev = process.env.NODE_ENV !== "production";
/**
 * HTTPS-only headers (HSTS, upgrade-insecure-requests) are on for production builds. Build with SERVE_OVER_HTTP=1 to
 * run a production image over plain http://localhost: otherwise Safari upgrades every asset to https and the page
 * renders without CSS or images.
 */
const httpsOnly = !isDev && process.env.SERVE_OVER_HTTP !== "1";
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://tixoza.com/api/").origin;

/**
 * Dev only: this machine's local-network IPv4 addresses (e.g. 192.168.1.4), so a phone on the same Wi-Fi can open
 * http://<ip>:3000. Next blocks dev assets from other origins and the CSP below would block the reload socket otherwise.
 */
const lanHosts = isDev
  ? Object.values(networkInterfaces())
      .flat()
      .filter((a) => a && a.family === "IPv4" && !a.internal)
      .map((a) => a!.address)
  : [];

/**
 * 'unsafe-inline' for scripts is needed because Next's bootstrap scripts carry no nonce on statically rendered pages.
 * Razorpay Checkout is the only third-party script allowed, and it opens in its own frame.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  // Event posters come from organizer uploads and several image hosts.
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ${apiOrigin} https://*.razorpay.com${isDev ? ` ws://localhost:* http://localhost:*${lanHosts.map((h) => ` ws://${h}:* http://${h}:*`).join("")}` : ""}`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(httpsOnly ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  ...(httpsOnly ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The camera is for the gate scanner's QR reader; payment for Razorpay.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=(self \"https://checkout.razorpay.com\")" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Docker: `next build` also writes a self-contained server to .next/standalone, so the image ships no node_modules.
  output: "standalone",
  allowedDevOrigins: lanHosts,
  experimental: {
    // Enables unauthorized() / forbidden() and the app/unauthorized.tsx 401 page.
    authInterrupts: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
