import type { RequestHandler } from "express";
import type { ZodType } from "zod";

type RequestPart = "body" | "query" | "params";

/**
 * Assigns a parsed value back onto the request. `req.query` is a getter in
 * Express 5, so it has to be redefined instead of assigned.
 */
const replace = (target: object, part: RequestPart, value: unknown): void => {
  if (part === "query") {
    Object.defineProperty(target, "query", {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    return;
  }

  (target as Record<RequestPart, unknown>)[part] = value;
};

/**
 * Validates and normalises part of the request against a Zod schema. Validation
 * errors are forwarded to the global handler which renders them as 400
 * responses. Unknown keys are stripped by Zod so controllers see clean input.
 */
export const validateRequest = (
  schema: ZodType,
  part: RequestPart = "body",
): RequestHandler => {
  return (req, _res, next) => {
    const source = req[part] ?? {};
    const result = schema.safeParse(source);

    if (!result.success) {
      next(result.error);
      return;
    }

    replace(req, part, result.data);
    next();
  };
};
