import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IPermission {
  roleId: mongoose.Types.ObjectId;
  module: string;
  action: string;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IPermissionDocument extends IPermission, Document {}

const PermissionSchema = new Schema<IPermissionDocument>(
  {
    roleId: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.ROLE, required: true, index: true },
    module: { type: String, required: true },
    action: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PermissionSchema.index({ deletedAt: 1 });
PermissionSchema.index({ roleId: 1, module: 1, action: 1 }, { unique: true });

export const Permission =
  mongoose.models[SCHEMA_NAMES.PERMISSION] || mongoose.model<IPermissionDocument>(SCHEMA_NAMES.PERMISSION, PermissionSchema);
export default Permission;
