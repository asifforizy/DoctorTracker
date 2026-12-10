import type { Request, Response } from "express";
import config from "../../config/index.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { clearRefreshTokenCookie, setRefreshTokenCookie } from "../../utils/cookie.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as authService from "./auth.service.js";
import type {
  AuthResult,
  ChangePasswordInput,
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from "./auth.interface.js";

const getRefreshTokenFromRequest = (req: Request): string | undefined => {
  const body = req.body as { refreshToken?: unknown };
  const bodyToken =
    typeof body?.refreshToken === "string" ? body.refreshToken : undefined;

  const cookies = (
    req as Request & { cookies?: Record<string, string | undefined> }
  ).cookies;
  const cookieToken = cookies?.[config.refresh_cookie_name];

  return bodyToken ?? cookieToken;
};

const respondWithSession = (
  res: Response,
  result: AuthResult,
  message: string,
  statusCode = 200,
): void => {
  setRefreshTokenCookie(res, result.tokens.refreshToken);

  sendResponse(res, {
    statusCode,
    message,
    data: {
      user: result.user,
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
    },
  });
};

export const register = catchAsync(async (req, res) => {
  const result = await authService.register(req.body as RegisterInput);

  sendResponse(res, {
    statusCode: 201,
    message: result.emailSent
      ? "Account created. Check your email for a 6-digit verification code"
      : "Account created, but the verification code could not be sent. Request a new code",
    data: {
      user: result.user,
      emailSent: result.emailSent,
    },
  });
});

export const verifyEmail = catchAsync(async (req, res) => {
  const result = await authService.verifyEmail(req.body as VerifyEmailInput);

  sendResponse(res, {
    message: result.alreadyVerified
      ? "Email address is already verified. You can sign in"
      : "Email verified successfully. You can now sign in",
    data: { user: result.user },
  });
});

export const resendVerification = catchAsync(async (req, res) => {
  const { email } = req.body as ForgotPasswordInput;

  await authService.resendVerificationEmail(email);

  sendResponse(res, {
    message:
      "If an unverified account exists for this email, a new verification code has been sent",
  });
});

export const login = catchAsync(async (req, res) => {
  const result = await authService.login(req.body as LoginInput);
  respondWithSession(res, result, "Signed in successfully");
});

export const googleLogin = catchAsync(async (req, res) => {
  const result = await authService.loginWithGoogle(
    req.body as GoogleLoginInput,
  );
  respondWithSession(res, result, "Signed in with Google successfully");
});

export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body as ForgotPasswordInput;

  await authService.forgotPassword(email);

  sendResponse(res, {
    message:
      "If an account exists for this email, a password reset link has been sent",
  });
});

export const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body as ResetPasswordInput);

  clearRefreshTokenCookie(res);

  sendResponse(res, {
    message:
      "Password reset successfully. Please sign in with your new password",
  });
});

export const changePassword = catchAsync(async (req, res) => {
  const userId = req.user!.id;

  await authService.changePassword(
    userId,
    req.body as ChangePasswordInput,
  );

  clearRefreshTokenCookie(res);

  sendResponse(res, {
    message: "Password changed successfully. Please sign in again",
  });
});

export const refreshToken = catchAsync(async (req, res) => {
  const token = getRefreshTokenFromRequest(req);
  const result = await authService.refreshSession(token);

  respondWithSession(res, result, "Session refreshed successfully");
});

export const logout = catchAsync(async (req, res) => {
  const token = getRefreshTokenFromRequest(req);

  await authService.logout(token);
  clearRefreshTokenCookie(res);

  sendResponse(res, { message: "Signed out successfully" });
});

export const getMe = catchAsync(async (req, res) => {
  const user = await authService.getCurrentUser(req.user!.id);

  sendResponse(res, { message: "Current user", data: { user } });
});
