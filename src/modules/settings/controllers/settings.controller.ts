import { NextRequest, NextResponse } from "next/server";
import { SettingsService } from "../services/settings.service";
import { ActivityService } from "../../audit-logs/services/activity.service";
import { ApiResponse } from "../../../server/utils/response";

export class SettingsController {
  static async getSettings() {
    try {
      const settings = await SettingsService.getSettings();
      return ApiResponse.success(settings || {});
    } catch (err: any) {
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }

  static async updateSettings(request: NextRequest, body: any, adminUser: any) {
    try {
      const oldSettings = await SettingsService.getSettings();
      const updated = await SettingsService.updateSettings(body);

      // Audit Log
      const ip = (request as any).ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
      const browser = request.headers.get("user-agent") || "Unknown Browser";

      await ActivityService.logActivity({
        userId: adminUser?.id,
        action: "update",
        module: "settings",
        oldData: JSON.stringify(oldSettings || {}),
        newData: JSON.stringify(updated),
        ip,
        browser,
      });

      return ApiResponse.success(updated);
    } catch (err: any) {
      console.error("Settings POST error:", err);
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }
}
export default SettingsController;
