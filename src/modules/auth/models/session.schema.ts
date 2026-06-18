import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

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
    userId: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, required: true, index: true },
    sessionToken: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    ip: { type: String },
    browser: { type: String },
    device: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// TTL Index for automatic pruning of expired sessions
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session =
  mongoose.models[SCHEMA_NAMES.SESSION] || mongoose.model<ISessionDocument>(SCHEMA_NAMES.SESSION, SessionSchema);
export default Session;
