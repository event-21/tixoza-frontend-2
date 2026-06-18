import { NextRequest, NextResponse } from "next/server";
import { ContentService } from "../services/content.service";
import { createContentSchema, updateContentSchema } from "../validations/content.validation";
import { ApiResponse } from "../../../server/utils/response";

export class ContentController {
  static async getContents(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 10);
    const search = searchParams.get("search") || "";

    const where: any = {};
    if (search) {
      where.title = { contains: search, mode: "insensitive" };
    }

    searchParams.forEach((value, key) => {
      if (key.startsWith("filter_")) {
        const filterKey = key.replace("filter_", "");
        where[filterKey] = value;
      }
    });

    const skip = (page - 1) * limit;
    const contents = await ContentService.getContents({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    });

    const totalCount = await ContentService.getContentsCount({ where });

    return ApiResponse.success(contents, {
      meta: {
        totalCount,
        page,
        limit,
      }
    });
  }

  static async getContent(id: string) {
    const content = await ContentService.getContent({
      where: { id },
    });
    if (!content) {
      return ApiResponse.error("Content not found", { status: 404 });
    }
    return ApiResponse.success(content);
  }

  static async getContentBySlug(slug: string, status?: string) {
    const where: any = { slug };
    if (status) {
      where.status = status;
    }
    const content = await ContentService.getContent({ where });
    if (!content) {
      return ApiResponse.error("Content not found", { status: 404 });
    }
    return ApiResponse.success(content);
  }

  static async createContent(body: any, adminUserId?: string) {
    const parsed = createContentSchema.safeParse(body);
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

    const content = await ContentService.createContent(payload);
    return ApiResponse.success(content, { status: 201 });
  }

  static async updateContent(id: string, body: any, adminUserId?: string) {
    const parsed = updateContentSchema.safeParse(body);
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

    const content = await ContentService.updateContent(id, payload);
    return ApiResponse.success(content);
  }

  static async deleteContent(id: string, adminUserId?: string) {
    await ContentService.deleteContent(id, adminUserId);
    return ApiResponse.success({ success: true });
  }
}
export default ContentController;
