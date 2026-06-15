import mongoose, { Schema, Document } from "mongoose";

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
  createdAt: Date;
  updatedAt: Date;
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
  },
  { timestamps: true }
);

export const Doctor =
  mongoose.models.Doctor || mongoose.model<IDoctorDocument>("Doctor", DoctorSchema);
export default Doctor;
