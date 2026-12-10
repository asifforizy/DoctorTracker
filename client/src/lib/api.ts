export type UserRole = "user" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export interface RegisterResult {
  user: User;
  emailSent: boolean;
}

interface ApiEnvelope<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  errors?: unknown;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001/api/v1"
).replace(/\/$/, "");

export class ApiError extends Error {
  readonly statusCode: number;
  readonly errors?: unknown;
  /** Server-side error code, e.g. EMAIL_NOT_VERIFIED. */
  readonly code?: string;

  constructor(message: string, statusCode: number, errors?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;

    if (errors && typeof errors === "object") {
      const raw = (errors as Record<string, unknown>).code;
      if (typeof raw === "string") {
        this.code = raw;
      }
    }
  }
}

/**
 * The access token stays in memory only: the httpOnly refresh cookie restores
 * the session on reload, so nothing long-lived is exposed to scripts.
 */
let accessToken: string | null = null;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  retry?: boolean;
}

const rawRequest = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> => {
  const { method = "GET", body, auth = false } = options;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getAccessToken();

  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      cache: "no-store",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the API is running and try again.",
      0,
    );
  }

  let payload: ApiEnvelope<T> | null = null;

  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message ?? `Request failed (${response.status})`,
      response.status,
      payload?.errors,
    );
  }

  return payload;
};

let refreshPromise: Promise<User | null> | null = null;

/** Restores a session from the httpOnly refresh cookie (deduplicated). */
export const refreshSession = (): Promise<User | null> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const result = await rawRequest<AuthPayload>("/auth/refresh-token", {
          method: "POST",
          body: {},
        });

        const data = result.data;

        if (!data?.accessToken || !data.user) {
          return null;
        }

        setAccessToken(data.accessToken);
        return data.user;
      } catch {
        setAccessToken(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
};

const request = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const { auth = false, retry = true } = options;

  try {
    const result = await rawRequest<T>(path, options);
    return result.data as T;
  } catch (error) {
    const expired =
      auth && retry && error instanceof ApiError && error.statusCode === 401;

    if (expired) {
      const user = await refreshSession();

      if (user) {
        const result = await rawRequest<T>(path, { ...options, retry: false });
        return result.data as T;
      }
    }

    throw error;
  }
};

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    request<RegisterResult>("/auth/register", { method: "POST", body: input }),

  verifyEmail: (input: { email: string; otp: string }) =>
    request<{ user: User }>("/auth/verify-email", {
      method: "POST",
      body: input,
    }),

  resendVerification: (email: string) =>
    request<undefined>("/auth/resend-verification", {
      method: "POST",
      body: { email },
    }),

  login: (input: { email: string; password: string }) =>
    request<AuthPayload>("/auth/login", { method: "POST", body: input }),

  loginWithGoogle: (idToken: string) =>
    request<AuthPayload>("/auth/google", {
      method: "POST",
      body: { idToken },
    }),

  logout: () => request<undefined>("/auth/logout", { method: "POST" }),

  me: () => request<{ user: User }>("/auth/me", { auth: true }),

  forgotPassword: (email: string) =>
    request<undefined>("/auth/forgot-password", {
      method: "POST",
      body: { email },
    }),

  resetPassword: (input: { token: string; password: string }) =>
    request<undefined>("/auth/reset-password", {
      method: "POST",
      body: input,
    }),
};
