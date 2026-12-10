export type UserRole = "user" | "admin";

export interface IUser {
  name: string;
  email: string;
  /** Absent for accounts created through Google sign-in. Never returned by default. */
  password?: string;
  role: UserRole;
  isEmailVerified: boolean;
  googleId?: string;
  avatarUrl?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  avatarUrl?: string;
  createdAt: string;
}
