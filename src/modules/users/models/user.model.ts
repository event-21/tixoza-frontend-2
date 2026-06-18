import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class UserModel {
  static async findMany(query?: any) {
    return db.findMany(SCHEMA_NAMES.USER, query);
  }

  static async findOne(query: any) {
    return db.findOne(SCHEMA_NAMES.USER, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.USER, data);
  }

  static async update(id: string, data: any) {
    return db.update(SCHEMA_NAMES.USER, id, data);
  }

  static async delete(id: string, userId?: string) {
    return db.delete(SCHEMA_NAMES.USER, id, userId);
  }

  static async count(query?: any) {
    return db.count(SCHEMA_NAMES.USER, query);
  }
}
export default UserModel;
