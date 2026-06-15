import mongoose, { Schema, Document } from "mongoose";

export interface IUser {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  roleId: mongoose.Types.ObjectId;
  status: string; // "active" | "inactive" | "suspended"
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    status: { type: String, required: true, default: "active" },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);
export default User;
