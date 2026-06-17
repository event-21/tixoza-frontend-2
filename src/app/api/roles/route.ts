import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../server/database";
import { getUserSessionFromToken } from "../../../server/security/session";
import { normalizeRolePermissions } from "../../../server/security/role-access";

async function checkAdminAuth(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Unauthenticated", status: 401, user: null };

  const user = await getUserSessionFromToken(token);
  if (!user) return { error: "Expired session", status: 401, user: null };

  // Only Admin or Super Admin can manage roles/permissions
  const isAuthorized = user.role.name === "Super Admin" || user.role.name === "Admin";
  if (!isAuthorized) return { error: "Forbidden: Admin authorization required", status: 403, user };

  return { error: null, status: 200, user };
}

// 1. GET - Fetch roles list
export async function GET(request: NextRequest) {
  try {
    const { error, status } = await checkAdminAuth(request);
    if (error) return NextResponse.json({ message: error }, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const include = searchParams.get("include");

    if (id) {
      const role = await db.findOne("Role", {
        where: { id },
        include: { permissions: include === "permissions" },
      });
      if (!role) return NextResponse.json({ message: "Role not found" }, { status: 404 });
      return NextResponse.json({ data: role });
    }

    const roles = await db.findMany("Role");
    return NextResponse.json({ data: roles });
  } catch (err) {
    console.error("Roles GET error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 2. POST - Save Permission Matrix updates
export async function POST(request: NextRequest) {
  try {
    const { error, status, user } = await checkAdminAuth(request);
    if (error) return NextResponse.json({ message: error }, { status });

    const body = await request.json();
    const { roleId, permissions } = body; // permissions = Array<{ module, action }>

    if (!roleId || !Array.isArray(permissions)) {
      return NextResponse.json({ message: "Missing roleId or permissions array" }, { status: 400 });
    }

    // 1. Fetch current role
    const role = await db.findOne("Role", { where: { id: roleId } });
    if (!role) return NextResponse.json({ message: "Role not found" }, { status: 404 });

    const currentPerms = role.permissions || [];
    const updatedRole = await db.update("Role", roleId, {
      permissions: normalizeRolePermissions(permissions),
    });

    // 4. Log telemetry audit
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "permission_change",
      module: "roles",
      oldData: JSON.stringify(currentPerms),
      newData: JSON.stringify(updatedRole.permissions || []),
      ip,
      browser,
    });

    return NextResponse.json({ success: true, count: updatedRole.permissions?.length || 0, data: updatedRole });
  } catch (err) {
    console.error("Roles POST permissions update error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
