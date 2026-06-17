import systemPermissionModules from "../database/data/system-permissions.json";

export type RolePermission = {
  module: string;
  action: string;
};

export type SystemPermissionModule = {
  module: string;
  actions: string[];
};

export const SYSTEM_PERMISSION_MODULES = systemPermissionModules as SystemPermissionModule[];

export const SYSTEM_PERMISSIONS: RolePermission[] = SYSTEM_PERMISSION_MODULES.flatMap((item) =>
  item.actions.map((action) => ({ module: item.module, action }))
);

export function normalizeRolePermissions(permissions: RolePermission[] = []): RolePermission[] {
  const allowed = new Set(SYSTEM_PERMISSIONS.map((p) => `${p.module}:${p.action}`));
  const seen = new Set<string>();

  return permissions.filter((permission) => {
    const key = `${permission.module}:${permission.action}`;
    if (!allowed.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getDefaultRolePermissions(roleNameOrId: string): RolePermission[] {
  const roleKey = roleNameOrId.toLowerCase();

  if (roleKey.includes("super") || roleKey.includes("admin")) {
    return SYSTEM_PERMISSIONS;
  }

  if (roleKey.includes("manager")) {
    return normalizeRolePermissions([
      ...SYSTEM_PERMISSION_MODULES.map((item) => ({ module: item.module, action: "view" })),
      { module: "doctors", action: "create" },
      { module: "doctors", action: "edit" },
      { module: "blogs", action: "create" },
      { module: "blogs", action: "edit" },
    ]);
  }

  return [];
}
