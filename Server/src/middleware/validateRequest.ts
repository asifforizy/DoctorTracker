import type { RequestHandler } from "express";
import type { ZodType } from "zod";

/**
 * Validates and normalises `req.body` against a Zod schema. Validation errors
 * are forwarded to the global handler which renders them as 400 responses.
 */
export const validateRequest = (schema: ZodType): RequestHandler => {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      next(result.error);
      return;
    }

    req.body = result.data;
    next();
  };
};
