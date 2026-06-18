import { db } from "../database";
import { SCHEMA_NAMES } from "../database/schema-names";
import { normalizeRolePermissions } from "./role-access";
import { verifyJwt } from "./jwt";

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  role: {
    id: string;
    name: string;
    permissions: Array<{
      module: string;
      action: string;
    }>;
  };
};

export function toUserSessionData(user: any, role: any): SessionUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    status: user.status,
    role: role
      ? {
          id: role.id,
          name: role.name,
          permissions: normalizeRolePermissions(role.permissions || []),
        }
      : { id: "", name: "Guest", permissions: [] },
  };
}

export async function getUserSessionById(userId: string): Promise<SessionUser | null> {
  const user = await db.findOne(SCHEMA_NAMES.USER, { where: { id: userId } });
  if (!user || user.status !== "active") return null;

  const role = await db.findOne(SCHEMA_NAMES.ROLE, {
    where: { id: user.roleId },
    include: { permissions: true },
  });

  return toUserSessionData(user, role);
}

export async function getUserSessionFromToken(token?: string): Promise<SessionUser | null> {
  if (!token) return null;

  const decoded = await verifyJwt(token);
  if (!decoded?.id) return null;

  return getUserSessionById(decoded.id);
}
