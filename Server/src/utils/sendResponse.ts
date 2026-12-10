import type { Response } from "express";

interface ResponseOptions<T> {
  statusCode?: number;
  success?: boolean;
  message: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export const sendResponse = <T>(
  res: Response,
  options: ResponseOptions<T>,
): Response => {
  const { statusCode = 200, success = true, message, data, meta } = options;

  return res.status(statusCode).json({
    success,
    statusCode,
    message,
    ...(data !== undefined ? { data } : {}),
    ...(meta !== undefined ? { meta } : {}),
  });
};
