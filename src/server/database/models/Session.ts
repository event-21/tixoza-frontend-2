import mongoose, { Schema, Document } from "mongoose";

export interface ISession {
  userId: mongoose.Types.ObjectId;
  sessionToken: string;
  expiresAt: Date;
  ip?: string;
  browser?: string;
  device?: string;
  createdAt: Date;
}

export interface ISessionDocument extends ISession, Document {}

const SessionSchema = new Schema<ISessionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sessionToken: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    ip: { type: String },
    browser: { type: String },
    device: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Session =
  mongoose.models.Session || mongoose.model<ISessionDocument>("Session", SessionSchema);
export default Session;
