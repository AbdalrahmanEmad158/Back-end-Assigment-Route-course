"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const auth_service_1 = __importDefault(require("../service/auth.service"));
const validation_1 = __importDefault(require("../../../lib/validation/validation"));
const authDto = __importStar(require("../dto/dto.zod"));
const token_1 = require("../utils/token");
class AuthController {
    authService = auth_service_1.default;
    constructor() {
        // this.register = this.register.bind(this)
    }
    register = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.signupDto, req.body);
            const user = await this.authService.register(data);
            res.status(201).json({ message: "user created successfully", user });
        }
        catch (err) {
            next(err);
        }
    };
    verifyAccounr = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.verifyAccountDto, req.body);
            const { email, code } = data;
            const verifiedData = await this.authService.verifyAccount(email, code);
            return res.status(200).json({
                success: true,
                message: "user verified successful",
                user: verifiedData
            });
        }
        catch (error) {
            next(error);
        }
    };
    enableToStepVefication = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.enableTwoStepVerfication, req.body);
            const { email, code } = data;
            const enableTwoStepVerfication = await this.authService.enableTwoStepVerication(email, code);
            return res.status(200).json({
                success: true,
                message: "user enable Two Step Verfication successful",
                user: enableTwoStepVerfication
            });
        }
        catch (error) {
            next(error);
        }
    };
    sendOtpVerify = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.sendOtpDto, req.body);
            const { email } = data;
            await this.authService.sendOtpVerify(email);
            res.status(200).json({ message: "new otp sent,check user email", success: true });
        }
        catch (err) {
            next(err);
        }
    };
    logIn = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.loginDto, req.body);
            const { email, password } = data;
            const tokens = await this.authService.logIn(email, password);
            if (!tokens) {
                return res.json({ message: "check your inbox, we sent OTP", success: true });
            }
            console.log(tokens);
            (0, token_1.setCookies)(res, tokens.accessToken, tokens.refreshToken);
            return res.status(200).json({
                success: true,
                message: "user login successful",
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
            });
        }
        catch (error) {
            next(error);
        }
    };
    verifyCodeToLogin = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.verifyCodeToLogin, req.body);
            const { email, code } = data;
            const { accessToken, refreshToken } = await this.authService.verifyCode2StepVerification(email, code);
            (0, token_1.setCookies)(res, accessToken, refreshToken);
            res.json({ message: "login successfully", success: true,
                accessToken: accessToken, refreshToken: refreshToken
            });
        }
        catch (error) {
            next(error);
        }
    };
    sendOtp = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.sendOtpDto, req.body);
            const { email } = data;
            await this.authService.sendOtp(email);
            res.status(200).json({ message: "new otp sent,check user email", success: true });
        }
        catch (err) {
            next(err);
        }
    };
    resetPassword = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.resetPasswprdDto, req.body);
            const { email, code, newPassword } = data;
            await this.authService.resetPassword(email, code, newPassword, req.user);
            res.status(200).json({ message: "you are reset password successful", success: true });
        }
        catch (err) {
            next(err);
        }
    };
    changePassword = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.changePasswprdDto, req.body);
            const { currentPassword, newPassword, reNewPassword } = data;
            await this.authService.changePassword(currentPassword, newPassword, reNewPassword, req.user);
            res.status(200).json({ message: "you are chanhe password successful", success: true });
        }
        catch (err) {
            next(err);
        }
    };
    loginWithGoogle = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(authDto.loginWithGoogleDto, req.body);
            const { idToken } = data;
            const { accessToken, refreshToken } = await this.authService.loginWithGoogle(idToken);
            (0, token_1.setCookies)(res, accessToken, refreshToken);
            res.status(200).json({ message: "you are login with google successful", success: true, accessToken: accessToken, refreshToken: refreshToken });
        }
        catch (err) {
            next(err);
        }
    };
    refreshToken = async (req, res, next) => {
        try {
            const refreshtoken = req.cookies?.refresh_token || req.headers?.reftoken;
            const { accessToken, refreshToken } = await this.authService.refreshToken(refreshtoken);
            (0, token_1.setCookies)(res, accessToken, refreshToken);
            return res.status(200).json({
                success: true,
                message: "user refresh token successful",
                accessToken: accessToken,
                refreshToken: refreshToken,
            });
        }
        catch (error) {
            next(error);
        }
    };
    logout = async (req, res, next) => {
        try {
            const logout = await this.authService.logout(req.accessTokenDecodedData, req.refreshTokenDecodedData);
            res.clearCookie("access_token");
            res.clearCookie("refresh_token");
            res.status(200).json({
                success: true,
                message: "user logout success",
                data: logout
            });
        }
        catch (error) {
            next(error);
        }
    };
    logoutFromAllDevice = async (req, res, next) => {
        try {
            const logout = await this.authService.logoutFromAllDevice(req.accessTokenDecodedData, req.user);
            res.clearCookie("access_token");
            res.clearCookie("refresh_token");
            res.status(200).json({
                success: true,
                message: "user logout from all device success",
                data: logout
            });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new AuthController();
