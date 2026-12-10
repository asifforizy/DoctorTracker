import type { Types } from "mongoose";

export type TokenType = "refresh" | "email_verification" | "password_reset";

export interface IToken {
  user: Types.ObjectId;
  type: TokenType;
  /** SHA-256 of the token value. The raw token only exists in the email / client. */
  tokenHash: string;
  expiresAt: Date;
  /** Failed verification attempts, used to lock short numeric OTPs. */
  attempts?: number;
  revokedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
