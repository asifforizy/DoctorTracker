import type { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

/**
 * Wraps an async route handler so rejected promises reach the global error
 * handler. Express 5 already forwards rejections, but keeping this explicit
 * makes the intent clear and keeps the code portable across Express versions.
 */
export const catchAsync = (handler: AsyncHandler): RequestHandler => {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
};
