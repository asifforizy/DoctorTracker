import { Schema, model, type HydratedDocument, type Model } from "mongoose";
import type { IToken, TokenType } from "./token.interface.js";

const tokenTypes: TokenType[] = [
  "refresh",
  "email_verification",
  "password_reset",
];

const tokenSchema = new Schema<IToken>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: tokenTypes,
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    revokedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

// MongoDB removes expired token documents automatically.
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type TokenDocument = HydratedDocument<IToken>;

export const Token: Model<IToken> = model<IToken>("Token", tokenSchema);
