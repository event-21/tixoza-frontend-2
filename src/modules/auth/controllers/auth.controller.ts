import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "../services/auth.service";
import { loginSchema } from "../validations/auth.validation";
import { ActivityService } from "../../audit-logs/services/activity.service";
import { getUserSessionById } from "../../../server/security/session";
import { ApiResponse } from "../../../server/utils/response";

export class AuthController {
  static async login(request: NextRequest) {
    try {
      const body = await request.json();
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        return ApiResponse.error("Invalid payload input rules", {
          status: 400,
          developerError: parsed.error.flatten().fieldErrors
        });
      }

      const { email, password } = parsed.data;
      let userSessionData;
      try {
        userSessionData = await AuthService.validateCredentials(email, password);
      } catch (err: any) {
        return ApiResponse.error(err.message, { status: 403, developerError: err });
      }

      if (!userSessionData) {
        return ApiResponse.error("Invalid email or password", { status: 401 });
      }

      const { accessToken, refreshToken } = await AuthService.generateTokens(userSessionData.id);

      const response = ApiResponse.success({
        user: userSessionData,
        accessToken,
      });

      response.cookies.set({
        name: "accessToken",
        value: accessToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 900,
      });

      response.cookies.set({
        name: "refreshToken",
        value: refreshToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });

      // Write Audit Log
      const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
      const browser = request.headers.get("user-agent") || "Unknown Browser";

      await ActivityService.logActivity({
        userId: userSessionData.id,
        action: "login",
        module: "auth",
        oldData: null,
        newData: JSON.stringify({ email: userSessionData.email, ip, browser }),
        ip,
        browser,
      });

      return response;
    } catch (err: any) {
      console.error("Login API error:", err);
      return ApiResponse.error("Internal server error occurred.", { status: 500, developerError: err });
    }
  }

  static async logout(request: NextRequest) {
    try {
      const token = request.cookies.get("accessToken")?.value;
      const response = ApiResponse.success({ success: true });
      response.cookies.delete("accessToken");
      response.cookies.delete("refreshToken");

      if (token) {
        const decoded = await AuthService.verifyToken(token);
        if (decoded?.id) {
          const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
          const browser = request.headers.get("user-agent") || "Unknown Browser";

          await ActivityService.logActivity({
            userId: decoded.id,
            action: "logout",
            module: "auth",
            oldData: null,
            newData: JSON.stringify({ ip, browser }),
            ip,
            browser,
          });
        }
      }

      return response;
    } catch (err: any) {
      console.error("Logout error:", err);
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }

  static async session(request: NextRequest) {
    try {
      const token = request.cookies.get("accessToken")?.value;
      if (!token) {
        return ApiResponse.error("No session token available.", { status: 401 });
      }

      const decoded = await AuthService.verifyToken(token);
      if (!decoded?.id) {
        return ApiResponse.error("Token is invalid or has expired.", { status: 401 });
      }

      const user = await getUserSessionById(decoded.id);
      if (!user) {
        return ApiResponse.error("Session user unavailable.", { status: 401 });
      }

      return ApiResponse.success({ user });
    } catch (err: any) {
      console.error("Session verification API error:", err);
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }

  static async refresh(request: NextRequest) {
    try {
      const token = request.cookies.get("refreshToken")?.value;
      if (!token) {
        return ApiResponse.error("Refresh token required", { status: 401 });
      }

      const decoded = await AuthService.verifyToken(token);
      if (!decoded?.id) {
        return ApiResponse.error("Invalid or expired refresh token", { status: 401 });
      }

      const user = await getUserSessionById(decoded.id);
      if (!user) {
        return ApiResponse.error("User not found or suspended", { status: 401 });
      }

      const { accessToken, refreshToken: newRefreshToken } = await AuthService.generateTokens(user.id);

      const response = ApiResponse.success({ user, accessToken });
      response.cookies.set({
        name: "accessToken",
        value: accessToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 900,
      });

      response.cookies.set({
        name: "refreshToken",
        value: newRefreshToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });

      return response;
    } catch (err: any) {
      console.error("Token refresh error:", err);
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }
}
export default AuthController;
