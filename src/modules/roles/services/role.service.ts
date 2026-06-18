import { RoleModel } from "../models/role.model";
import { normalizeRolePermissions } from "../../../server/security/role-access";

export class RoleService {
  static async getRoles(query?: any) {
    return RoleModel.findMany(query);
  }

  static async getRole(query: any) {
    return RoleModel.findOne(query);
  }

  static async createRole(data: any) {
    return RoleModel.create(data);
  }

  static async updateRole(id: string, data: any) {
    const docData = { ...data };
    if (docData.permissions) {
      docData.permissions = normalizeRolePermissions(docData.permissions);
    }
    return RoleModel.update(id, docData);
  }

  static async deleteRole(id: string, userId?: string) {
    return RoleModel.delete(id, userId);
  }

  static async getRolesCount(query?: any) {
    return RoleModel.count(query);
  }
}
export default RoleService;
