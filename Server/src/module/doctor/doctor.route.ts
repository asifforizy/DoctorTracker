import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import * as doctorController from "./doctor.controller.js";
import {
  createDoctorSchema,
  createPatientSchema,
  listDoctorsQuerySchema,
  listPatientsQuerySchema,
  patientIdParamSchema,
  doctorIdParamSchema,
} from "./doctor.validation.js";

const router = Router();

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many attempts, please try again later",
  },
});

/**
 * Every doctor management endpoint is admin only. `validateRequest` validates
 * the body; query and params are validated per-route below.
 */
router.use(authenticate, authorize("admin"));

const validateQuery = (schema: typeof listDoctorsQuerySchema) =>
  validateRequest(schema, "query");

const validateParams = (schema: typeof doctorIdParamSchema) =>
  validateRequest(schema, "params");

router.get(
  "/specializations",
  doctorController.getSpecializations,
);

router.post(
  "/",
  writeLimiter,
  validateRequest(createDoctorSchema),
  doctorController.createDoctor,
);

router.get(
  "/",
  validateQuery(listDoctorsQuerySchema),
  doctorController.listDoctors,
);

router.get(
  "/:doctorId",
  validateParams(doctorIdParamSchema),
  doctorController.getDoctor,
);

router.delete(
  "/:doctorId",
  validateParams(doctorIdParamSchema),
  doctorController.deleteDoctor,
);

router.get(
  "/:doctorId/patients",
  validateParams(doctorIdParamSchema),
  validateRequest(listPatientsQuerySchema, "query"),
  doctorController.listDoctorPatients,
);

router.post(
  "/:doctorId/patients",
  writeLimiter,
  validateParams(doctorIdParamSchema),
  validateRequest(createPatientSchema),
  doctorController.addDoctorPatient,
);

router.delete(
  "/:doctorId/patients/:patientId",
  writeLimiter,
  validateParams(patientIdParamSchema),
  doctorController.removeDoctorPatient,
);

export default router;
