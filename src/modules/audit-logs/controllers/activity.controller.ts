import { NextRequest, NextResponse } from "next/server";
import { ActivityService } from "../services/activity.service";
import { ApiResponse } from "../../../server/utils/response";

export class ActivityController {
  static async getActivities(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 20);

    const logs = await ActivityService.getActivities({
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return ApiResponse.success(logs);
  }

  static async logActivity(data: any) {
    const log = await ActivityService.logActivity(data);
    return ApiResponse.success(log, { status: 201 });
  }
}
export default ActivityController;
