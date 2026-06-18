import { NextRequest, NextResponse } from "next/server";
import { SettingsController } from "../../../../modules/settings/controllers/settings.controller";
import { getUserSessionFromToken } from "../../../../server/security/session";
import { ApiResponse } from "../../../../server/utils/response";

async function verifyAdmin(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return { error: "Authentication required", status: 401 };

  const user = await getUserSessionFromToken(token);
  if (!user || (user.role.name !== "Super Admin" && user.role.name !== "Admin")) {
    return { error: "Forbidden: Admin authorization required", status: 403 };
  }
  return { error: null, user, status: 200 };
}

export async function GET(request: NextRequest) {
  return SettingsController.getSettings();
}

export async function POST(request: NextRequest) {
  const { error, status, user } = await verifyAdmin(request);
  if (error) return ApiResponse.error(error, { status: status || 403 });

  const body = await request.json();
  return SettingsController.updateSettings(request, body, user);
}
