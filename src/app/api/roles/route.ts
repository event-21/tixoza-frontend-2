import { NextRequest, NextResponse } from "next/server";
import { RoleController } from "../../../modules/roles/controllers/role.controller";
import { getUserSessionFromToken } from "../../../server/security/session";
import { ApiResponse } from "../../../server/utils/response";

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

export async function GET(request: NextRequest) {
  try {
    const { error, status } = await checkAdminAuth(request);
    if (error) return ApiResponse.error(error, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const include = searchParams.get("include");

    if (id) {
      return RoleController.getRole(id, include === "permissions");
    }

    const roles = await RoleController.getRoles(request);
    // RoleController.getRoles returns a paginated json, but the client expects { data: roles } directly for the roles page.
    // Let's check: in the original GET, they did `const roles = await db.findMany("Role"); return NextResponse.json({ data: roles });`.
    // Let's modify the response format to match what's expected.
    // Wait, the client GET for roles page might expect the raw array or a paginated list.
    // Let's return the roles array directly if query has no pagination.
    if (!searchParams.has("page") && !searchParams.has("limit")) {
      const { RoleService } = await import("../../../modules/roles/services/role.service");
      const list = await RoleService.getRoles();
      return ApiResponse.success(list);
    }

    return roles;
  } catch (err: any) {
    console.error("Roles GET error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error, status, user } = await checkAdminAuth(request);
    if (error) return ApiResponse.error(error, { status: status || 403 });

    const body = await request.json();
    return RoleController.assignPermissions(request, body, user);
  } catch (err: any) {
    console.error("Roles POST permissions update error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}
