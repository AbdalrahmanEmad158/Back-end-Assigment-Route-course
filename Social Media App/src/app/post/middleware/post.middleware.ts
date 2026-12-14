import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../../../lib/error/error";
import { imageTooLarge, invalidImage } from "../errors";

export const checkPostAccess: RequestHandler = (req, res, next) => {
  if (!req.user?._id || req.user.isDeleted) {
    return next(new AppError("Authentication required", 401));
  }

  res.set("Cache-Control", "private, no-store");
  next();
};

const maxImageSize = 5 * 1024 * 1024;
const parseImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fileSize: maxImageSize,
    fields: 4,
    fieldSize: 4096,
  },
}).single("image");

export const uploadPostImage: RequestHandler = (req, res, next) => {
  parseImage(req, res, error => {
    if (error?.code === "LIMIT_FILE_SIZE") return next(imageTooLarge);
    if (error) return next(invalidImage);
    next();
  });
};

// Keep internal errors and stack traces out of post responses.
export const handlePostError: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);

  const known = err instanceof AppError && err.isOperational;
  res.status(known ? err.statusCode : 500).json({
    success: false,
    message: known ? err.message : "Post request failed",
  });
};
