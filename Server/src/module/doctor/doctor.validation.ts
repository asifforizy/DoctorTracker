import { z } from "zod";

const phoneRegex = /^\+?[0-9][0-9\s()-]{6,19}$/;

const phoneSchema = z
  .string()
  .trim()
  .regex(phoneRegex, "Enter a valid phone number");

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .email("Please provide a valid email address");

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const createDoctorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  specialization: z
    .string()
    .trim()
    .min(2, "Specialization is required")
    .max(80, "Specialization is too long"),
  hospital: z
    .string()
    .trim()
    .min(2, "Hospital is required")
    .max(120, "Hospital is too long"),
  phone: phoneSchema,
  email: emailSchema,
});

export const updateDoctorSchema = createDoctorSchema
  .partial()
  .extend({ isActive: z.boolean().optional() });

const isoDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Use a valid date");

export const listDoctorsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  specialization: z.string().trim().max(80).optional(),
  hospital: z.string().trim().max(120).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  sort: z.enum(["newest", "oldest", "name"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const doctorIdParamSchema = z.object({
  doctorId: objectIdSchema,
});

export const patientIdParamSchema = z.object({
  doctorId: objectIdSchema,
  patientId: objectIdSchema,
});

export const createPatientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  email: emailSchema,
  phone: phoneSchema,
  age: z.coerce.number().int().min(0).max(120).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  condition: z
    .enum([
      "general",
      "cardiac",
      "diabetes",
      "respiratory",
      "orthopedic",
      "neurological",
      "dermatology",
      "other",
    ])
    .optional(),
  notes: z.string().trim().max(500).optional(),
});

export const listPatientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateDoctorSchema = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorSchema = z.infer<typeof updateDoctorSchema>;
export type ListDoctorsQuerySchema = z.infer<typeof listDoctorsQuerySchema>;
export type CreatePatientSchema = z.infer<typeof createPatientSchema>;
