// In-browser/in-server fake of the TixOza API for mock mode (NEXT_PUBLIC_API_MOCK=1).
// Mirrors the real response shapes and error bodies; nothing leaves the machine.
import { env } from "@/env";
import type { ApiEventCard, ApiEventDetail } from "../types";
import {
  INITIAL_SAVED,
  MOCK_ORGANIZER_EMAIL,
  MOCK_UNVERIFIED_EMAIL,
  MOCK_USER,
  buildEvents,
  buildOrders,
  buildOrganizerProfile,
  buildOrganizers,
  buildProfile,
  istAt,
} from "./data";

export interface MockResponse {
  status: number;
  data: unknown;
}

interface MockSession {
  id: string;
  user_agent: string;
  ip_address: string | null;
  created_at: string;
  last_used_at: string;
}

interface MockState {
  password: string;
  profile: ReturnType<typeof buildProfile>;
  saved: { id: number; slug: string; created_at: string }[];
  nextSavedId: number;
  /** Order codes cancelled in this session */
  cancelled: string[];
  revokedRefresh: string[];
  tokenSeq: number;
  /** Signed-in devices that are still active */
  sessions: MockSession[];
  /** Token sequence number → session it belongs to. Tokens missing here predate sessions and stay valid. */
  tokenSessions: Record<number, string>;
}

const STORAGE_KEY = "tixoza-mock-state";
let state: MockState | null = null;

/** Two other devices so the "Signed-in devices" list and its sign-out buttons have something to show. */
function seedSessions(): MockSession[] {
  return [
    {
      id: "5b2f0c7e-3a1d-4e8b-9c6f-1d2e3f4a5b6c",
      user_agent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ip_address: "49.36.12.7",
      created_at: istAt(-6, 9),
      last_used_at: istAt(-1, 20),
    },
    {
      id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
      user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
      ip_address: "103.21.4.88",
      created_at: istAt(-8, 21),
      last_used_at: istAt(-4, 8),
    },
  ];
}

function freshState(): MockState {
  return {
    password: MOCK_USER.password,
    profile: buildProfile(),
    saved: INITIAL_SAVED.map((slug, i) => ({ id: i + 1, slug, created_at: istAt(-5 + i, 12) })),
    nextSavedId: INITIAL_SAVED.length + 1,
    cancelled: [],
    revokedRefresh: [],
    tokenSeq: 1,
    sessions: seedSessions(),
    tokenSessions: {},
  };
}

/** Browser keeps mock edits across reloads; the server starts fresh each process. */
function load(): MockState {
  if (state) return state;
  state = freshState();
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) state = { ...state, ...(JSON.parse(raw) as Partial<MockState>) };
    } catch {
      // Ignore corrupt or blocked storage.
    }
  }
  return state;
}

function persist() {
  if (typeof window === "undefined" || !state) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage blocked: state lives for this tab only.
  }
}

/** Drops all mock edits (saved events, profile, password, cancellations). */
export function resetMockState() {
  state = freshState();
  persist();
}

const ok = (data: unknown, status = 200): MockResponse => ({ status, data });
const fail = (status: number, data: unknown): MockResponse => ({ status, data });
const notAuthed = () => fail(401, { detail: "Authentication credentials were not provided." });
const badToken = () =>
  fail(401, {
    detail: "Given token not valid for any token type",
    code: "token_not_valid",
    messages: [{ token_class: "AccessToken", token_type: "access", message: "Token is invalid" }],
  });

const sessionRevoked = () => fail(401, { detail: "Session has been signed out.", code: "session_revoked" });

/** A token pair for `sessionId`; refreshes pass the same session, logins a new one. */
function issueTokens(s: MockState, sessionId: string) {
  s.tokenSeq += 1;
  s.tokenSessions[s.tokenSeq] = sessionId;
  persist();
  return { access: `mock-access-${s.tokenSeq}`, refresh: `mock-refresh-${s.tokenSeq}` };
}

