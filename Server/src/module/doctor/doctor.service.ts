import type { QueryFilter, Types } from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Patient } from "../patient/patient.model.js";
import { Doctor, type DoctorDocument } from "./doctor.model.js";
import type {
  CreateDoctorInput,
  DoctorListQuery,
  IDoctor,
  PaginatedResult,
  PaginationMeta,
  PublicDoctor,
} from "./doctor.interface.js";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export const toPublicDoctor = (
  doctor: DoctorDocument,
  patientCount = 0,
): PublicDoctor => ({
  id: doctor._id.toString(),
  name: doctor.name,
  specialization: doctor.specialization,
  hospital: doctor.hospital,
  phone: doctor.phone,
  email: doctor.email,
  isActive: doctor.isActive,
  patientCount,
  createdAt: (doctor.createdAt ?? new Date()).toISOString(),
  updatedAt: (doctor.updatedAt ?? new Date()).toISOString(),
});

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildPaginationMeta = (
  page: number,
  limit: number,
  total: number,
): PaginationMeta => {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

export const normalizePaging = (
  page?: number,
  limit?: number,
): { page: number; limit: number } => ({
  page: Math.max(1, page ?? 1),
  limit: Math.min(MAX_LIMIT, Math.max(1, limit ?? DEFAULT_LIMIT)),
});

const buildListFilter = (query: DoctorListQuery): QueryFilter<IDoctor> => {
  const filter: QueryFilter<IDoctor> = {};

  if (query.search) {
    const term = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { name: term },
      { email: term },
      { hospital: term },
      { phone: term },
      { specialization: term },
    ];
  }

  if (query.specialization) {
    filter.specialization = new RegExp(
      `^${escapeRegex(query.specialization)}$`,
      "i",
    );
  }

  if (query.hospital) {
    filter.hospital = new RegExp(escapeRegex(query.hospital), "i");
  }

  if (query.from || query.to) {
    const createdAt: Record<string, Date> = {};

    if (query.from) {
      createdAt.$gte = new Date(query.from);
    }

    if (query.to) {
      const to = new Date(query.to);

      // A bare date such as 2026-01-31 should include the whole day.
      if (!query.to.includes("T")) {
        to.setHours(23, 59, 59, 999);
      }

      createdAt.$lte = to;
    }

    filter.createdAt = createdAt;
  }

  return filter;
};

const sortFor = (sort: DoctorListQuery["sort"]): Record<string, 1 | -1> => {
  switch (sort) {
    case "oldest":
      return { createdAt: 1 };
    case "name":
      return { name: 1 };
    default:
      return { createdAt: -1 };
  }
};

export const createDoctor = async (
  input: CreateDoctorInput,
): Promise<PublicDoctor> => {
  const email = input.email.trim().toLowerCase();

  const existing = await Doctor.findOne({ email });

  if (existing) {
    throw new ApiError(409, "A doctor with this email already exists");
  }

  const doctor = await Doctor.create({
    name: input.name.trim(),
    specialization: input.specialization.trim(),
    hospital: input.hospital.trim(),
    phone: input.phone.trim(),
    email,
  });

  return toPublicDoctor(doctor, 0);
};

export const listDoctors = async (
  query: DoctorListQuery,
): Promise<PaginatedResult<PublicDoctor>> => {
  const { page, limit } = normalizePaging(query.page, query.limit);
  const filter = buildListFilter(query);

  const [doctors, total] = await Promise.all([
    Doctor.find(filter)
      .sort(sortFor(query.sort))
      .skip((page - 1) * limit)
      .limit(limit),
    Doctor.countDocuments(filter),
  ]);

  const counts = await Patient.aggregate<{ _id: Types.ObjectId; count: number }>(
    [
      { $match: { doctor: { $in: doctors.map((doctor) => doctor._id) } } },
      { $group: { _id: "$doctor", count: { $sum: 1 } } },
    ],
  );

  const countByDoctor = new Map(
    counts.map((entry) => [entry._id.toString(), entry.count]),
  );

  return {
    items: doctors.map((doctor) =>
      toPublicDoctor(doctor, countByDoctor.get(doctor._id.toString()) ?? 0),
    ),
    meta: buildPaginationMeta(page, limit, total),
  };
};

export const getDoctorById = async (doctorId: string): Promise<PublicDoctor> => {
  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  const patientCount = await Patient.countDocuments({ doctor: doctor._id });

  return toPublicDoctor(doctor, patientCount);
};

export const getSpecializations = async (): Promise<string[]> =>
  (await Doctor.distinct("specialization")).sort((a: string, b: string) =>
    a.localeCompare(b),
  );

export const deleteDoctor = async (doctorId: string): Promise<void> => {
  const doctor = await Doctor.findByIdAndDelete(doctorId);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  // Removing a doctor also removes the patients that belonged to them.
  await Patient.deleteMany({ doctor: doctor._id });
};
