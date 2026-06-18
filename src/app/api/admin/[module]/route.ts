import { NextRequest, NextResponse } from "next/server";
import { getModuleConfig } from "../../../../core/module-registry";
import { getUserSessionFromToken } from "../../../../server/security/session";
import { normalizeRolePermissions } from "../../../../server/security/role-access";
import { db } from "../../../../server/database";
import { ApiResponse } from "../../../../server/utils/response";

import { UserController } from "../../../../modules/users/controllers/user.controller";
import { RoleController } from "../../../../modules/roles/controllers/role.controller";
import { DoctorController } from "../../../../modules/doctors/controllers/doctor.controller";
import { ContentController } from "../../../../modules/blogs/controllers/content.controller";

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

// 1. GET Handler - Route to specific controller
export async function GET(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) {
      return ApiResponse.error(`Module ${module} not registered`, { status: 404 });
    }

    // Verify Read Permission
    const { error, status } = await verifyAccess(request, module, "view");
    if (error) return ApiResponse.error(error, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      if (module === "users") return UserController.getUser(id);
      if (module === "roles") return RoleController.getRole(id, false);
      if (module === "doctors") return DoctorController.getDoctor(id);
      if (module === "blogs") return ContentController.getContent(id);
    }

    if (module === "users") return UserController.getUsers(request);
    if (module === "roles") return RoleController.getRoles(request);
    if (module === "doctors") return DoctorController.getDoctors(request);
    if (module === "blogs") return ContentController.getContents(request);

    return ApiResponse.error(`Module controller not found`, { status: 404 });
  } catch (err: any) {
    console.error("Dynamic GET error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

// 2. POST Handler - Route to specific controller
export async function POST(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return ApiResponse.error("Module not found", { status: 404 });

    // Handle Role Permission Assignment Check
    if (module === "roles" && Array.isArray((await request.clone().json().catch(() => null))?.permissions)) {
      const { error, status, user } = await verifyAccess(request, module, "assign");
      if (error) return ApiResponse.error(error, { status });

      const body = await request.json();
      return RoleController.assignPermissions(request, body, user);
    }

    const { error, status, user } = await verifyAccess(request, module, "create");
    if (error) return ApiResponse.error(error, { status });

    const body = await request.json();

    if (module === "users") return UserController.createUser(body, user?.id);
    if (module === "roles") return RoleController.createRole(body, user?.id);
    if (module === "doctors") return DoctorController.createDoctor(body, user?.id);
    if (module === "blogs") return ContentController.createContent(body, user?.id);

    return ApiResponse.error(`Module controller not found`, { status: 404 });
  } catch (err: any) {
    console.error("Dynamic POST error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

// 3. PUT/PATCH Handler - Route to specific controller
export async function PUT(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return ApiResponse.error("Module not found", { status: 404 });

    const { error, status, user } = await verifyAccess(request, module, "edit");
    if (error) return ApiResponse.error(error, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return ApiResponse.error("Missing record id parameter", { status: 400 });

    const body = await request.json();

    if (module === "users") return UserController.updateUser(id, body, user?.id);
    if (module === "roles") return RoleController.updateRole(id, body, user?.id);
    if (module === "doctors") return DoctorController.updateDoctor(id, body, user?.id);
    if (module === "blogs") return ContentController.updateContent(id, body, user?.id);

    return ApiResponse.error(`Module controller not found`, { status: 404 });
  } catch (err: any) {
    console.error("Dynamic PUT error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

// 4. DELETE Handler - Route to specific controller
export async function DELETE(request: NextRequest, context: { params: Promise<{ module: string }> }) {
  try {
    const { module } = await context.params;
    const config = getModuleConfig(module);
    if (!config) return ApiResponse.error("Module not found", { status: 404 });

    const { error, status, user } = await verifyAccess(request, module, "delete");
    if (error) return ApiResponse.error(error, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const ids = searchParams.get("ids");

    if (id) {
      if (module === "users") return UserController.deleteUser(id, user?.id);
      if (module === "roles") return RoleController.deleteRole(id, user?.id);
      if (module === "doctors") return DoctorController.deleteDoctor(id, user?.id);
      if (module === "blogs") return ContentController.deleteContent(id, user?.id);
    }

    if (ids) {
      const targetIds = ids.split(",").filter(Boolean);
      for (const targetId of targetIds) {
        if (module === "users") await UserController.deleteUser(targetId, user?.id);
        if (module === "roles") await RoleController.deleteRole(targetId, user?.id);
        if (module === "doctors") await DoctorController.deleteDoctor(targetId, user?.id);
        if (module === "blogs") await ContentController.deleteContent(targetId, user?.id);
      }
      return ApiResponse.success({ success: true });
    }

    return ApiResponse.error("Missing id/ids parameter", { status: 400 });
  } catch (err: any) {
    console.error("Dynamic DELETE error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}