/** Every login (and password change) starts a session for the device making the request. */
function startSession(s: MockState) {
  const now = new Date().toISOString();
  const session: MockSession = {
    id: crypto.randomUUID(),
    user_agent: typeof navigator === "undefined" ? "Node.js" : navigator.userAgent,
    ip_address: "127.0.0.1",
    created_at: now,
    last_used_at: now,
  };
  s.sessions.unshift(session);
  return session.id;
}

/** Session behind a mock token: undefined = issued before sessions existed (still valid), null = signed out. */
function sessionOfToken(s: MockState, token: string | undefined, prefix: "mock-access-" | "mock-refresh-") {
  if (!token?.startsWith(prefix)) return undefined;
  const id = s.tokenSessions[Number(token.slice(prefix.length))];
  if (id === undefined) return undefined;
  return s.sessions.find((x) => x.id === id) ?? null;
}

const asText = (v: number | string | null) => (v === null ? null : String(v));

/** Ticket detail = an order-detail ticket plus its order and event fields. */
function findTicket(orders: ReturnType<typeof buildOrders>, uuid: string) {
  for (const { detail: o } of orders) {
    const t = o.tickets.find((x) => x.uuid === uuid);
    if (!t) continue;
    const scanned = t.pass_status === "scanned";
    const voided = t.status === "voided";
    return {
      id: `ticket-${t.uuid}`,
      ticket_type: t.ticket_type,
      ticket_name: t.name ?? "Ticket",
      price: t.price,
      buyer_email: o.buyer_email,
      uuid: t.uuid,
      checked_in: scanned,
      checked_in_at: scanned ? o.event_details.start_at : null,
      status: t.status,
      pass_status: t.pass_status,
      voided_at: voided ? istAt(-1, 12) : null,
      voided_reason: voided ? (o.status === "refunded" ? "Order refunded" : "Cancelled") : "",
      is_valid: t.pass_status === "valid",
      order_code: o.order_code,
      order_status: o.status,
      buyer_name: o.buyer_name,
      organizer_name: orders.find((x) => x.detail.order_code === o.order_code)?.list.organizer_name ?? "",
      // The real endpoint sends coordinates as strings ("19.004700").
      event_details: { ...o.event_details, venue: { ...o.event_details.venue, latitude: asText(o.event_details.venue.latitude), longitude: asText(o.event_details.venue.longitude) } },
    };
  }
  return null;
}

const toCard = (e: ApiEventDetail, savedSlugs: Set<string>): ApiEventCard => ({
  id: e.id,
  slug: e.slug,
  title: e.title,
  description: e.description,
  tags: e.tags,
  price: e.price,
  is_featured: e.is_featured,
  is_refundable: e.is_refundable,
  start_at: e.start_at,
  end_at: e.end_at,
  venue: e.venue,
  organizer: e.organizer,
  currency: e.currency,
  category: e.category,
  image: e.image,
  url: e.url,
  is_saved: savedSlugs.has(e.slug),
});

/** Day start (IST) for a yyyy-mm-dd filter value */
const dayStart = (d: string) => Date.parse(`${d}T00:00:00+05:30`);

function paginate<T>(items: T[], url: URL, pageSize: number) {
  const offset = Number(url.searchParams.get("cursor") ?? 0) || 0;
  const page = items.slice(offset, offset + pageSize);
  const nextUrl = (o: number) => {
    const u = new URL(url);
    u.searchParams.set("cursor", String(o));
    return u.toString();
  };
  return {
    next: offset + pageSize < items.length ? nextUrl(offset + pageSize) : null,
    previous: offset > 0 ? nextUrl(Math.max(0, offset - pageSize)) : null,
    results: page,
  };
}

