"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const user_controller_1 = __importDefault(require("./controller/user.controller"));
const guard_1 = require("../../lib/auth/guard");
const multer_1 = require("../../lib/media/multer");
exports.userRouter = (0, express_1.Router)();
exports.userRouter.patch('/upload-profile-pic', guard_1.authGuard, (0, multer_1.multerUploadSingleFile)('pp'), user_controller_1.default.uploadProfilePicture);
exports.userRouter.post('/get-presigned-url', guard_1.authGuard, user_controller_1.default.generatePreSignedUrl);
exports.userRouter.delete('/delete-profile-pic', guard_1.authGuard, user_controller_1.default.deleteProfilePicture);
