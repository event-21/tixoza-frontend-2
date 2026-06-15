import { NextRequest, NextResponse } from "next/server";
import { verifyJwt } from "../../../../server/security/jwt";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json({ message: "No session token available." }, { status: 401 });
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json({ message: "Token is invalid or has expired." }, { status: 401 });
    }

    // Return current session details
    return NextResponse.json({ user: decoded });
  } catch (err) {
    console.error("Session verification API error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
