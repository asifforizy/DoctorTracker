import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import config from "../config/index.js";
import { ApiError } from "../utils/ApiError.js";


interface ErrorWithCode extends Error {
  code?: number | string;
  keyValue?: Record<string, unknown>;
}

const getDuplicateKeyMessage = (error: ErrorWithCode): string => {
  const fields = Object.keys(error.keyValue ?? {});
  return fields.length > 0
    ? `Duplicate value for field(s): ${fields.join(", ")}`
    : "Duplicate key error";
};

export const globalErrorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let details: unknown;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    details = error.errors;
  } else if (error instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    details = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${error.path}`;
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Mongoose validation failed";
    details = Object.values(error.errors).map((issue) => issue.message);
  } else if (error instanceof Error) {
    message = error.message || message;

    const code = (error as ErrorWithCode).code;
    if (code === 11000) {
      statusCode = 409;
      message = getDuplicateKeyMessage(error as ErrorWithCode);
    } else if (error.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Authentication token has expired";
    } else if (error.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid authentication token";
    }
  }

  if (statusCode >= 500) {
    console.error("[globalErrorHandler]", error);
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(details ? { errors: details } : {}),
    ...(config.node_env !== "production" && error instanceof Error
      ? { stack: error.stack }
      : {}),
  });
};