function listEvents(events: ApiEventDetail[], url: URL, savedSlugs: Set<string>) {
  const q = url.searchParams;
  const text = q.get("q")?.toLowerCase();
  const location = q.get("location")?.toLowerCase();
  const category = q.get("category")?.toLowerCase();
  const from = q.get("date_from");
  const to = q.get("date_to");
  const min = q.get("price_min");
  const max = q.get("price_max");
  let list = events.filter(
    (e) =>
      (!text || `${e.title} ${e.description} ${e.tags.join(" ")}`.toLowerCase().includes(text)) &&
      (!location || e.venue.city.toLowerCase() === location) &&
      (!category || e.category.toLowerCase() === category) &&
      (!from || Date.parse(e.start_at) >= dayStart(from)) &&
      (!to || Date.parse(e.start_at) < dayStart(to)) &&
      (min === null || (e.price ?? 0) >= Number(min)) &&
      (max === null || (e.price ?? 0) <= Number(max)) &&
      (q.get("is_featured") !== "true" || e.is_featured) &&
      (q.get("status") !== "upcoming" || Date.parse(e.end_at) > Date.now()) &&
      (q.get("status") !== "past" || Date.parse(e.end_at) <= Date.now()),
  );
  const ordering = q.get("ordering") ?? "-start_at";
  const key = ordering.replace(/^-/, "");
  const dir = ordering.startsWith("-") ? -1 : 1;
  list = [...list].sort((a, b) => {
    const av = key === "min_price" ? (a.price ?? 0) : Date.parse(key === "created_at" ? a.start_at : a.start_at);
    const bv = key === "min_price" ? (b.price ?? 0) : Date.parse(key === "created_at" ? b.start_at : b.start_at);
    return (av - bv) * dir;
  });
  const pageSize = Math.min(Number(q.get("page_size") ?? 20) || 20, 100);
  return { count: list.length, ...paginate(list.map((e) => toCard(e, savedSlugs)), url, pageSize) };
}

