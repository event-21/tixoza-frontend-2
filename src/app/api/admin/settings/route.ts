import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getUserSessionFromToken } from "../../../../server/security/session";

async function verifyAdmin(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Authentication required", status: 401 };

  const user = await getUserSessionFromToken(token);
  if (!user || (user.role.name !== "Super Admin" && user.role.name !== "Admin")) {
    return { error: "Forbidden: Admin authorization required", status: 403 };
  }
  return { error: null, user };
}

// 1. GET - Load site settings
export async function GET(request: NextRequest) {
  try {
    const settings = await db.findOne("Settings", { where: {} });
    return NextResponse.json({ data: settings || {} });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// 2. POST - Save updated settings configuration
export async function POST(request: NextRequest) {
  try {
    const { error, user } = await verifyAdmin(request);
    if (error) return NextResponse.json({ message: error }, { status: 403 });

    const body = await request.json();
    
    // Find first record
    let settings = await db.findOne("Settings", { where: {} });
    let updated;
    
    if (settings) {
      updated = await db.update("Settings", settings.id, body);
    } else {
      updated = await db.create("Settings", { ...body, id: "site-settings-singleton" });
    }

    // Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";

    await db.create("Activity", {
      userId: user?.id,
      action: "update",
      module: "settings",
      oldData: JSON.stringify(settings || {}),
      newData: JSON.stringify(updated),
      ip,
      browser,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error("Settings POST error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
