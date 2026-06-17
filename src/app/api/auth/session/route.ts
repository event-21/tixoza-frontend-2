import { NextRequest, NextResponse } from "next/server";
import { getUserSessionFromToken } from "../../../../server/security/session";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      return NextResponse.json({ message: "No session token available." }, { status: 401 });
    }

    const user = await getUserSessionFromToken(token);
    if (!user) {
      return NextResponse.json({ message: "Token is invalid or has expired." }, { status: 401 });
    }

    // Return current session details
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Session verification API error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
