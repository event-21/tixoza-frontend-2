import { z } from "zod";

export const createDoctorSchema = z.object({
  name: z.string().min(1, "Doctor Name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(1, "Contact Phone is required"),
  department: z.enum(["Cardiology", "Neurology", "Pediatrics", "Orthopedics", "Oncology"]),
  specialization: z.string().min(1, "Specialization Area is required"),
  rating: z.number().min(0).max(5).default(5),
  status: z.union([z.boolean(), z.string()]).transform(val => {
    if (typeof val === "boolean") return val ? "active" : "inactive";
    return val;
  }).default("active"),
  bio: z.string().optional(),
  avatar: z.string().optional(),
});

export const updateDoctorSchema = createDoctorSchema.partial();
