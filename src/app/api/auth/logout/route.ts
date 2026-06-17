import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { getUserSessionFromToken } from "../../../../server/security/session";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (token) {
      const user = await getUserSessionFromToken(token);
      if (user) {
        // Log Audit Telemetry
        const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
        const browser = request.headers.get("user-agent") || "Unknown Browser";

        await db.create("Activity", {
          userId: user.id,
          action: "logout",
          module: "auth",
          oldData: null,
          newData: JSON.stringify({ email: user.email, ip, browser }),
          ip,
          browser
        });
      }
    }

    const response = NextResponse.json({ success: true, message: "Logged out successfully" });
    
    // Clear access cookie
    response.cookies.delete("accessToken");
    
    return response;
  } catch (err) {
    console.error("Logout API error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
