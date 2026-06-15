import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";
import { verifyJwt, signJwt } from "../../../../server/security/jwt";

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get("refreshToken")?.value;

    if (!refreshToken) {
      return NextResponse.json({ message: "Refresh token missing" }, { status: 401 });
    }

    // 1. Verify Refresh Token
    const decoded = await verifyJwt(refreshToken);
    if (!decoded || !decoded.id) {
      return NextResponse.json({ message: "Invalid or expired refresh token" }, { status: 401 });
    }

    // 2. Fetch User & Role details
    const user = await db.findOne("User", { where: { id: decoded.id } });
    if (!user || user.status !== "active") {
      return NextResponse.json({ message: "User suspended or unavailable" }, { status: 401 });
    }

    const role = await db.findOne("Role", { 
      where: { id: user.roleId },
      include: { permissions: true } 
    });

    const userSessionData = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      role: role ? {
        id: role.id,
        name: role.name,
        permissions: (role.permissions || []).map((p: any) => ({
          module: p.module,
          action: p.action
        }))
      } : { id: "", name: "Guest", permissions: [] }
    };

    // 3. Issue a fresh Access Token (15 mins)
    const token = await signJwt(userSessionData, 15);

    const response = NextResponse.json({
      accessToken: token,
      user: userSessionData
    });

    response.cookies.set({
      name: "accessToken",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 900 // 15 mins
    });

    return response;
  } catch (err) {
    console.error("Token refresh API error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
