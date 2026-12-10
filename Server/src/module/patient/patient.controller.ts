import type { Request } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as patientService from "./patient.service.js";
import type {
  PatientListQuery,
  UpdatePatientInput,
} from "./patient.interface.js";

const patientIdFrom = (req: Request): string => req.params.patientId as string;

export const listPatients = catchAsync(async (req, res) => {
  const result = await patientService.listPatients(
    req.query as unknown as PatientListQuery,
  );

  sendResponse(res, {
    message: "Patients fetched successfully",
    data: result.items,
    meta: result.meta,
  });
});

export const getPatient = catchAsync(async (req, res) => {
  const patient = await patientService.getPatientById(patientIdFrom(req));

  sendResponse(res, {
    message: "Patient fetched successfully",
    data: { patient },
  });
});

export const updatePatient = catchAsync(async (req, res) => {
  const patient = await patientService.updatePatient(
    patientIdFrom(req),
    req.body as UpdatePatientInput,
  );

  sendResponse(res, {
    message: "Patient updated successfully",
    data: { patient },
  });
});

export const deletePatient = catchAsync(async (req, res) => {
  await patientService.deletePatient(patientIdFrom(req));

  sendResponse(res, { message: "Patient deleted successfully" });
});

export const conditionSummary = catchAsync(async (_req, res) => {
  const summary = await patientService.countPatientsByCondition();

  sendResponse(res, {
    message: "Patient condition summary fetched successfully",
    data: { summary },
  });
});
