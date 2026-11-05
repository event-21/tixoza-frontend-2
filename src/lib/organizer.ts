// Who gets the organizer portal. `role` comes from GET accounts/me/ ("attendee" or "organizer" on the live API;
// the admin values are guesses for staff accounts and can be trimmed once the backend lists its roles).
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

const PORTAL_ROLES = new Set(["organizer", "admin", "super_admin", "superadmin"]);

export const isOrganizer = (profile: Pick<Profile, "role"> | null | undefined) =>
  !!profile && PORTAL_ROLES.has(profile.role.toLowerCase());