export async function handleMock(rawUrl: string, method: string, body: unknown, authorization: string | undefined): Promise<MockResponse> {
  const url = new URL(rawUrl);
  const base = new URL(env.NEXT_PUBLIC_API_BASE_URL).pathname;
  const path = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.replace(/^\/+/, "");
  const s = load();
  const events = buildEvents();
  const input = (body ?? {}) as Record<string, string>;

  const bearer = authorization?.replace(/^Bearer /, "");
  const tokenSession = sessionOfToken(s, bearer, "mock-access-");
  const authed = !!bearer && bearer.startsWith("mock-access-") && tokenSession !== null;
  const savedSlugs = new Set(authed ? s.saved.map((x) => x.slug) : []);
  const requireAuth = () => (!bearer ? notAuthed() : tokenSession === null ? sessionRevoked() : !authed ? badToken() : null);
  if (authed && tokenSession) {
    // The real API updates this at most every 5 minutes.
    tokenSession.last_used_at = new Date().toISOString();
    persist();
  }

  const orders = buildOrders(events).map((o) =>
    s.cancelled.includes(o.list.order_code)
      ? {
          ...o,
          list: { ...o.list, status: "refunded", refund_amount: o.ticketAmount.toFixed(2), refund_initiated_at: istAt(0, 10) },
          detail: {
            ...o.detail,
            status: "refunded",
            can_cancel: false,
            tickets: o.detail.tickets.map((t) => ({ ...t, status: "voided" as const, pass_status: "refunded" as const })),
          },
        }
      : o,
  );

  let m: RegExpMatchArray | null;

  /* ---------- public ---------- */
  if (path === "health/") return ok({ status: "healthy" });
  if (path === "public/v1/platform-rules/") {
    return ok([
      { id: "mock-tier-1", min_amount: 0, max_amount: 600, percentage: "4.00" },
      { id: "mock-tier-2", min_amount: 601, max_amount: 1000, percentage: "4.50" },
      { id: "mock-tier-3", min_amount: 1001, max_amount: null, percentage: "5.00" },
    ]);
  }
  if (path === "public/v1/events/" && method === "GET") return ok(listEvents(events, url, savedSlugs));
  if (path === "public/v1/events/trending/") {
    const city = url.searchParams.get("city")?.toLowerCase();
    const list = events
      .filter((e) => Date.parse(e.end_at) > Date.now() && (!city || e.venue.city.toLowerCase() === city))
      .sort((a, b) => b.total_views - a.total_views)
      .slice(0, 10);
    return ok({ results: list.map((e) => toCard(e, savedSlugs)) });
  }
  if ((m = path.match(/^public\/v1\/events\/([^/]+)\/(tickets|related|track-visit)\/$/))) {
    const e = events.find((ev) => ev.slug === m![1]);
    if (!e) return fail(404, { detail: "Event not found or not published." });
    if (m[2] === "track-visit") return ok({ detail: "ok" });
    if (m[2] === "tickets")
      return ok(
        e.ticket_types.map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description,
          price: t.price,
          currency: t.currency,
          sales_start: t.sales_start,
          sales_end: t.sales_end,
          max_per_order: t.max_per_order,
          current_availability_count: e.availability.by_type.find((b) => b.ticket_type_id === t.id)?.available ?? 0,
        })),
      );
    const related = events.filter((ev) => ev.slug !== e.slug && (ev.category === e.category || ev.venue.city === e.venue.city)).slice(0, 6);
    return ok({ results: related.map((ev) => toCard(ev, savedSlugs)) });
  }
  if (path === "public/v1/events/meta/") {
    const upcoming = events.filter((e) => Date.parse(e.end_at) > Date.now());
    const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort();
    const cities = uniq(events.map((e) => e.venue.city));
    return ok({
      price_min: 0,
      price_max: 0, // the filter falls back to its default slider cap
      cities,
      city_counts: uniq(upcoming.map((e) => e.venue.city)).map((city) => ({ city, count: upcoming.filter((e) => e.venue.city === city).length })),
      venues: uniq(events.map((e) => e.venue.venue)),
      categories: uniq(events.map((e) => e.category)),
      tags: uniq(events.flatMap((e) => e.tags)),
    });
  }
  if ((m = path.match(/^public\/v1\/events\/([^/]+)\/$/))) {
    const e = events.find((ev) => ev.slug === m![1]);
    return e ? ok({ ...e, is_saved: savedSlugs.has(e.slug) }) : fail(404, { detail: "Event not found or not published." });
  }
  if (path === "public/v1/organizers/") return ok({ next: null, previous: null, results: buildOrganizers() });
  if ((m = path.match(/^public\/v1\/organizers\/([^/]+)\/$/))) {
    const org = buildOrganizers().find((o) => o.slug === m![1]);
    if (!org) return fail(404, { detail: "Not found." });
    const upcoming = events.filter((e) => e.organizer.slug === org.slug && Date.parse(e.end_at) > Date.now());
    return ok({ ...org, events: upcoming.map((e) => toCard(e, savedSlugs)) });
  }
  if (path === "public/v1/faqs/")
    return ok([
      { id: 1, question: "How do I get my tickets?", answer: "Tickets appear in My Tickets right after payment, with a QR pass for each attendee." },
      { id: 2, question: "Can I cancel my booking?", answer: "Refundable events can be cancelled up to 24 hours before the start." },
    ]);
  if (path === "public/v1/stats/")
    return ok({ total_organizers: 3, total_events: events.length, total_tickets_sold: 18240, total_visits: 54210 });
  if (path === "public/v1/reviews/") return ok({ count: 0, next: null, previous: null, results: [] });
  if (path.match(/^public\/v1\/reviews\/event\/[^/]+\/kpis\/$/))
    return ok({ average_rating: 0, total_reviews: 0, rating_percentages: { "5_star": 0, "4_star": 0, "3_star": 0, "2_star": 0, "1_star": 0 } });
  if (path === "public/v1/platform-rules/") return ok([]);

  /* ---------- accounts ---------- */
  if (path === "accounts/token/" && method === "POST") {
    if (!input.email || !input.password)
      return fail(400, {
        ...(input.email ? {} : { email: ["This field is required."] }),
        ...(input.password ? {} : { password: ["This field is required."] }),
      });
    const email = input.email.toLowerCase();
    if (email === MOCK_UNVERIFIED_EMAIL) return fail(401, { detail: "Please verify your email address before logging in." });
    // One profile slot: signing in with the other built-in account swaps it (and drops the old one's profile edits).
    if (input.password === s.password) {
      if (email === MOCK_ORGANIZER_EMAIL && s.profile.role !== "organizer") s.profile = buildOrganizerProfile();
      else if (email === MOCK_USER.email && s.profile.role === "organizer") s.profile = buildProfile();
    }
    if (email !== s.profile.email.toLowerCase() || input.password !== s.password)
      return fail(401, { detail: "No active account found with the given credentials" });
    return ok(issueTokens(s, startSession(s)));
  }
  if (path === "accounts/token/refresh/" && method === "POST") {
    const r = input.refresh ?? "";
    if (!r.startsWith("mock-refresh-")) return fail(401, { detail: "Token is invalid", code: "token_not_valid" });
    const session = sessionOfToken(s, r, "mock-refresh-");
    if (session === null) return sessionRevoked();
    if (s.revokedRefresh.includes(r)) return fail(401, { detail: "Token is blacklisted", code: "token_not_valid" });
    s.revokedRefresh.push(r);
    // Pre-session tokens get a session on refresh so the device shows up from now on.
    return ok(issueTokens(s, session?.id ?? startSession(s)));
  }
  if (path === "accounts/logout/" && method === "POST") {
    if (input.refresh) s.revokedRefresh.push(input.refresh);
    // Logout also signs the session out, so the access token stops working at once.
    const session = sessionOfToken(s, input.refresh, "mock-refresh-") ?? tokenSession;
    if (session) s.sessions = s.sessions.filter((x) => x.id !== session.id);
    persist();
    return ok({ detail: "Successfully logged out." });
  }
  if (path === "accounts/sessions/") {
    const denied = requireAuth();
    if (denied) return denied;
    if (method === "DELETE") {
      const before = s.sessions.length;
      s.sessions = s.sessions.filter((x) => x.id === tokenSession?.id);
      persist();
      return ok({ revoked: before - s.sessions.length });
    }
    const list = [...s.sessions]
      .sort((a, b) => b.last_used_at.localeCompare(a.last_used_at))
      .map((x) => ({ ...x, is_current: x.id === tokenSession?.id }));
    return ok(list);
  }
  if ((m = path.match(/^accounts\/sessions\/([^/]+)\/$/)) && method === "DELETE") {
    const denied = requireAuth();
    if (denied) return denied;
    const id = decodeURIComponent(m[1]);
    if (!s.sessions.some((x) => x.id === id)) return fail(404, { detail: "Not found." });
    s.sessions = s.sessions.filter((x) => x.id !== id);
    persist();
    return ok(null, 204);
  }
  if (path === "accounts/register/" && method === "POST") {
    if (!input.email || !input.password)
      return fail(400, { email: ["This field is required."], password: ["This field is required."] });
    if (input.email.toLowerCase() === s.profile.email.toLowerCase()) return fail(400, { email: ["user with this email already exists."] });
    // The contract asked of the backend (docs/BACKEND_REQUIREMENTS.md §9.1): only these two, never an access role.
    if (input.role !== undefined && input.role !== "attendee" && input.role !== "organizer")
      return fail(400, { role: [`"${input.role}" is not a valid choice.`] });
    return ok({ id: "user-mock-new", email: input.email, name: input.name ?? "", phone: input.phone ?? null }, 201);
  }
  if (["accounts/password-reset/", "accounts/email-verify/resend/"].includes(path)) return ok({ detail: "Sent." });
  if (path === "accounts/password-reset/confirm/" || path === "accounts/email-verify/confirm/") {
    if (input.token !== "mock") return fail(400, { detail: "Invalid or expired token" });
    // A password reset signs out every device.
    if (path === "accounts/password-reset/confirm/") {
      s.sessions = [];
      persist();
    }
    return ok({ detail: "Done." });
  }
  if (path === "organizers/onboard/" && method === "POST") {
    const denied = requireAuth();
    if (denied) return denied;
    const name = (input.organization_name ?? "").trim();
    if (name.length < 2) return fail(400, { organization_name: ["Ensure this field has at least 2 characters."] });
    if (s.profile.role === "organizer") return fail(400, { detail: "You are already an organizer." });
    s.profile = { ...s.profile, role: "organizer" };
    persist();
    return ok({ id: "org-mock-new", organization_name: name, status: "pending" }, 201);
  }
  if (path === "accounts/me/") {
    const denied = requireAuth();
    if (denied) return denied;
    if (method === "PATCH") {
      const { name, email, phone, city, dob, timezone } = input;
      s.profile = { ...s.profile, ...Object.fromEntries(Object.entries({ name, email, phone, city, dob, timezone }).filter(([, v]) => v !== undefined)) };
      persist();
    }
    return ok(s.profile);
  }
  if (path === "accounts/password/change/" && method === "POST") {
    const denied = requireAuth();
    if (denied) return denied;
    if (input.old_password !== s.password) return fail(400, { old_password: ["Wrong password."] });
    s.password = input.new_password;
    s.profile = { ...s.profile, password_changed_at: new Date().toISOString() };
    // Signs out every session, this one too; the new pair belongs to a fresh session.
    s.sessions = [];
    return ok(issueTokens(s, startSession(s)));
  }

  /* ---------- attendee ---------- */
  if (path.startsWith("attendee/") || path === "reviews/") {
    const denied = requireAuth();
    if (denied) return denied;
  }
  if (path === "reviews/") return ok({ count: 0, next: null, previous: null, results: [] });
  if (path === "attendee/saved/") {
    if (method === "POST") {
      const e = events.find((ev) => ev.id === input.event_id);
      if (!e) return fail(400, { event_id: [`Invalid pk "${input.event_id}" - object does not exist.`] });
      if (s.saved.some((x) => x.slug === e.slug)) return fail(400, { non_field_errors: ["You have already saved this event."] });
      const item = { id: s.nextSavedId++, slug: e.slug, created_at: new Date().toISOString() };
      s.saved.unshift(item);
      persist();
      return ok(savedItem(item, e), 201);
    }
    return ok(s.saved.flatMap((x) => {
      const e = events.find((ev) => ev.slug === x.slug);
      return e ? [savedItem(x, e)] : [];
    }));
  }
  if ((m = path.match(/^attendee\/saved\/([^/]+)\/$/)) && method === "DELETE") {
    const e = events.find((ev) => ev.id === decodeURIComponent(m![1]));
    if (!e || !s.saved.some((x) => x.slug === e.slug)) return fail(404, { detail: "Not found." });
    s.saved = s.saved.filter((x) => x.slug !== e.slug);
    persist();
    return ok(null, 204);
  }
  if (path === "attendee/orders/") {
    const tab = url.searchParams.get("tab");
    if (tab && !["upcoming", "past", "cancelled", "pending"].includes(tab)) return fail(400, { tab: "Must be one of: upcoming, past, cancelled, pending." });
    const now = Date.now();
    const unpaid = (status: string) => status === "pending" || status === "reserved";
    const list = orders
      .map((o) => o.list)
      .filter((o) => {
        if (!tab) return true;
        if (tab === "pending") return unpaid(o.status);
        if (tab === "cancelled") return o.status !== "paid" && !unpaid(o.status);
        const ended = Date.parse(o.event_end_at) < now;
        return o.status === "paid" && (tab === "past" ? ended : !ended);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return ok({ count: list.length, next: null, previous: null, results: list });
  }
  if ((m = path.match(/^attendee\/orders\/([^/]+)\/release\/$/)) && method === "POST") {
    const o = orders.find((x) => x.list.order_code === decodeURIComponent(m![1]));
    if (!o) return fail(404, { detail: "No Order matches the given query." });
    if (o.detail.status === "paid") return fail(400, { detail: "Only unpaid orders can be released. This order is paid." });
    return ok({ order_code: o.list.order_code, status: "cancelled" });
  }
  if ((m = path.match(/^attendee\/orders\/([^/]+)\/(refund\/preview|refund\/status|cancel)?\/?$/))) {
    const o = orders.find((x) => x.list.order_code === decodeURIComponent(m![1]));
    if (!o) return fail(404, { detail: "Not found." });
    const action = m[2];
    if (!action) return ok(o.detail);
    const pct = o.hoursToStart > 48 ? 100 : o.hoursToStart >= 36 ? 75 : o.hoursToStart >= 24 ? 50 : 0;
    const refund = (o.ticketAmount * pct) / 100;
    if (action === "refund/preview") {
      if (!o.detail.can_cancel) return fail(400, { detail: "This order can no longer be cancelled." });
      return ok({
        hours_until_event: Math.round(o.hoursToStart),
        refund_percentage: pct,
        breakdown: { ticket_amount: o.ticketAmount.toFixed(2), convenience_fee: o.detail.convenience_fee, total_refund_amount: refund.toFixed(2) },
        policy_message: `${pct}% of the ticket amount is refunded. The convenience fee is not refunded.`,
      });
    }
    if (action === "refund/status") {
      if (o.detail.status === "paid") return fail(404, { detail: "No refund found for this order" });
      return ok({
        refund_request_id: `mock-refund-${o.list.order_code}`,
        status: "completed",
        refund_method: "razorpay",
        refund_reference: `rfnd_MOCK${o.list.order_code.replace(/\W/g, "")}`,
        refund_type: "user_cancellation",
        breakdown: { ticket_amount: o.ticketAmount.toFixed(2), total_refund_amount: o.list.refund_amount },
        total_refund_amount: o.list.refund_amount,
        created_at: o.list.refund_initiated_at,
        completed_at: o.list.refund_initiated_at,
        message: "Refund processed",
      });
    }
    if (method !== "POST") return fail(405, { detail: "Method not allowed." });
    if (!o.detail.can_cancel) return fail(400, { detail: "This order can no longer be cancelled." });
    s.cancelled.push(o.list.order_code);
    persist();
    return ok({ order_code: o.list.order_code, status: "approved", refund_percentage: pct, estimated_refund: refund.toFixed(2), message: "Refund approved." }, 201);
  }
  if ((m = path.match(/^attendee\/tickets\/([^/]+)\/$/)) && method === "GET") {
    const ticket = findTicket(orders, decodeURIComponent(m[1]).toLowerCase());
    return ticket ? ok(ticket) : fail(404, { detail: "Not found." });
  }
  if (path === "attendee/book/" || path.match(/^attendee\/orders\/[^/]+\/pay\/$/))
    return fail(400, { detail: "Booking isn't available in mock mode yet." });

  return fail(404, { detail: `Mock API has no route for ${method} /${path}` });
}

function savedItem(x: { id: number; created_at: string }, e: ApiEventDetail) {
  return {
    id: x.id,
    event: {
      id: e.id,
      title: e.title,
      slug: e.slug,
      organizer_name: e.organizer.organization_name,
      venue: e.venue.venue,
      city: e.venue.city,
      country: e.venue.country,
      tags: e.tags,
      image: e.image,
      category: e.category,
      start_at: e.start_at,
      end_at: e.end_at,
    },
    created_at: x.created_at,
    min_price: e.price,
  };
}
