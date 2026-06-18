import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IActivity {
  userId?: mongoose.Types.ObjectId;
  action: string;
  module: string;
  oldData?: string; // stringified JSON
  newData?: string; // stringified JSON
  ip?: string;
  browser?: string;
  createdAt: Date;
}

export interface IActivityDocument extends IActivity, Document {}

const ActivitySchema = new Schema<IActivityDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, index: true },
    action: { type: String, required: true },
    module: { type: String, required: true, index: true },
    oldData: { type: String },
    newData: { type: String },
    ip: { type: String },
    browser: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Indexes
ActivitySchema.index({ createdAt: -1 });
ActivitySchema.index({ userId: 1, createdAt: -1 });
ActivitySchema.index({ module: 1, createdAt: -1 });

export const Activity =
  mongoose.models[SCHEMA_NAMES.ACTIVITY] || mongoose.model<IActivityDocument>(SCHEMA_NAMES.ACTIVITY, ActivitySchema);
export default Activity;
