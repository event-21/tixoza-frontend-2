import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getUserSessionFromToken } from "../../../../server/security/session";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;
    if (!token) return NextResponse.json({ message: "Authentication required" }, { status: 401 });

    const user = await getUserSessionFromToken(token);
    if (!user) return NextResponse.json({ message: "Expired session" }, { status: 401 });

    // Check permission
    const isAuthorized =
      user.role.name === "Super Admin" ||
      (user.role.permissions || []).some((p: any) => p.module === "audit-logs" && p.action === "view");

    if (!isAuthorized) {
      return NextResponse.json({ message: "Forbidden: lack of audit-logs.view permission" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 20);

    const logs = await db.findMany("Activity", {
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ data: logs });
  } catch (err) {
    console.error("Audit Logs GET error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
