import { UserModel } from "../../users/models/user.model";
import { RoleModel } from "../../roles/models/role.model";
import { hashPassword } from "../../../server/security/hash";
import { signJwt, verifyJwt } from "../../../server/security/jwt";
import { toUserSessionData } from "../../../server/security/session";

export class AuthService {
  static async validateCredentials(email: string, password: string) {
    const user = await UserModel.findOne({ where: { email } });
    if (!user) return null;

    if (user.status !== "active") {
      throw new Error(`Account is ${user.status}. Please contact support.`);
    }

    const hashed = hashPassword(password);
    if (user.passwordHash !== hashed) {
      return null;
    }

    const role = await RoleModel.findOne({
      where: { id: user.roleId },
      include: { permissions: true },
    });

    const userSessionData = toUserSessionData(user, role);
    return userSessionData;
  }

  static async generateTokens(userId: string) {
    const accessToken = await signJwt({ id: userId }, 15);
    const refreshToken = await signJwt({ id: userId }, 10080);
    return { accessToken, refreshToken };
  }

  static async verifyToken(token: string) {
    return verifyJwt(token);
  }
}
export default AuthService;
