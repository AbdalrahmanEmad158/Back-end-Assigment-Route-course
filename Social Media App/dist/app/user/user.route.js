"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const guard_1 = require("../../lib/auth/guard");
const multer_1 = require("../../lib/media/multer");
const container_1 = __importDefault(require("../../lib/di/container"));
const tokens_1 = require("../../lib/di/tokens");
const userController = container_1.default.resolve(tokens_1.TOKENS.UserController);
exports.userRouter = (0, express_1.Router)();
exports.userRouter.patch('/upload-profile-pic', guard_1.authGuard, (0, multer_1.multerUploadSingleFile)('pp'), userController.uploadProfilePicture);
exports.userRouter.post('/get-presigned-url', guard_1.authGuard, userController.generatePreSignedUrl);
exports.userRouter.delete('/delete-profile-pic', guard_1.authGuard, userController.deleteProfilePicture);
exports.userRouter.post('/save-token', userController.getFcmToken);
exports.userRouter.post('/send-notification', userController.sendNotification);
