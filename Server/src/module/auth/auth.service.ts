import bcrypt from "bcryptjs";
import config from "../../config/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  generateNumericOtp,
  generateOpaqueToken,
  hashToken,
  safeCompare,
} from "../../utils/crypto.js";
import { getRefreshTokenTtlMs } from "../../utils/cookie.js";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../../utils/email.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../utils/jwt.js";
import { verifyGoogleIdToken } from "../../utils/google.js";
import type { HydratedDocument, Types } from "mongoose";
import { Token, type TokenDocument } from "../token/token.model.js";
import type { TokenType } from "../token/token.interface.js";
import { User } from "../user/user.model.js";
import type { IUser, PublicUser } from "../user/user.interface.js";
import type {
  AuthResult,
  AuthTokens,
  ChangePasswordInput,
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from "./auth.interface.js";

const EMAIL_VERIFICATION_TTL_MS =
  config.email_verification_expires_in_minutes * 60 * 1000;
const PASSWORD_RESET_TTL_MS =
  config.password_reset_expires_in_minutes * 60 * 1000;
const OTP_MAX_ATTEMPTS = Math.max(1, config.email_verification_max_attempts);
const OTP_RESEND_COOLDOWN_MS =
  Math.max(0, config.email_verification_resend_cooldown_seconds) * 1000;

export const toPublicUser = (user: HydratedDocument<IUser>): PublicUser => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
  createdAt: (user.createdAt ?? new Date()).toISOString(),
});

const issueRefreshToken = async (
  user: HydratedDocument<IUser>,
): Promise<string> => {
  const refreshToken = signRefreshToken(user._id.toString());

  await Token.create({
    user: user._id,
    type: "refresh",
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + getRefreshTokenTtlMs()),
  });

  return refreshToken;
};

const issueTokens = async (
  user: HydratedDocument<IUser>,
): Promise<AuthTokens> => ({
  accessToken: signAccessToken(user),
  refreshToken: await issueRefreshToken(user),
});

const createOneTimeToken = async (
  user: HydratedDocument<IUser>,
  type: Exclude<TokenType, "refresh">,
  ttlMs: number,
): Promise<string> => {
  await Token.updateMany(
    { user: user._id, type, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );

  const rawToken = generateOpaqueToken();

  await Token.create({
    user: user._id,
    type,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + ttlMs),
  });

  return rawToken;
};

