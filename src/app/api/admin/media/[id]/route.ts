import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../../server/database";
import { getUserSessionFromToken } from "../../../../../server/security/session";

async function verifyAuth(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Authentication required", status: 401 };

  const user = await getUserSessionFromToken(token);
  if (!user) return { error: "Session expired or invalid", status: 401 };
  return { error: null, user };
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { error, status, user } = await verifyAuth(request);
    if (error) return NextResponse.json({ message: error }, { status });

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
    console.error("Media sub-route DELETE error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
