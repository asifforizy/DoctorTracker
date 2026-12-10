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

export const patientConditionSchema = z.enum([
  "general",
  "cardiac",
  "diabetes",
  "respiratory",
  "orthopedic",
  "neurological",
  "dermatology",
  "other",
]);

export const genderSchema = z.enum(["male", "female", "other"]);

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const createPatientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  email: emailSchema,
  phone: phoneSchema,
  age: z.coerce.number().int().min(0).max(120).optional(),
  gender: genderSchema.optional(),
  condition: patientConditionSchema.optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updatePatientSchema = createPatientSchema
  .partial()
  .extend({ doctor: objectIdSchema.optional() });

const isoDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Use a valid date");

export const listPatientsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  condition: patientConditionSchema.optional(),
  gender: genderSchema.optional(),
  doctor: objectIdSchema.optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  sort: z.enum(["newest", "oldest", "name"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const patientIdParamSchema = z.object({
  patientId: objectIdSchema,
});

export type UpdatePatientSchema = z.infer<typeof updatePatientSchema>;
export type PatientListQuerySchema = z.infer<typeof listPatientsQuerySchema>;
