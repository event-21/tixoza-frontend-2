import mongoose, { Schema, Document } from "mongoose";

export interface IRole {
  name: string;
  description?: string;
  permissions: Array<{
    module: string;
    action: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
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
  },
  { timestamps: true }
);

export const Role = mongoose.models.Role || mongoose.model<IRoleDocument>("Role", RoleSchema);
export default Role;
