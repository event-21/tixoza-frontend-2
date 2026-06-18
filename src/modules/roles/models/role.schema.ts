import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IRole {
  name: string;
  description?: string;
  permissions: Array<{
    module: string;
    action: string;
  }>;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IRoleDocument extends IRole, Document {}

const RoleSchema = new Schema<IRoleDocument>(
  {
    name: { type: String, required: true, unique: true, index: true },
    description: { type: String },
    permissions: {
      type: [
        new Schema(
          {
            module: { type: String, required: true },
            action: { type: String, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    createdBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

RoleSchema.index({ createdAt: -1 });
RoleSchema.index({ deletedAt: 1 });

export const Role = mongoose.models[SCHEMA_NAMES.ROLE] || mongoose.model<IRoleDocument>(SCHEMA_NAMES.ROLE, RoleSchema);
export default Role;
