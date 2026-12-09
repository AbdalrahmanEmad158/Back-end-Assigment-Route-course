"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginWithGoogleDto = exports.changePasswprdDto = exports.resetPasswprdDto = exports.sendOtpDto = exports.loginDto = exports.verifyCodeToLogin = exports.enableTwoStepVerfication = exports.verifyAccountDto = exports.signupDto = void 0;
const zod_1 = __importDefault(require("zod"));
const enums_js_1 = require("../enums/enums.js");
exports.signupDto = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    firstName: zod_1.default.string().min(3).max(30).trim(),
    lastName: zod_1.default.string().min(3).max(30).trim(),
    password: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/)
        .trim(),
    // regex phone :   /^(?=.*[A-Z])(?=.*[a-z])(?=.*[\W])(?=.*\d).{6,16}$/
    phone: zod_1.default.string().regex(/^(\+20)?01[0125][0-9]{8}$/gm).optional(),
    //regex(/^(\+20)?01[0-25][0-9]{8}$/gm)
    // provider : z.enum(["local", "google", "facebook"]).default("local"),
    gender: zod_1.default.enum(enums_js_1.genderEnums).default(0).optional(),
    dop: zod_1.default.coerce.date().optional(),
}); //.strict()
exports.verifyAccountDto = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    code: zod_1.default.string().length(6),
});
exports.enableTwoStepVerfication = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    code: zod_1.default.string().length(6),
});
exports.verifyCodeToLogin = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    code: zod_1.default.string().length(6),
});
exports.loginDto = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    password: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
    fcmToken: zod_1.default.string(),
});
exports.sendOtpDto = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
});
exports.resetPasswprdDto = zod_1.default.object({
    email: zod_1.default.email().toLowerCase().trim().min(1),
    code: zod_1.default.string().length(6),
    newPassword: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim()
});
exports.changePasswprdDto = zod_1.default.object({
    currentPassword: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
    newPassword: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim(),
    reNewPassword: zod_1.default.string().min(8).max(20).regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).trim()
}).refine((values) => values.newPassword === values.reNewPassword, {
    message: 'Passwords do not match',
    path: ["reNewPassword"]
});
exports.loginWithGoogleDto = zod_1.default.object({
    idToken: zod_1.default.string().min(1).trim(),
});
