import config from "../config/index.js";
import { ApiError } from "./ApiError.js";

interface GoogleTokenInfo {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  exp?: string;
}

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

/**
 * Verifies a Google ID token (One Tap / Google Sign-In) against Google's
 * tokeninfo endpoint and makes sure it was issued for this application.
 */
export const verifyGoogleIdToken = async (
  idToken: string,
): Promise<GoogleProfile> => {
  if (!config.google_client_id) {
    throw new ApiError(500, "Google sign-in is not configured on the server");
  }

  let response: Response;

  try {
    response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
  } catch {
    throw new ApiError(502, "Could not reach Google to verify the sign-in token");
  }

  if (!response.ok) {
    throw new ApiError(401, "Invalid or expired Google sign-in token");
  }

  const data = (await response.json()) as GoogleTokenInfo;
  const emailVerified =
    data.email_verified === true || data.email_verified === "true";

  if (data.aud !== config.google_client_id) {
    throw new ApiError(401, "Google token was not issued for this application");
  }

  if (!data.email || !emailVerified) {
    throw new ApiError(401, "Google account email is not verified");
  }

  if (!data.sub) {
    throw new ApiError(401, "Google token is missing a subject identifier");
  }

  return {
    googleId: data.sub,
    email: data.email.toLowerCase(),
    name: data.name?.trim() || data.email.split("@")[0] || "User",
    ...(data.picture ? { avatarUrl: data.picture } : {}),
  };
};
