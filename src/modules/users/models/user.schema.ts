import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IUser {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  roleId: mongoose.Types.ObjectId;
  status: string; // "active" | "inactive" | "suspended"
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IUserDocument extends IUser, Document {}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    roleId: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.ROLE, required: true, index: true },
    status: { type: String, required: true, default: "active" },
    createdBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Indexes
UserSchema.index({ createdAt: -1 });
UserSchema.index({ deletedAt: 1 });
UserSchema.index({ status: 1, createdAt: -1 });

export const User = mongoose.models[SCHEMA_NAMES.USER] || mongoose.model<IUserDocument>(SCHEMA_NAMES.USER, UserSchema);
export default User;
