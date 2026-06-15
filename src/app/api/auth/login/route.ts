import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "../../../../server/database";
import { hashPassword } from "../../../../server/security/hash";
import { signJwt } from "../../../../server/security/jwt";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // 1. Zod Validation
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid payload input rules", errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    // 2. Fetch User
    const user = await db.findOne("User", { where: { email } });
    if (!user) {
      return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
    }

    if (user.status !== "active") {
      return NextResponse.json({ message: `Account is ${user.status}. Please contact support.` }, { status: 403 });
    }

    // 3. Verify Password
    const hashed = hashPassword(password);
    if (user.passwordHash !== hashed) {
      return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
    }

    // 4. Fetch Role & Permissions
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

    // 5. Sign JWT Access Token (expires in 15 minutes) & Refresh Token (expires in 7 days)
    const token = await signJwt(userSessionData, 15);
    const refreshToken = await signJwt({ id: user.id }, 10080);

    // 6. Set HTTP Secure Cookies
    const response = NextResponse.json({
      user: userSessionData,
      accessToken: token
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

    response.cookies.set({
      name: "refreshToken",
      value: refreshToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 604800 // 7 days
    });

    // 7. Write Audit Log
    const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    const browser = request.headers.get("user-agent") || "Unknown Browser";
    
    await db.create("Activity", {
      userId: user.id,
      action: "login",
      module: "auth",
      oldData: null,
      newData: JSON.stringify({ email: user.email, ip, browser }),
      ip,
      browser
    });

    return response;
  } catch (err: any) {
    console.error("Login API error:", err);
    return NextResponse.json(
      { message: "Internal server error occurred." },
      { status: 500 }
    );
  }
}
