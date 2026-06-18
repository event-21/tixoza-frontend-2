import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IDoctor {
  name: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  status: string; // "active" | "inactive"
  rating: number;
  bio?: string;
  avatar?: string;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IDoctorDocument extends IDoctor, Document {}

const DoctorSchema = new Schema<IDoctorDocument>(
  {
    name: { type: String, required: true, index: true },
    email: { type: String, required: true, unique: true, index: true },
    phone: { type: String, required: true },
    department: { type: String, required: true, index: true },
    specialization: { type: String, required: true },
    status: { type: String, required: true, default: "active" },
    rating: { type: Number, required: true, default: 5.0 },
    bio: { type: String },
    avatar: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Indexes
DoctorSchema.index({ createdAt: -1 });
DoctorSchema.index({ deletedAt: 1 });
DoctorSchema.index({ status: 1, name: 1 });
DoctorSchema.index({ department: 1, createdAt: -1 });
DoctorSchema.index({ status: 1, createdAt: -1 });

export const Doctor =
  mongoose.models[SCHEMA_NAMES.DOCTOR] || mongoose.model<IDoctorDocument>(SCHEMA_NAMES.DOCTOR, DoctorSchema);
export default Doctor;
