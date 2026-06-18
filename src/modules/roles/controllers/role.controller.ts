import { NextRequest, NextResponse } from "next/server";
import { RoleService } from "../services/role.service";
import { ActivityService } from "../../audit-logs/services/activity.service";
import { createRoleSchema, updateRoleSchema } from "../validations/role.validation";
import { ApiResponse } from "../../../server/utils/response";

export class RoleController {
  static async getRoles(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 10);
    const search = searchParams.get("search") || "";

    const where: any = {};
    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    searchParams.forEach((value, key) => {
      if (key.startsWith("filter_")) {
        const filterKey = key.replace("filter_", "");
        where[filterKey] = value;
      }
    });

    const skip = (page - 1) * limit;
    const roles = await RoleService.getRoles({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    });

    const totalCount = await RoleService.getRolesCount({ where });

    return ApiResponse.success(roles, {
      meta: {
        totalCount,
        page,
        limit,
      }
    });
  }

  static async getRole(id: string, includePermissions = false) {
    const role = await RoleService.getRole({
      where: { id },
      include: { permissions: includePermissions, users: true },
    });
    if (!role) {
      return ApiResponse.error("Role not found", { status: 404 });
    }
    return ApiResponse.success(role);
  }

  static async createRole(body: any, adminUserId?: string) {
    const parsed = createRoleSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error("Validation failed", {
        status: 400,
        developerError: parsed.error.format(),
      });
    }

    const payload = {
      ...parsed.data,
      createdBy: adminUserId,
      updatedBy: adminUserId,
    };

    const role = await RoleService.createRole(payload);
    return ApiResponse.success(role, { status: 201 });
  }

  static async updateRole(id: string, body: any, adminUserId?: string) {
    const parsed = updateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error("Validation failed", {
        status: 400,
        developerError: parsed.error.format(),
      });
    }

    const payload = {
      ...parsed.data,
      updatedBy: adminUserId,
    };

    const role = await RoleService.updateRole(id, payload);
    return ApiResponse.success(role);
  }

  static async assignPermissions(request: NextRequest, body: any, adminUser: any) {
    const { roleId, permissions } = body;
    if (!roleId || !Array.isArray(permissions)) {
      return ApiResponse.error("Missing roleId or permissions array", { status: 400 });
    }

    const role = await RoleService.getRole({ where: { id: roleId } });
    if (!role) return ApiResponse.error("Role not found", { status: 404 });

    const currentPerms = role.permissions || [];
    const updatedRole = await RoleService.updateRole(roleId, {
      permissions,
      updatedBy: adminUser?.id,
    });

    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await ActivityService.logActivity({
      userId: adminUser?.id,
      action: "permission_change",
      module: "roles",
      oldData: JSON.stringify(currentPerms),
      newData: JSON.stringify(updatedRole.permissions || []),
      ip,
      browser,
    });

    return ApiResponse.success(updatedRole, {
      meta: {
        count: updatedRole.permissions?.length || 0
      }
    });
  }

  static async deleteRole(id: string, adminUserId?: string) {
    await RoleService.deleteRole(id, adminUserId);
    return ApiResponse.success({ success: true });
  }
}
export default RoleController;
