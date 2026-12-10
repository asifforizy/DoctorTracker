import type { QueryFilter } from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import {
  buildPaginationMeta,
  normalizePaging,
} from "../doctor/doctor.service.js";
import { Doctor } from "../doctor/doctor.model.js";
import { Patient, type PatientDocument } from "./patient.model.js";
import type {
  CreatePatientInput,
  IPatient,
  PatientListQuery,
  PublicPatient,
  UpdatePatientInput,
} from "./patient.interface.js";
import type { PaginatedResult } from "../doctor/doctor.interface.js";

export const toPublicPatient = (
  patient: PatientDocument,
  doctor?: { name: string; specialization: string },
): PublicPatient => ({
  id: patient._id.toString(),
  doctorId: patient.doctor.toString(),
  ...(doctor ? { doctorName: doctor.name } : {}),
  ...(doctor ? { doctorSpecialization: doctor.specialization } : {}),
  name: patient.name,
  email: patient.email,
  phone: patient.phone,
  ...(patient.age !== undefined ? { age: patient.age } : {}),
  ...(patient.gender ? { gender: patient.gender } : {}),
  ...(patient.condition ? { condition: patient.condition } : {}),
  ...(patient.notes ? { notes: patient.notes } : {}),
  createdAt: (patient.createdAt ?? new Date()).toISOString(),
  updatedAt: (patient.updatedAt ?? new Date()).toISOString(),
});

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildPatientFilter = (
  query: PatientListQuery,
): QueryFilter<IPatient> => {
  const filter: QueryFilter<IPatient> = {};

  if (query.search) {
    const term = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: term }, { email: term }, { phone: term }];
  }

  if (query.condition) {
    filter.condition = query.condition;
  }

  if (query.gender) {
    filter.gender = query.gender;
  }

  if (query.doctor) {
    filter.doctor = query.doctor;
  }

  if (query.from || query.to) {
    const createdAt: Record<string, Date> = {};

    if (query.from) {
      createdAt.$gte = new Date(query.from);
    }

    if (query.to) {
      const to = new Date(query.to);

      if (!query.to.includes("T")) {
        to.setHours(23, 59, 59, 999);
      }

      createdAt.$lte = to;
    }

    filter.createdAt = createdAt;
  }

  return filter;
};

const sortFor = (sort: PatientListQuery["sort"]): Record<string, 1 | -1> => {
  switch (sort) {
    case "oldest":
      return { createdAt: 1 };
    case "name":
      return { name: 1 };
    default:
      return { createdAt: -1 };
  }
};

export const assertDoctorExists = async (doctorId: string): Promise<void> => {
  const exists = await Doctor.exists({ _id: doctorId });

  if (!exists) {
    throw new ApiError(404, "Doctor not found");
  }
};

export const listPatientsForDoctor = async (
  doctorId: string,
  page?: number,
  limit?: number,
): Promise<PaginatedResult<PublicPatient>> => {
  await assertDoctorExists(doctorId);

  const paging = normalizePaging(page, limit);

  const [patients, total] = await Promise.all([
    Patient.find({ doctor: doctorId })
      .sort({ createdAt: -1 })
      .skip((paging.page - 1) * paging.limit)
      .limit(paging.limit),
    Patient.countDocuments({ doctor: doctorId }),
  ]);

  return {
    items: patients.map((patient) => toPublicPatient(patient)),
    meta: buildPaginationMeta(paging.page, paging.limit, total),
  };
};

