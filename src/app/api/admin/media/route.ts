import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getUserSessionFromToken } from "../../../../server/security/session";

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
    if (error) return NextResponse.json({ message: error }, { status });

    const mediaList = await db.findMany("Media", {
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: mediaList });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 2. POST - Add new media asset
export async function POST(request: NextRequest) {
  try {
    const { error, status, user } = await verifyAuth(request);
    if (error) return NextResponse.json({ message: error }, { status });

    const body = await request.json();
    const { name, url, type, size } = body;

    if (!name || !url) {
      return NextResponse.json({ message: "Filename and file contents are required" }, { status: 400 });
    }

    const newMedia = await db.create("Media", {
      name,
      url,
      type: type || "image",
      size: size || "Unknown Size",
    });

    // Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "create",
      module: "media",
      oldData: null,
      newData: JSON.stringify({ id: newMedia.id, name: newMedia.name }),
      ip,
      browser,
    });

    return NextResponse.json(newMedia, { status: 201 });
  } catch (err) {
    console.error("Media POST error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 3. DELETE - Delete media asset
export async function DELETE(request: NextRequest) {
  try {
    const { error, status, user } = await verifyAuth(request);
    if (error) return NextResponse.json({ message: error }, { status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "Missing id parameter" }, { status: 400 });
    }

    const existing = await db.findOne("Media", { where: { id } });
    if (!existing) {
      return NextResponse.json({ message: "File not found" }, { status: 404 });
    }

    await db.delete("Media", id);

    // Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "delete",
      module: "media",
      oldData: JSON.stringify({ id: existing.id, name: existing.name }),
      newData: null,
      ip,
      browser,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Media DELETE error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
