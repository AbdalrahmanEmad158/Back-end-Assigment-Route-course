"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveTokenDto = exports.sendNotificationDto = void 0;
const zod_1 = __importDefault(require("zod"));
const mongoose_1 = require("mongoose");
exports.sendNotificationDto = zod_1.default.object({
    userId: zod_1.default.string(),
    title: zod_1.default.string(),
    body: zod_1.default.string(),
}); //.strict()
exports.saveTokenDto = zod_1.default.object({
    userId: zod_1.default.string().trim().refine((val) => {
        return mongoose_1.Types.ObjectId.isValid(val);
        //return isValidObjectId(val);
    }),
    fcmToken: zod_1.default.string(),
}); //.strict()
