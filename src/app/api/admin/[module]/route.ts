import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getModuleConfig } from "../../../../core/module-registry";
import { getUserSessionFromToken } from "../../../../server/security/session";
import { normalizeRolePermissions } from "../../../../server/security/role-access";

// Helper to authenticate user and verify authorization
async function verifyAccess(request: NextRequest, moduleKey: string, action: string) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Authentication required", status: 401, user: null };

  const user = await getUserSessionFromToken(token);
  if (!user) return { error: "Invalid or expired session token", status: 401, user: null };

  // Super Admin bypasses all checks
  if (user.role.name === "Super Admin") {
    return { error: null, status: 200, user };
  }

  // Check role permissions matrix
  const permissions: Array<{ module: string; action: string }> = user.role.permissions || [];
  const hasAccess = permissions.some((p) => p.module === moduleKey && p.action === action);

  if (!hasAccess) {
    return { error: `Forbidden: Lack of ${moduleKey}.${action} authorization`, status: 403, user };
  }

  return { error: null, status: 200, user };
}

// 1. GET Handler - Dynamic list with search, sorting, pagination, and filters
export async function GET(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) {
      return NextResponse.json({ message: `Module ${module} not registered` }, { status: 404 });
    }

    // Verify Read Permission
    const { error, status } = await verifyAccess(request, module, "view");
    if (error) return NextResponse.json({ message: error }, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const search = searchParams.get("search") || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 10);
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";

    // 1. Compile Filters
    const where: any = {};

    if (id) {
      where.id = id;
    }

    // Search query mapping (multi-field search matching columns)
    if (search) {
      const searchCols = config.columns.filter((c) => c.filterable);
      if (searchCols.length > 0) {
        // Simple search logic matching first search-friendly column
        const firstCol = searchCols[0].key;
        where[firstCol] = { contains: search, mode: "insensitive" };
      }
    }

    // Extract dynamic filters e.g. ?filter_status=active -> where.status = 'active'
    searchParams.forEach((value, key) => {
      if (key.startsWith("filter_")) {
        const filterKey = key.replace("filter_", "");
        where[filterKey] = value;
      }
    });

    const skip = (page - 1) * limit;
    const include = module === "User" || module === "users" ? { role: true } : undefined;

    // 2. Query DB
    const data = await db.findMany(config.schema, {
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
      include,
    });

    const totalCount = await db.count(config.schema, { where });

    return NextResponse.json({
      data,
      totalCount,
      page,
      limit,
    });
  } catch (err: any) {
    console.error("Dynamic GET error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 2. POST Handler - Create record with validation and auditing
export async function POST(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return NextResponse.json({ message: "Module not found" }, { status: 404 });

    if (module === "roles" && Array.isArray((await request.clone().json().catch(() => null))?.permissions)) {
      const { error, status, user } = await verifyAccess(request, module, "assign");
      if (error) return NextResponse.json({ message: error }, { status });

      const body = await request.json();
      const roleId = body.roleId;
      if (!roleId) return NextResponse.json({ message: "Missing roleId" }, { status: 400 });

      const role = await db.findOne("Role", { where: { id: roleId } });
      if (!role) return NextResponse.json({ message: "Role not found" }, { status: 404 });

      const updatedRole = await db.update("Role", roleId, {
        permissions: normalizeRolePermissions(body.permissions),
      });

      const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
      const browser = request.headers.get("user-agent") || "Unknown Browser";

      await db.create("Activity", {
        userId: user?.id,
        action: "permission_change",
        module: config.key,
        oldData: JSON.stringify(role.permissions || []),
        newData: JSON.stringify(updatedRole.permissions || []),
        ip,
        browser,
      });

      return NextResponse.json({ success: true, count: updatedRole.permissions?.length || 0, data: updatedRole });
    }

    const { error, status, user } = await verifyAccess(request, module, "create");
    if (error) return NextResponse.json({ message: error }, { status });

    const body = await request.json();

    // 1. Basic validation (checking required fields)
    const errors: Record<string, string> = {};
    config.fields.forEach((f) => {
      if (f.required && (body[f.name] === undefined || body[f.name] === null || body[f.name] === "")) {
        errors[f.name] = `${f.label} is required`;
      }
    });

    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ message: "Validation failed", errors }, { status: 400 });
    }

    // 2. Create record
    const createdItem = await db.create(config.schema, body);

    // 3. Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "create",
      module: config.key,
      oldData: null,
      newData: JSON.stringify(createdItem),
      ip,
      browser,
    });

    return NextResponse.json(createdItem, { status: 201 });
  } catch (err: any) {
    console.error("Dynamic POST error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 3. PUT/PATCH Handler - Update records with auditing
export async function PUT(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return NextResponse.json({ message: "Module not found" }, { status: 404 });

    const { error, status, user } = await verifyAccess(request, module, "edit");
    if (error) return NextResponse.json({ message: error }, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ message: "Missing record id parameter" }, { status: 400 });

    const body = await request.json();

    // Fetch existing record
    const existing = await db.findOne(config.schema, { where: { id } });
    if (!existing) return NextResponse.json({ message: "Record not found" }, { status: 404 });

    // Update record
    const updated = await db.update(config.schema, id, body);

    // Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "update",
      module: config.key,
      oldData: JSON.stringify(existing),
      newData: JSON.stringify(updated),
      ip,
      browser,
    });

    return NextResponse.json(updated);
  } catch (err: any) {
    console.error("Dynamic PUT error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 4. DELETE Handler - Single/Bulk deletion
export async function DELETE(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return NextResponse.json({ message: "Module not found" }, { status: 404 });

    const { error, status, user } = await verifyAccess(request, module, "delete");
    if (error) return NextResponse.json({ message: error }, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const ids = searchParams.get("ids");

    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    if (id) {
      // Single delete
      const existing = await db.findOne(config.schema, { where: { id } });
      if (!existing) return NextResponse.json({ message: "Record not found" }, { status: 404 });

      await db.delete(config.schema, id);

      // Audit Log
      await db.create("Activity", {
        userId: user?.id,
        action: "delete",
        module: config.key,
        oldData: JSON.stringify(existing),
        newData: null,
        ip,
        browser,
      });

      return NextResponse.json({ success: true });
    }

    if (ids) {
      // Bulk delete
      const targetIds = ids.split(",").filter(Boolean);
      for (const targetId of targetIds) {
        const existing = await db.findOne(config.schema, { where: { id: targetId } });
        if (existing) {
          await db.delete(config.schema, targetId);
          await db.create("Activity", {
            userId: user?.id,
            action: "delete",
            module: config.key,
            oldData: JSON.stringify(existing),
            newData: null,
            ip,
            browser,
          });
        }
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ message: "Missing id/ids parameter" }, { status: 400 });
  } catch (err: any) {
    console.error("Dynamic DELETE error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
