import type { Request } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as doctorService from "./doctor.service.js";
import * as patientService from "../patient/patient.service.js";
import type { CreatePatientInput } from "../patient/patient.interface.js";
import type { CreateDoctorInput, DoctorListQuery } from "./doctor.interface.js";

const doctorIdFrom = (req: Request): string => req.params.doctorId as string;
const patientIdFrom = (req: Request): string =>
  req.params.patientId as string;

export const createDoctor = catchAsync(async (req, res) => {
  const doctor = await doctorService.createDoctor(
    req.body as CreateDoctorInput,
  );

  sendResponse(res, {
    statusCode: 201,
    message: "Doctor created successfully",
    data: { doctor },
  });
});

export const listDoctors = catchAsync(async (req, res) => {
  const result = await doctorService.listDoctors(
    req.query as unknown as DoctorListQuery,
  );

  sendResponse(res, {
    message: "Doctors fetched successfully",
    data: result.items,
    meta: result.meta,
  });
});

export const getDoctor = catchAsync(async (req, res) => {
  const doctor = await doctorService.getDoctorById(doctorIdFrom(req));

  sendResponse(res, { message: "Doctor fetched successfully", data: { doctor } });
});

export const getSpecializations = catchAsync(async (_req, res) => {
  const specializations = await doctorService.getSpecializations();

  sendResponse(res, {
    message: "Specializations fetched successfully",
    data: { specializations },
  });
});

export const deleteDoctor = catchAsync(async (req, res) => {
  await doctorService.deleteDoctor(doctorIdFrom(req));

  sendResponse(res, { message: "Doctor and their patients were deleted" });
});

export const listDoctorPatients = catchAsync(async (req, res) => {
  const { page, limit } = req.query as { page?: number; limit?: number };

  const result = await patientService.listPatientsForDoctor(
    doctorIdFrom(req),
    page,
    limit,
  );

  sendResponse(res, {
    message: "Patients fetched successfully",
    data: result.items,
    meta: result.meta,
  });
});

export const addDoctorPatient = catchAsync(async (req, res) => {
  const patient = await patientService.addPatientToDoctor(
    doctorIdFrom(req),
    req.body as CreatePatientInput,
  );

  sendResponse(res, {
    statusCode: 201,
    message: "Patient added successfully",
    data: { patient },
  });
});

export const removeDoctorPatient = catchAsync(async (req, res) => {
  await patientService.removePatientFromDoctor(
    doctorIdFrom(req),
    patientIdFrom(req),
  );

  sendResponse(res, { message: "Patient removed from this doctor" });
});
