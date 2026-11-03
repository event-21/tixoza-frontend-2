// Who gets the organizer portal. `role` comes from GET accounts/me/ ("attendee" or "organizer" on the live API;
// the admin values are guesses for staff accounts and can be trimmed once the backend lists its roles).
import type { Profile } from "@/lib/api/auth";

export const ORGANIZER_DASHBOARD = "/organizer/dashboard";

const PORTAL_ROLES = new Set(["organizer", "admin", "super_admin", "superadmin"]);

export const isOrganizer = (profile: Pick<Profile, "role"> | null | undefined) =>
  !!profile && PORTAL_ROLES.has(profile.role.toLowerCase());
