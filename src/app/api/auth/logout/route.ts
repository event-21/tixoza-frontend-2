import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { verifyJwt } from "../../../../server/security/jwt";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;
    let userId = null;

    if (token) {
      const decoded = await verifyJwt(token);
      if (decoded) {
        userId = decoded.id;
        
        // Log Audit Telemetry
        const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
        const browser = request.headers.get("user-agent") || "Unknown Browser";

        await db.create("Activity", {
          userId: decoded.id,
          action: "logout",
          module: "auth",
          oldData: null,
          newData: JSON.stringify({ email: decoded.email, ip, browser }),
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
