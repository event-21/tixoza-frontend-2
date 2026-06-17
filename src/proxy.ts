import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyJwt } from "./server/security/jwt";
import { getUserSessionById } from "./server/security/session";
import { rateLimiter, applySecurityHeaders } from "./server/security/index";

// List of public paths that bypass authentication checks
const PUBLIC_PATHS = [
  "/",
  "/about",
  "/services",
  "/departments",
  "/doctors",
  "/blogs",
  "/blogs/", // captures Slug routes
  "/gallery",
  "/careers",
  "/faq",
  "/contact",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-otp",
  "/403",
  "/404",
];

// Helper to determine if path is public
function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  // Handle blog slug subroutes: /blogs/some-slug
  if (pathname.startsWith("/blogs/")) return true;
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Create base response
  const response = NextResponse.next();

  // 1. Rate Limiting Check (per IP)
  const ip = (request as unknown as { ip?: string }).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
  if (!rateLimiter(ip)) {
    return new NextResponse(
      JSON.stringify({ message: "Too many requests. Please try again in a minute." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  // 2. Bypass public assets, API auth, or public website routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/public") ||
    isPublicPath(pathname)
  ) {
    return applySecurityHeaders(response);
  }

  // 3. Extract Session access token
  const token = request.cookies.get("accessToken")?.value;

  if (!token) {
    // Redirect unauthenticated requests
    if (pathname.startsWith("/api/")) {
      return new NextResponse(
        JSON.stringify({ message: "Authentication required" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 4. Verify cryptographic signature of the token
  const decoded = await verifyJwt(token);
  if (!decoded?.id) {
    // Handle expired or invalid session token
    if (pathname.startsWith("/api/")) {
      return new NextResponse(
        JSON.stringify({ message: "Session expired or invalid. Please sign in again." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("expired", "true");
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete("accessToken");
    return res;
  }

  const user = await getUserSessionById(decoded.id);
  if (!user) {
    if (pathname.startsWith("/api/")) {
      return new NextResponse(
        JSON.stringify({ message: "Session user unavailable. Please sign in again." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("expired", "true");
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete("accessToken");
    return res;
  }

  // 5. Dynamic Permission & Route Authorization
  // Super Admin bypasses all checks
  if (user.role.name === "Super Admin") {
    return applySecurityHeaders(response);
  }

  // Authorize protected route matches
  if (pathname.startsWith("/admin")) {
    const permissions: Array<{ module: string; action: string }> = user.role.permissions || [];
    
    // Default dashboard requires active auth session but no specific RBAC actions
    if (pathname === "/admin/dashboard" || pathname === "/admin/settings") {
      return applySecurityHeaders(response);
    }

    // Dynamic Module Route Check e.g., /admin/users -> module = 'users'
    const match = pathname.match(/^\/admin\/([a-zA-Z0-9_-]+)/);
    if (match) {
      const moduleKey = match[1]; // e.g. "users", "roles", "doctors"
      
      // Check if user has '<moduleKey>.view' permission
      const hasAccess = permissions.some(
        (p) => p.module === moduleKey && p.action === "view"
      );

      if (!hasAccess) {
        // Redirect unauthorized access to Forbidden dashboard
        return NextResponse.redirect(new URL("/403", request.url));
      }
    }
  }

  // If passing check, attach token verification details as headers for easy API auditing
  response.headers.set("x-user-id", user.id);
  response.headers.set("x-user-email", user.email);
  response.headers.set("x-user-role", user.role.name || "");

  return applySecurityHeaders(response);
}

// Map the proxy to target only client views and API routes
export const config = {
  matcher: [
    "/admin/:path*",
    "/api/:path*",
  ],
};
