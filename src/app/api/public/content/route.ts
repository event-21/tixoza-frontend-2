import { NextRequest, NextResponse } from "next/server";
import { ContentController } from "../../../../modules/blogs/controllers/content.controller";
import { ApiResponse } from "../../../../server/utils/response";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (!slug) {
      return ApiResponse.error("Missing slug parameter", { status: 400 });
    }

    return ContentController.getContentBySlug(slug, "published");
  } catch (err: any) {
    console.error("Public content GET error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}
