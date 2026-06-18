import { DoctorModel } from "../models/doctor.model";

export class DoctorService {
  static async getDoctors(query?: any) {
    return DoctorModel.findMany(query);
  }

  static async getDoctor(query: any) {
    return DoctorModel.findOne(query);
  }

  static async createDoctor(data: any) {
    return DoctorModel.create(data);
  }

  static async updateDoctor(id: string, data: any) {
    return DoctorModel.update(id, data);
  }

  static async deleteDoctor(id: string, userId?: string) {
    return DoctorModel.delete(id, userId);
  }

  static async getDoctorsCount(query?: any) {
    return DoctorModel.count(query);
  }
}
export default DoctorService;
