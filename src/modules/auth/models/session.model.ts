import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class SessionModel {
  static async findOne(query: any) {
    return db.findOne(SCHEMA_NAMES.SESSION, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.SESSION, data);
  }

  static async delete(id: string) {
    return db.delete(SCHEMA_NAMES.SESSION, id);
  }
}
export default SessionModel;
