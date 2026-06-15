import mongoose, { Schema, Document } from "mongoose";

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
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    action: { type: String, required: true },
    module: { type: String, required: true, index: true },
    oldData: { type: String },
    newData: { type: String },
    ip: { type: String },
    browser: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Activity =
  mongoose.models.Activity || mongoose.model<IActivityDocument>("Activity", ActivitySchema);
export default Activity;
