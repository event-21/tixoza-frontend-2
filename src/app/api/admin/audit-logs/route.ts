import { NextRequest, NextResponse } from "next/server";
import { ActivityController } from "../../../../modules/audit-logs/controllers/activity.controller";
import { getUserSessionFromToken } from "../../../../server/security/session";
import { ApiResponse } from "../../../../server/utils/response";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("accessToken")?.value;
    if (!token) return ApiResponse.error("Authentication required", { status: 401 });

    const user = await getUserSessionFromToken(token);
    if (!user) return ApiResponse.error("Expired session", { status: 401 });

    const isAuthorized =
      user.role.name === "Super Admin" ||
      (user.role.permissions || []).some((p: any) => p.module === "audit-logs" && p.action === "view");

    if (!isAuthorized) {
      return ApiResponse.error("Forbidden: lack of audit-logs.view permission", { status: 403 });
    }

    return ActivityController.getActivities(request);
  } catch (err: any) {
    console.error("Audit Logs GET route error:", err);
    return ApiResponse.error("Internal server error", { status: 500, developerError: err });
  }
}
