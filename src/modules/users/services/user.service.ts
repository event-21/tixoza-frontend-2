import { UserModel } from "../models/user.model";
import { hashPassword } from "../../../server/security/hash";

export class UserService {
  static async getUsers(query?: any) {
    return UserModel.findMany(query);
  }

  static async getUser(query: any) {
    return UserModel.findOne(query);
  }

  static async createUser(data: any) {
    const docData = { ...data };
    if (docData.password) {
      docData.passwordHash = hashPassword(docData.password);
      delete docData.password;
    }
    return UserModel.create(docData);
  }

  static async updateUser(id: string, data: any) {
    const docData = { ...data };
    if (docData.password) {
      docData.passwordHash = hashPassword(docData.password);
      delete docData.password;
    }
    return UserModel.update(id, docData);
  }

  static async deleteUser(id: string, userId?: string) {
    return UserModel.delete(id, userId);
  }

  static async getUsersCount(query?: any) {
    return UserModel.count(query);
  }
}
export default UserService;
