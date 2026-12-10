import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import * as analyticsController from "./analytics.controller.js";
import { analyticsQuerySchema } from "./analytics.validation.js";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get(
  "/overview",
  validateRequest(analyticsQuerySchema, "query"),
  analyticsController.overview,
);

export default router;
