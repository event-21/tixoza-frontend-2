import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class RoleModel {
  static async findMany(query?: any) {
    return db.findMany(SCHEMA_NAMES.ROLE, query);
  }

  static async findOne(query: any) {
    return db.findOne(SCHEMA_NAMES.ROLE, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.ROLE, data);
  }

  static async update(id: string, data: any) {
    return db.update(SCHEMA_NAMES.ROLE, id, data);
  }

  static async delete(id: string, userId?: string) {
    return db.delete(SCHEMA_NAMES.ROLE, id, userId);
  }

  static async count(query?: any) {
    return db.count(SCHEMA_NAMES.ROLE, query);
  }

  // Permission table operations
  static async findPermissions(query?: any) {
    return db.findMany(SCHEMA_NAMES.PERMISSION, query);
  }

  static async createPermission(data: any) {
    return db.create(SCHEMA_NAMES.PERMISSION, data);
  }

  static async deletePermission(id: string, userId?: string) {
    return db.delete(SCHEMA_NAMES.PERMISSION, id, userId);
  }
}
export default RoleModel;
