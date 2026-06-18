import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getUserSessionFromToken } from "../../../../server/security/session";
import { SCHEMA_NAMES } from "../../../../server/database/schema-names";
import { ApiResponse } from "../../../../server/utils/response";

async function verifyAuth(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Authentication required", status: 401 };

  const user = await getUserSessionFromToken(token);
  if (!user) return { error: "Session expired or invalid", status: 401 };
  return { error: null, user };
}

// 1. GET - List all media assets
export async function GET(request: NextRequest) {
  try {
    const { error, status } = await verifyAuth(request);
    if (error) return ApiResponse.error(error, { status: status || 401 });

    const mediaList = await db.findMany(SCHEMA_NAMES.MEDIA, {
      orderBy: { createdAt: "desc" },
    });

    return ApiResponse.success(mediaList);
  } catch (err: any) {
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

// 2. POST - Add new media asset
export async function POST(request: NextRequest) {
  try {
    const { error, status, user } = await verifyAuth(request);
    if (error) return ApiResponse.error(error, { status: status || 401 });

    const body = await request.json();
    const { name, url, type, size } = body;

    if (!name || !url) {
      return ApiResponse.error("Filename and file contents are required", { status: 400 });
    }

    const newMedia = await db.create(SCHEMA_NAMES.MEDIA, {
      name,
      url,
      type: type || "image",
      size: size || "Unknown Size",
    });

    // Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create(SCHEMA_NAMES.ACTIVITY, {
      userId: user?.id,
      action: "create",
      module: "media",
      oldData: null,
      newData: JSON.stringify({ id: newMedia.id, name: newMedia.name }),
      ip,
      browser,
    });

    return ApiResponse.success(newMedia, { status: 201 });
  } catch (err: any) {
    console.error("Media POST error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}

// 3. DELETE - Delete media asset
export async function DELETE(request: NextRequest) {
  try {
    const { error, status, user } = await verifyAuth(request);
    if (error) return ApiResponse.error(error, { status: status || 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return ApiResponse.error("Missing id parameter", { status: 400 });
    }

    const existing = await db.findOne(SCHEMA_NAMES.MEDIA, { where: { id } });
    if (!existing) {
      return ApiResponse.error("File not found", { status: 404 });
    }

    await db.delete(SCHEMA_NAMES.MEDIA, id);

    // Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create(SCHEMA_NAMES.ACTIVITY, {
      userId: user?.id,
      action: "delete",
      module: "media",
      oldData: JSON.stringify({ id: existing.id, name: existing.name }),
      newData: null,
      ip,
      browser,
    });

    return ApiResponse.success({ success: true });
  } catch (err: any) {
    console.error("Media DELETE error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}
