import type { CookieOptions, Response } from "express";
import config from "../config/index.js";
import { parseDurationMs } from "./time.js";

const DEFAULT_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const baseCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: config.is_production,
  sameSite: config.cookie_same_site,
  path: "/",
});

export const getRefreshTokenTtlMs = (): number =>
  parseDurationMs(config.jwt_refresh_expires_in) || DEFAULT_REFRESH_TTL_MS;

export const setRefreshTokenCookie = (
  res: Response,
  refreshToken: string,
): void => {
  res.cookie(config.refresh_cookie_name, refreshToken, {
    ...baseCookieOptions(),
    maxAge: getRefreshTokenTtlMs(),
  });
};

export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie(config.refresh_cookie_name, baseCookieOptions());
};
