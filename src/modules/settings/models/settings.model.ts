import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class SettingsModel {
  static async findOne(query: any = { where: {} }) {
    return db.findOne(SCHEMA_NAMES.SETTINGS, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.SETTINGS, data);
  }

  static async update(id: string, data: any) {
    return db.update(SCHEMA_NAMES.SETTINGS, id, data);
  }
}
export default SettingsModel;
