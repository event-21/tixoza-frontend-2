// Who gets the organizer portal. `role` comes from GET accounts/me/. "attendee" and "organizer" are confirmed on the live
// API; the export also spells it "organiser", and the admin values are unconfirmed (docs/BACKEND_REQUIREMENTS.md).
// This only decides what to show: the backend must enforce every permission itself.
import type { Profile } from "@/lib/api/auth";

export const ORGANIZER_DASHBOARD = "/organizer/dashboard";
export const ORGANIZER_USERS = "/organizer/users";
export const ORGANIZER_DIRECTORY = "/organizer/organizers";
export const ORGANIZER_EVENTS = "/organizer/events";
export const ORGANIZER_EVENT_REVIEW = "/organizer/events/review";
export const ORGANIZER_BOOKINGS = "/organizer/bookings";
export const ORGANIZER_NEW_EVENT = "/organizer/events/new";
export const ORGANIZER_FINANCE = "/organizer/finance";
export const ORGANIZER_CATEGORIES = "/organizer/categories";
export const ORGANIZER_PROFILE = "/organizer/profile";
export const ORGANIZER_PAYOUTS = "/organizer/finance/payouts";
export const ORGANIZER_REFUNDS = "/organizer/finance/refunds";
export const ORGANIZER_PLATFORM_RULES = "/organizer/settings/platform-rules";
export const organizerEventManage = (id: string) => `/organizer/events/${encodeURIComponent(id)}/manage`;

const ADMIN_ROLES = new Set(["admin", "super_admin", "superadmin"]);
const ORGANIZER_ROLES = new Set(["organizer", "organiser"]);

type RoleHolder = Pick<Profile, "role"> | null | undefined;

const roleOf = (profile: RoleHolder) => profile?.role?.toLowerCase() ?? "";

export const isAdmin = (profile: RoleHolder) => ADMIN_ROLES.has(roleOf(profile));
export const isOrganizer = (profile: RoleHolder) => isAdmin(profile) || ORGANIZER_ROLES.has(roleOf(profile));
