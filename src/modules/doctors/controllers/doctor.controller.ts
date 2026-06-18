import { NextRequest, NextResponse } from "next/server";
import { DoctorService } from "../services/doctor.service";
import { createDoctorSchema, updateDoctorSchema } from "../validations/doctor.validation";
import { ApiResponse } from "../../../server/utils/response";

export class DoctorController {
  static async getDoctors(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.max(1, Number(searchParams.get("limit")) || 10);
    const search = searchParams.get("search") || "";

    const where: any = {};
    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    searchParams.forEach((value, key) => {
      if (key.startsWith("filter_")) {
        const filterKey = key.replace("filter_", "");
        where[filterKey] = value;
      }
    });

    const skip = (page - 1) * limit;
    const doctors = await DoctorService.getDoctors({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    });

    const totalCount = await DoctorService.getDoctorsCount({ where });

    return ApiResponse.success(doctors, {
      meta: {
        totalCount,
        page,
        limit,
      }
    });
  }

  static async getPublicDoctors() {
    try {
      const doctors = await DoctorService.getDoctors({
        where: { status: "active" },
        orderBy: { name: "asc" },
        take: 20,
      });
      return ApiResponse.success(doctors);
    } catch (err: any) {
      console.error("Public doctors GET error:", err);
      return ApiResponse.error("Internal server error", { status: 500, developerError: err });
    }
  }

  static async getDoctor(id: string) {
    const doctor = await DoctorService.getDoctor({
      where: { id },
    });
    if (!doctor) {
      return ApiResponse.error("Doctor not found", { status: 404 });
    }
    return ApiResponse.success(doctor);
  }

  static async createDoctor(body: any, adminUserId?: string) {
    const parsed = createDoctorSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error("Validation failed", {
        status: 400,
        developerError: parsed.error.format(),
      });
    }

    const payload = {
      ...parsed.data,
      createdBy: adminUserId,
      updatedBy: adminUserId,
    };

    const doctor = await DoctorService.createDoctor(payload);
    return ApiResponse.success(doctor, { status: 201 });
  }

  static async updateDoctor(id: string, body: any, adminUserId?: string) {
    const parsed = updateDoctorSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error("Validation failed", {
        status: 400,
        developerError: parsed.error.format(),
      });
    }

    const payload = {
      ...parsed.data,
      updatedBy: adminUserId,
    };

    const doctor = await DoctorService.updateDoctor(id, payload);
    return ApiResponse.success(doctor);
  }

  static async deleteDoctor(id: string, adminUserId?: string) {
    await DoctorService.deleteDoctor(id, adminUserId);
    return ApiResponse.success({ success: true });
  }
}
export default DoctorController;
