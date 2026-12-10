import type { Types } from "mongoose";

export type Gender = "male" | "female" | "other";

export type PatientCondition =
  | "general"
  | "cardiac"
  | "diabetes"
  | "respiratory"
  | "orthopedic"
  | "neurological"
  | "dermatology"
  | "other";

export interface IPatient {
  doctor: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  age?: number;
  gender?: Gender;
  condition?: PatientCondition;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PublicPatient {
  id: string;
  doctorId: string;
  doctorName?: string;
  doctorSpecialization?: string;
  name: string;
  email: string;
  phone: string;
  age?: number;
  gender?: Gender;
  condition?: PatientCondition;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePatientInput {
  name: string;
  email: string;
  phone: string;
  age?: number;
  gender?: Gender;
  condition?: PatientCondition;
  notes?: string;
}

export interface UpdatePatientInput {
  name?: string;
  email?: string;
  phone?: string;
  age?: number;
  gender?: Gender;
  condition?: PatientCondition;
  notes?: string;
  doctor?: string;
}

export interface PatientListQuery {
  search?: string;
  condition?: PatientCondition;
  doctor?: string;
  gender?: Gender;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest" | "name";
  page: number;
  limit: number;
}
