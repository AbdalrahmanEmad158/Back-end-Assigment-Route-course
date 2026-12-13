import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "../../pkg/logger/logger";
import { AppError } from "./error";

export const globalErrorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) return next(err);
  const operational = err instanceof AppError && err.isOperational;
  const status = operational ? err.statusCode : 500;
  logger.error("Request failed", { status, correlationId: req.correlationId });
  res.status(status).json({
    success: false,
    message: operational ? err.message : "Something went wrong",
  });
};

export const invalidRouteErrorHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "URL or method is not correct" });
};
