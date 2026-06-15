import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../server/database";
import { verifyJwt } from "../../../server/security/jwt";

async function checkAdminAuth(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Unauthenticated", status: 401, user: null };

  const decoded = await verifyJwt(token);
  if (!decoded) return { error: "Expired session", status: 401, user: null };

  // Only Admin or Super Admin can manage roles/permissions
  const isAuthorized = decoded.role?.name === "Super Admin" || decoded.role?.name === "Admin";
  if (!isAuthorized) return { error: "Forbidden: Admin authorization required", status: 403, user: decoded };

  return { error: null, status: 200, user: decoded };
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

    // 2. Delete all existing permissions for this role
    const currentPerms = await db.findMany("Permission", { where: { roleId } });
    for (const p of currentPerms) {
      await db.delete("Permission", p.id);
    }

    // 3. Insert new permissions
    const createdPerms = [];
    for (const p of permissions) {
      const created = await db.create("Permission", {
        roleId,
        module: p.module,
        action: p.action,
      });
      createdPerms.push(created);
    }

    // 4. Log telemetry audit
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "permission_change",
      module: "roles",
      oldData: JSON.stringify(currentPerms),
      newData: JSON.stringify(createdPerms),
      ip,
      browser,
    });

    return NextResponse.json({ success: true, count: createdPerms.length });
  } catch (err) {
    console.error("Roles POST permissions update error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