const findValidToken = async (
  rawToken: string,
  type: Exclude<TokenType, "refresh">,
): Promise<TokenDocument> => {
  // Consume the token atomically so it cannot be used twice concurrently.
  const record = await Token.findOneAndUpdate(
    {
      tokenHash: hashToken(rawToken),
      type,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { $set: { revokedAt: new Date() } },
    { returnDocument: "after" },
  );

  if (!record) {
    throw new ApiError(400, "This link is invalid or has expired");
  }

  return record;
};

const revokeTokens = async (
  userId: string | Types.ObjectId,
  type: TokenType,
): Promise<void> => {
  await Token.updateMany(
    { user: userId, type, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
};

/**
 * OTPs are only six digits, so the stored hash is salted with the user id.
 * That keeps hashes unique across accounts and prevents a code issued to one
 * user from matching another user's pending verification.
 */
const otpTokenHash = (
  userId: string | Types.ObjectId,
  otp: string,
): string => hashToken(`${userId.toString()}:${otp}`);

const createEmailVerificationOtp = async (
  user: HydratedDocument<IUser>,
): Promise<string> => {
  await revokeTokens(user._id, "email_verification");

  const otp = generateNumericOtp(config.email_verification_otp_length);

  await Token.create({
    user: user._id,
    type: "email_verification",
    tokenHash: otpTokenHash(user._id, otp),
    expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
    attempts: 0,
  });

  return otp;
};

export const register = async (
  input: RegisterInput,
): Promise<{ user: PublicUser; emailSent: boolean }> => {
  const email = input.email.trim().toLowerCase();

  const existing = await User.findOne({ email });

  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const password = await bcrypt.hash(input.password, config.bcrypt_salt_rounds);

  const user = await User.create({
    name: input.name.trim(),
    email,
    password,
    role: "user",
    isEmailVerified: false,
  });

  let emailSent = true;

  try {
    const otp = await createEmailVerificationOtp(user);

    await sendVerificationEmail(user, otp);
  } catch (error) {
    emailSent = false;
    console.error("[auth] Failed to send verification code", error);

    // Do not keep an unused code around: it would block an immediate resend.
    await revokeTokens(user._id, "email_verification").catch(() => undefined);
  }

  return { user: toPublicUser(user), emailSent };
};

export const verifyEmail = async (
  input: VerifyEmailInput,
): Promise<{ user: PublicUser; alreadyVerified: boolean }> => {
  const user = await User.findOne({ email: input.email.trim().toLowerCase() });

  if (!user || !user.isActive) {
    throw new ApiError(400, "That code is invalid or has expired");
  }

  if (user.isEmailVerified) {
    return { user: toPublicUser(user), alreadyVerified: true };
  }

  const record = await Token.findOne({
    user: user._id,
    type: "email_verification",
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!record) {
    throw new ApiError(
      400,
      "That code is invalid or has expired. Request a new code",
    );
  }

  if ((record.attempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    await revokeTokens(user._id, "email_verification");
    throw new ApiError(
      429,
      "Too many incorrect attempts. Request a new verification code",
    );
  }

  if (!safeCompare(record.tokenHash, otpTokenHash(user._id, input.otp))) {
    const updated = await Token.findByIdAndUpdate(
      record._id,
      { $inc: { attempts: 1 } },
      { returnDocument: "after" },
    );
    const remaining = Math.max(
      0,
      OTP_MAX_ATTEMPTS - (updated?.attempts ?? OTP_MAX_ATTEMPTS),
    );

    if (remaining === 0) {
      await revokeTokens(user._id, "email_verification");
      throw new ApiError(
        429,
        "Too many incorrect attempts. Request a new verification code",
      );
    }

    throw new ApiError(
      400,
      `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} left`,
    );
  }

  // Consume the code atomically so it cannot be used twice concurrently.
  const consumed = await Token.findOneAndUpdate(
    { _id: record._id, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );

  if (!consumed) {
    throw new ApiError(400, "That code is invalid or has expired");
  }

  user.isEmailVerified = true;
  await user.save();

  await revokeTokens(user._id, "email_verification");

  return { user: toPublicUser(user), alreadyVerified: false };
};

export const resendVerificationEmail = async (
  email: string,
): Promise<{ sent: boolean }> => {
  const user = await User.findOne({ email: email.trim().toLowerCase() });

  if (!user || !user.isActive || user.isEmailVerified) {
    return { sent: false };
  }

  if (OTP_RESEND_COOLDOWN_MS > 0) {
    const recent = await Token.exists({
      user: user._id,
      type: "email_verification",
      revokedAt: { $exists: false },
      createdAt: { $gt: new Date(Date.now() - OTP_RESEND_COOLDOWN_MS) },
    });

    // An email was just sent: skip silently instead of spamming the inbox.
    if (recent) {
      return { sent: true };
    }
  }

  const otp = await createEmailVerificationOtp(user);

  try {
    await sendVerificationEmail(user, otp);
  } catch (error) {
    console.error("[auth] Failed to resend verification code", error);
    throw new ApiError(
      502,
      "We could not send the verification code. Please try again later",
    );
  }

  return { sent: true };
};

export const login = async (input: LoginInput): Promise<AuthResult> => {
  const user = await User.findOne({
    email: input.email.trim().toLowerCase(),
  }).select("+password");

  if (!user?.password) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);

  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact support",
    );
  }

  if (!user.isEmailVerified) {
    throw new ApiError(
      403,
      "Please verify your email address before signing in",
      { code: "EMAIL_NOT_VERIFIED" },
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  return { user: toPublicUser(user), tokens: await issueTokens(user) };
};

export const loginWithGoogle = async (
  input: GoogleLoginInput,
): Promise<AuthResult> => {
  const profile = await verifyGoogleIdToken(input.idToken);

  let user = await User.findOne({
    $or: [{ googleId: profile.googleId }, { email: profile.email }],
  });

  if (!user) {
    user = await User.create({
      name: profile.name,
      email: profile.email,
      role: "user",
      isEmailVerified: true,
      googleId: profile.googleId,
      ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {}),
    });
  } else {
    if (!user.isActive) {
      throw new ApiError(
        403,
        "Your account has been deactivated. Please contact support",
      );
    }

    if (user.googleId && user.googleId !== profile.googleId) {
      throw new ApiError(
        409,
        "This email is already linked to a different Google account",
      );
    }

    user.googleId = profile.googleId;
    user.isEmailVerified = true;

    if (!user.avatarUrl && profile.avatarUrl) {
      user.avatarUrl = profile.avatarUrl;
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  return { user: toPublicUser(user), tokens: await issueTokens(user) };
};

export const forgotPassword = async (email: string): Promise<void> => {
  const user = await User.findOne({ email: email.trim().toLowerCase() });

  if (!user || !user.isActive) {
    return;
  }

  const token = await createOneTimeToken(
    user,
    "password_reset",
    PASSWORD_RESET_TTL_MS,
  );

  try {
    await sendPasswordResetEmail(user, token);
  } catch (error) {
    console.error("[auth] Failed to send password reset email", error);
  }
};

export const resetPassword = async (
  input: ResetPasswordInput,
): Promise<void> => {
  const record = await findValidToken(input.token, "password_reset");
  const user = await User.findById(record.user);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.password = await bcrypt.hash(input.password, config.bcrypt_salt_rounds);
  user.isEmailVerified = true;
  await user.save();

  await revokeTokens(user._id, "password_reset");
  await revokeTokens(user._id, "refresh");
};

export const changePassword = async (
  userId: string,
  input: ChangePasswordInput,
): Promise<void> => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.password) {
    if (!input.currentPassword) {
      throw new ApiError(400, "Current password is required");
    }

    const matches = await bcrypt.compare(input.currentPassword, user.password);

    if (!matches) {
      throw new ApiError(401, "Current password is incorrect");
    }
  }

  user.password = await bcrypt.hash(
    input.newPassword,
    config.bcrypt_salt_rounds,
  );
  await user.save();

  await revokeTokens(user._id, "refresh");
};

export const refreshSession = async (
  rawToken?: string,
): Promise<AuthResult> => {
  if (!rawToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  let userId: string;

  try {
    userId = verifyRefreshToken(rawToken).sub;
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const record = await Token.findOneAndUpdate(
    {
      tokenHash: hashToken(rawToken),
      type: "refresh",
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { $set: { revokedAt: new Date() } },
    { returnDocument: "after" },
  );

  if (!record) {
    // A valid JWT that is not stored means the token was already rotated or
    // revoked. Treat it as a possible replay and end every session.
    await revokeTokens(userId, "refresh");
    throw new ApiError(
      401,
      "Refresh token is no longer valid. Please sign in again",
    );
  }

  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new ApiError(401, "Account is not available");
  }

  return { user: toPublicUser(user), tokens: await issueTokens(user) };
};

export const logout = async (rawToken?: string): Promise<void> => {
  if (!rawToken) {
    return;
  }

  await Token.updateOne(
    {
      tokenHash: hashToken(rawToken),
      type: "refresh",
      revokedAt: { $exists: false },
    },
    { $set: { revokedAt: new Date() } },
  );
};

export const getCurrentUser = async (userId: string): Promise<PublicUser> => {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new ApiError(401, "Account is not available");
  }

  return toPublicUser(user);
};
