import { NextRequest, NextResponse } from "next/server";
import { UserService } from "../services/user.service";
import { createUserSchema, updateUserSchema } from "../validations/user.validation";
import { ApiResponse } from "../../../server/utils/response";

export class UserController {
  static async getUsers(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 10);
    const search = searchParams.get("search") || "";

    const where: any = {};
    if (search) {
      where.firstName = { contains: search, mode: "insensitive" };
    }

    searchParams.forEach((value, key) => {
      if (key.startsWith("filter_")) {
        const filterKey = key.replace("filter_", "");
        where[filterKey] = value;
      }
    });

    const skip = (page - 1) * limit;
    const users = await UserService.getUsers({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
      include: { role: true },
    });

    const totalCount = await UserService.getUsersCount({ where });

    return ApiResponse.success(users, {
      meta: {
        totalCount,
        page,
        limit,
      }
    });
  }

  static async getUser(id: string) {
    const user = await UserService.getUser({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      return ApiResponse.error("User not found", { status: 404 });
    }
    return ApiResponse.success(user);
  }

  static async createUser(body: any, adminUserId?: string) {
    const parsed = createUserSchema.safeParse(body);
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

    const user = await UserService.createUser(payload);
    return ApiResponse.success(user, { status: 201 });
  }

  static async updateUser(id: string, body: any, adminUserId?: string) {
    const parsed = updateUserSchema.safeParse(body);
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

    const user = await UserService.updateUser(id, payload);
    return ApiResponse.success(user);
  }

  static async deleteUser(id: string, adminUserId?: string) {
    await UserService.deleteUser(id, adminUserId);
    return ApiResponse.success({ success: true });
  }
}
export default UserController;
