"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePostError = exports.uploadPostImage = exports.checkPostAccess = void 0;
const multer_1 = __importDefault(require("multer"));
const error_1 = require("../../../lib/error/error");
const errors_1 = require("../errors");
const checkPostAccess = (req, res, next) => {
    if (!req.user?._id || req.user.isDeleted) {
        return next(new error_1.AppError("Authentication required", 401));
    }
    res.set("Cache-Control", "private, no-store");
    next();
};
exports.checkPostAccess = checkPostAccess;
const maxImageSize = 5 * 1024 * 1024;
const parseImage = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        files: 1,
        fileSize: maxImageSize,
        fields: 4,
        fieldSize: 4096,
    },
}).single("image");
const uploadPostImage = (req, res, next) => {
    parseImage(req, res, error => {
        if (error?.code === "LIMIT_FILE_SIZE")
            return next(errors_1.imageTooLarge);
        if (error)
            return next(errors_1.invalidImage);
        next();
    });
};
exports.uploadPostImage = uploadPostImage;
// Keep internal errors and stack traces out of post responses.
const handlePostError = (err, _req, res, next) => {
    if (res.headersSent)
        return next(err);
    const known = err instanceof error_1.AppError && err.isOperational;
    res.status(known ? err.statusCode : 500).json({
        success: false,
        message: known ? err.message : "Post request failed",
    });
};
exports.handlePostError = handlePostError;
