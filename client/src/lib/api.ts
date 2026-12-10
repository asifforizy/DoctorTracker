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
  meta?: PaginationMeta;
  errors?: unknown;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://doctor-tracker-woad.vercel.app/api/v1"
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

/** Builds `?a=1&b=2`, dropping empty values so the API keeps its defaults. */
export const toQuery = (params: Record<string, unknown>): string => {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    search.set(key, String(value));
  }

  const query = search.toString();

  return query ? `?${query}` : "";
};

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

/** Same as `request`, but keeps the pagination `meta` from the envelope. */
const requestList = async <T>(
  path: string,
  options: RequestOptions = { auth: true },
): Promise<PaginatedResult<T>> => {
  const { auth = true, retry = true } = options;

  try {
    const result = await rawRequest<T[]>(path, { ...options, auth });
    return {
      items: result.data ?? [],
      meta: result.meta ?? DEFAULT_META,
    };
  } catch (error) {
    const expired =
      auth && retry && error instanceof ApiError && error.statusCode === 401;

    if (expired) {
      const user = await refreshSession();

      if (user) {
        const result = await rawRequest<T[]>(path, {
          ...options,
          auth,
          retry: false,
        });

        return {
          items: result.data ?? [],
          meta: result.meta ?? DEFAULT_META,
        };
      }
    }

    throw error;
  }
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

export type DoctorCondition =
  | "general"
  | "cardiac"
  | "diabetes"
  | "respiratory"
  | "orthopedic"
  | "neurological"
  | "dermatology"
  | "other";

export type Gender = "male" | "female" | "other";

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  isActive: boolean;
  patientCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  doctorId: string;
  doctorName?: string;
  doctorSpecialization?: string;
  name: string;
  email: string;
  phone: string;
  age?: number;
  gender?: Gender;
  condition?: DoctorCondition;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorInput {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
}

export interface PatientInput {
  name: string;
  email: string;
  phone: string;
  age?: number;
  gender?: Gender;
  condition?: DoctorCondition;
  notes?: string;
}

export const doctorApi = {
  create: (input: DoctorInput) =>
    request<{ doctor: Doctor }>("/doctors", {
      method: "POST",
      auth: true,
      body: input,
    }),

  list: (params: Record<string, unknown> = {}) =>
    requestList<Doctor>(`/doctors${toQuery(params)}`),

  get: (id: string) =>
    request<{ doctor: Doctor }>(`/doctors/${id}`, { auth: true }),

  specializations: () =>
    request<{ specializations: string[] }>("/doctors/specializations", {
      auth: true,
    }),

  remove: (id: string) =>
    request<undefined>(`/doctors/${id}`, { method: "DELETE", auth: true }),

  patients: (id: string, params: Record<string, unknown> = {}) =>
    requestList<Patient>(`/doctors/${id}/patients${toQuery(params)}`),

  addPatient: (id: string, input: PatientInput) =>
    request<{ patient: Patient }>(`/doctors/${id}/patients`, {
      method: "POST",
      auth: true,
      body: input,
    }),

  removePatient: (doctorId: string, patientId: string) =>
    request<undefined>(`/doctors/${doctorId}/patients/${patientId}`, {
      method: "DELETE",
      auth: true,
    }),
};

export const patientApi = {
  list: (params: Record<string, unknown> = {}) =>
    requestList<Patient>(`/patients${toQuery(params)}`),

  get: (id: string) =>
    request<{ patient: Patient }>(`/patients/${id}`, { auth: true }),

  update: (id: string, input: Partial<PatientInput> & { doctor?: string }) =>
    request<{ patient: Patient }>(`/patients/${id}`, {
      method: "PATCH",
      auth: true,
      body: input,
    }),

  remove: (id: string) =>
    request<undefined>(`/patients/${id}`, { method: "DELETE", auth: true }),

  conditionSummary: () =>
    request<{ summary: Array<{ condition: string; count: number }> }>(
      "/patients/summary/conditions",
      { auth: true },
    ),
};

export interface AnalyticsOverview {
  totals: {
    doctors: number;
    patients: number;
    activeDoctors: number;
    specializations: number;
    averagePatientsPerDoctor: number;
    doctorsLast30Days: number;
    patientsLast30Days: number;
  };
  dailyRegistrations: Array<{ date: string; doctors: number; patients: number }>;
  topDoctors: Array<{
    doctorId: string;
    name: string;
    specialization: string;
    hospital: string;
    patientCount: number;
  }>;
  unassignedDoctors: Array<{
    doctorId: string;
    name: string;
    specialization: string;
    hospital: string;
    patientCount: number;
  }>;
  conditionBreakdown: Array<{ condition: string; count: number }>;
  genderBreakdown: Array<{ gender: string; count: number }>;
  specializationBreakdown: Array<{
    specialization: string;
    doctors: number;
    patients: number;
  }>;
  recentPatients: Array<{
    id: string;
    name: string;
    condition?: string;
    doctorName?: string;
    createdAt: string;
  }>;
  ageDistribution: Array<{ band: string; count: number }>;
  generatedAt: string;
}

export const analyticsApi = {
  overview: (params: { days?: number; top?: number } = {}) =>
    request<AnalyticsOverview>(`/analytics/overview${toQuery(params)}`, {
      auth: true,
    }),
};
