import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import * as patientController from "./patient.controller.js";
import {
  listPatientsQuerySchema,
  patientIdParamSchema,
  updatePatientSchema,
} from "./patient.validation.js";

const router = Router();

// Patient management is an admin area.
router.use(authenticate, authorize("admin"));

router.get(
  "/",
  validateRequest(listPatientsQuerySchema, "query"),
  patientController.listPatients,
);

router.get("/summary/conditions", patientController.conditionSummary);

router.get(
  "/:patientId",
  validateRequest(patientIdParamSchema, "params"),
  patientController.getPatient,
);

router.patch(
  "/:patientId",
  validateRequest(patientIdParamSchema, "params"),
  validateRequest(updatePatientSchema),
  patientController.updatePatient,
);

router.delete(
  "/:patientId",
  validateRequest(patientIdParamSchema, "params"),
  patientController.deletePatient,
);

export default router;
