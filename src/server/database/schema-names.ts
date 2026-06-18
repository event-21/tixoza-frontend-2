export const SCHEMA_NAMES = {
  USER: "User",
  ROLE: "Role",
  PERMISSION: "Permission",
  DOCTOR: "Doctor",
  CONTENT: "Content",
  ACTIVITY: "Activity",
  SESSION: "Session",
  SETTINGS: "Settings",
  MEDIA: "Media",
} as const;

export type SchemaName = typeof SCHEMA_NAMES[keyof typeof SCHEMA_NAMES];
export default SCHEMA_NAMES;
