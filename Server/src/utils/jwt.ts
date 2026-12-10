import { randomUUID } from "node:crypto";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import config from "../config/index.js";
import type { UserRole } from "../module/user/user.interface.js";

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: "access";
}

export interface RefreshTokenPayload extends JwtPayload {
  sub: string;
  jti: string;
  type: "refresh";
}

const sign = (
  payload: Record<string, unknown>,
  secret: string,
  expiresIn: string,
): string =>
  jwt.sign(payload, secret, {
    expiresIn: expiresIn as Exclude<SignOptions["expiresIn"], undefined>,
  });

export const signAccessToken = (user: {
  _id: { toString(): string };
  email: string;
  role: UserRole;
}): string =>
  sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      type: "access",
    },
    config.jwt_access_secret,
    config.jwt_access_expires_in,
  );

export const signRefreshToken = (userId: string): string =>
  sign(
    {
      sub: userId,
      jti: randomUUID(),
      type: "refresh",
    },
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in,
  );

const verify = (token: string, secret: string): JwtPayload | string =>
  jwt.verify(token, secret);

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const payload = verify(token, config.jwt_access_secret);

  if (
    typeof payload === "string" ||
    payload.type !== "access" ||
    typeof payload.sub !== "string"
  ) {
    throw new jwt.JsonWebTokenError("Invalid access token");
  }

  return payload as AccessTokenPayload;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const payload = verify(token, config.jwt_refresh_secret);

  if (
    typeof payload === "string" ||
    payload.type !== "refresh" ||
    typeof payload.sub !== "string"
  ) {
    throw new jwt.JsonWebTokenError("Invalid refresh token");
  }

  return payload as RefreshTokenPayload;
};