/** Dedicated patient page: every patient, with search, filters and paging. */
export const listPatients = async (
  query: PatientListQuery,
): Promise<PaginatedResult<PublicPatient>> => {
  const paging = normalizePaging(query.page, query.limit);
  const filter = buildPatientFilter(query);

  const [patients, total] = await Promise.all([
    Patient.find(filter)
      .sort(sortFor(query.sort))
      .skip((paging.page - 1) * paging.limit)
      .limit(paging.limit),
    Patient.countDocuments(filter),
  ]);

  const doctors = await Doctor.find({
    _id: { $in: patients.map((patient) => patient.doctor) },
  }).select("name specialization");

  const doctorById = new Map(
    doctors.map((doctor) => [doctor._id.toString(), doctor]),
  );

  return {
    items: patients.map((patient) => {
      const doctor = doctorById.get(patient.doctor.toString());

      return toPublicPatient(
        patient,
        doctor ? { name: doctor.name, specialization: doctor.specialization } : undefined,
      );
    }),
    meta: buildPaginationMeta(paging.page, paging.limit, total),
  };
};

export const getPatientById = async (
  patientId: string,
): Promise<PublicPatient> => {
  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const doctor = await Doctor.findById(patient.doctor).select(
    "name specialization",
  );

  return toPublicPatient(
    patient,
    doctor ? { name: doctor.name, specialization: doctor.specialization } : undefined,
  );
};

export const addPatientToDoctor = async (
  doctorId: string,
  input: CreatePatientInput,
): Promise<PublicPatient> => {
  await assertDoctorExists(doctorId);

  const email = input.email.trim().toLowerCase();

  const existing = await Patient.findOne({ doctor: doctorId, email });

  if (existing) {
    throw new ApiError(
      409,
      "This patient is already registered with this doctor",
    );
  }

  const patient = await Patient.create({
    doctor: doctorId,
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    ...(input.age !== undefined ? { age: input.age } : {}),
    ...(input.gender ? { gender: input.gender } : {}),
    ...(input.condition ? { condition: input.condition } : {}),
    ...(input.notes ? { notes: input.notes.trim() } : {}),
  });

  return toPublicPatient(patient);
};

export const updatePatient = async (
  patientId: string,
  input: UpdatePatientInput,
): Promise<PublicPatient> => {
  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  if (input.doctor && input.doctor !== patient.doctor.toString()) {
    await assertDoctorExists(input.doctor);

    const clash = await Patient.findOne({
      doctor: input.doctor,
      email: (input.email ?? patient.email).trim().toLowerCase(),
      _id: { $ne: patient._id },
    });

    if (clash) {
      throw new ApiError(
        409,
        "This patient is already registered with that doctor",
      );
    }

    patient.doctor = input.doctor as unknown as IPatient["doctor"];
  }

  if (input.name !== undefined) {
    patient.name = input.name.trim();
  }

  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();

    if (email !== patient.email) {
      const clash = await Patient.findOne({
        doctor: patient.doctor,
        email,
        _id: { $ne: patient._id },
      });

      if (clash) {
        throw new ApiError(
          409,
          "This patient is already registered with this doctor",
        );
      }

      patient.email = email;
    }
  }

  if (input.phone !== undefined) {
    patient.phone = input.phone.trim();
  }

  if (input.age !== undefined) {
    patient.age = input.age;
  }

  if (input.gender !== undefined) {
    patient.gender = input.gender;
  }

  if (input.condition !== undefined) {
    patient.condition = input.condition;
  }

  if (input.notes !== undefined) {
    patient.notes = input.notes.trim();
  }

  await patient.save();

  const doctor = await Doctor.findById(patient.doctor).select(
    "name specialization",
  );

  return toPublicPatient(
    patient,
    doctor ? { name: doctor.name, specialization: doctor.specialization } : undefined,
  );
};

export const deletePatient = async (patientId: string): Promise<void> => {
  const patient = await Patient.findByIdAndDelete(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }
};

export const removePatientFromDoctor = async (
  doctorId: string,
  patientId: string,
): Promise<void> => {
  const patient = await Patient.findOneAndDelete({
    _id: patientId,
    doctor: doctorId,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found for this doctor");
  }
};

export const countPatientsByCondition = async (): Promise<
  Array<{ condition: string; count: number }>
> =>
  Patient.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$condition", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]).then((rows) =>
    rows.map((row) => ({ condition: row._id ?? "general", count: row.count })),
  );
