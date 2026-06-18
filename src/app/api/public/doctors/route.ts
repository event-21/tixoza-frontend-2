import { DoctorController } from "../../../../modules/doctors/controllers/doctor.controller";

export async function GET() {
  return DoctorController.getPublicDoctors();
}
