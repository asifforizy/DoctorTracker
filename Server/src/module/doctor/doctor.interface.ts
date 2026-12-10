import type { Types } from "mongoose";

export interface IDoctor {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PublicDoctor {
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

export interface CreateDoctorInput {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
}

export interface DoctorListQuery {
  search?: string;
  specialization?: string;
  hospital?: string;
  /** Inclusive lower bound on the doctor's creation date. */
  from?: string;
  /** Inclusive upper bound on the doctor's creation date. */
  to?: string;
  sort?: "newest" | "oldest" | "name";
  page: number;
  limit: number;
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

export type DoctorId = string | Types.ObjectId;
