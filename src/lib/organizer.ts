// Who gets which area. `role` comes from GET accounts/me/: the backend's schema lists user | organizer | admin, and the
// export also spells it "organiser" (docs/BACKEND_REQUIREMENTS.md). This only decides what to show: the backend must
// enforce every permission itself.
import type { Profile } from "@/lib/api/auth";

/* Organizer flow: lives on the website with its header and footer. */
export const ORGANIZER_DASHBOARD = "/organizer";
export const ORGANIZER_NEW_EVENT = "/organizer/events/new";
export const ORGANIZER_PROFILE = "/organizer/profile";
export type OrganizerDashboardTab = "overview" | "events" | "orders" | "payouts";
export type OrganizerEventTab = "overview" | "tickets" | "scanner" | "uploads" | "orders" | "reviews";
export type OrganizerProfileTab = "profile" | "organizer" | "settings";
export const organizerDashboardTab = (tab: OrganizerDashboardTab) => (tab === "overview" ? ORGANIZER_DASHBOARD : `${ORGANIZER_DASHBOARD}?tab=${tab}`);
export const organizerEvent = (id: string, tab?: OrganizerEventTab) =>
  `/organizer/events/${encodeURIComponent(id)}${tab && tab !== "overview" ? `?tab=${tab}` : ""}`;
export const organizerEventEdit = (id: string) => `/organizer/events/${encodeURIComponent(id)}/edit`;
export const organizerProfileTab = (tab: OrganizerProfileTab) => (tab === "profile" ? ORGANIZER_PROFILE : `${ORGANIZER_PROFILE}?tab=${tab}`);

/* Admin portal: its own top bar and footer. */
export const ADMIN_DASHBOARD = "/admin";
export const ADMIN_USERS = "/admin/users";
export const ADMIN_ORGANIZERS = "/admin/organizers";
export const ADMIN_EVENTS = "/admin/events";
export const ADMIN_EVENT_REVIEW = "/admin/events/review";
export const ADMIN_BOOKINGS = "/admin/bookings";
export const ADMIN_FINANCE = "/admin/finance";
export const ADMIN_CATEGORIES = "/admin/categories";
export const ADMIN_PROFILE = "/admin/profile";
export const ADMIN_PAYOUTS = "/admin/finance/payouts";
export const ADMIN_REFUNDS = "/admin/finance/refunds";
export const ADMIN_PLATFORM_RULES = "/admin/settings/platform-rules";

/** Kept for admin screens that still link to an organizer's event; points at the new event detail page. */
export const organizerEventManage = (id: string) => organizerEvent(id);

const ADMIN_ROLES = new Set(["admin", "super_admin", "superadmin"]);
const ORGANIZER_ROLES = new Set(["organizer", "organiser"]);

type RoleHolder = Pick<Profile, "role"> | null | undefined;

const roleOf = (profile: RoleHolder) => profile?.role?.toLowerCase() ?? "";

export const isAdmin = (profile: RoleHolder) => ADMIN_ROLES.has(roleOf(profile));
/** Organizer accounts only. Admins have no organizer profile, so they get the admin portal instead. */
export const isOrganizerOnly = (profile: RoleHolder) => ORGANIZER_ROLES.has(roleOf(profile));
/** Anyone with portal access: organizers and admins. */
export const isOrganizer = (profile: RoleHolder) => isAdmin(profile) || isOrganizerOnly(profile);
/** Where a signed-in organizer or admin lands. */
export const homeFor = (profile: RoleHolder) => (isAdmin(profile) ? ADMIN_DASHBOARD : ORGANIZER_DASHBOARD);
