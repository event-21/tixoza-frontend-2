import { ActivityModel } from "../models/activity.model";

export class ActivityService {
  static async getActivities(query?: any) {
    return ActivityModel.findMany(query);
  }

  static async logActivity(data: {
    userId?: string;
    action: string;
    module: string;
    oldData?: string | null;
    newData?: string | null;
    ip?: string;
    browser?: string;
  }) {
    return ActivityModel.create(data);
  }

  static async getActivitiesCount(query?: any) {
    return ActivityModel.count(query);
  }
}
export default ActivityService;
