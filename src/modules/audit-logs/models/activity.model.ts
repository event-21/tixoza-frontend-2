import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class ActivityModel {
  static async findMany(query?: any) {
    return db.findMany(SCHEMA_NAMES.ACTIVITY, query);
  }

  static async findOne(query: any) {
    return db.findOne(SCHEMA_NAMES.ACTIVITY, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.ACTIVITY, data);
  }

  static async count(query?: any) {
    return db.count(SCHEMA_NAMES.ACTIVITY, query);
  }
}
export default ActivityModel;
