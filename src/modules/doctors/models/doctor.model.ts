import { db } from "../../../server/database";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export class DoctorModel {
  static async findMany(query?: any) {
    return db.findMany(SCHEMA_NAMES.DOCTOR, query);
  }

  static async findOne(query: any) {
    return db.findOne(SCHEMA_NAMES.DOCTOR, query);
  }

  static async create(data: any) {
    return db.create(SCHEMA_NAMES.DOCTOR, data);
  }

  static async update(id: string, data: any) {
    return db.update(SCHEMA_NAMES.DOCTOR, id, data);
  }

  static async delete(id: string, userId?: string) {
    return db.delete(SCHEMA_NAMES.DOCTOR, id, userId);
  }

  static async count(query?: any) {
    return db.count(SCHEMA_NAMES.DOCTOR, query);
  }
}
export default DoctorModel;
