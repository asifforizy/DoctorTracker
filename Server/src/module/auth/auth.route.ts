import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import * as authController from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./auth.validation.js";

const router = Router();

const createLimiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      statusCode: 429,
      message: "Too many attempts, please try again later",
    },
  });

const credentialLimiter = createLimiter(20);
const emailLimiter = createLimiter(5);
const loginLimiter = createLimiter(10);
// Verification attempts are additionally capped per account in the service.
const otpLimiter = createLimiter(10);

router.post(
  "/register",
  emailLimiter,
  validateRequest(registerSchema),
  authController.register,
);

router.post(
  "/verify-email",
  otpLimiter,
  validateRequest(verifyEmailSchema),
  authController.verifyEmail,
);

router.post(
  "/resend-verification",
  emailLimiter,
  validateRequest(resendVerificationSchema),
  authController.resendVerification,
);

router.post(
  "/login",
  loginLimiter,
  validateRequest(loginSchema),
  authController.login,
);

router.post(
  "/google",
  loginLimiter,
  validateRequest(googleLoginSchema),
  authController.googleLogin,
);

router.post(
  "/forgot-password",
  emailLimiter,
  validateRequest(forgotPasswordSchema),
  authController.forgotPassword,
);

router.post(
  "/reset-password",
  credentialLimiter,
  validateRequest(resetPasswordSchema),
  authController.resetPassword,
);

router.post(
  "/refresh-token",
  credentialLimiter,
  validateRequest(refreshTokenSchema),
  authController.refreshToken,
);

router.post("/logout", authController.logout);

router.get("/me", authenticate, authController.getMe);

router.patch(
  "/change-password",
  authenticate,
  validateRequest(changePasswordSchema),
  authController.changePassword,
);

export default router;
