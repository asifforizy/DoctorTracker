import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

/** Generates a URL-safe, cryptographically random opaque token. */
export const generateOpaqueToken = (bytes = 32): string =>
  randomBytes(bytes).toString("hex");

/** Generates a uniformly random numeric one-time password. */
export const generateNumericOtp = (length = 6): string =>
  String(randomInt(0, 10 ** length)).padStart(length, "0");

/** One-way hash used to persist opaque tokens without storing them in plaintext. */
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const safeCompare = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
};
