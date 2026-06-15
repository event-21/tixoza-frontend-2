import mongoose, { Schema, Document } from "mongoose";

export interface IPermission {
  roleId: mongoose.Types.ObjectId;
  module: string;
  action: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPermissionDocument extends IPermission, Document {}

const PermissionSchema = new Schema<IPermissionDocument>(
  {
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true, index: true },
    module: { type: String, required: true },
    action: { type: String, required: true },
  },
  { timestamps: true }
);

PermissionSchema.index({ roleId: 1, module: 1, action: 1 }, { unique: true });

export const Permission =
  mongoose.models.Permission || mongoose.model<IPermissionDocument>("Permission", PermissionSchema);
export default Permission;
