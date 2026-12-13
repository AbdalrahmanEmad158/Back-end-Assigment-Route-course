import type { Request, Response, NextFunction } from "express";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { validate } from "../../../lib/validation/validation";
import { requireUser } from "../../../lib/auth/requireUser";
import type { AuthService } from "../service/auth.service";
import { setCookies } from "../utils/token";
import * as schemas from "../validation/auth.validation";
import { noTokenProvided } from "../errors";

@injectable()
export class AuthController {
  constructor(@inject(TOKENS.AuthService) private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.registerSchema }, req);
      await this.authService.register(body);
      res.status(201).json({ message: "user created successfully" });
    } catch (error) {
      next(error);
    }
  };

  verifyAccount = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.verifyAccountSchema }, req);
      await this.authService.verifyAccount(body);
      res.status(200).json({ success: true, message: "user verified successful" });
    } catch (error) {
      next(error);
    }
  };

  enableTwoStepVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.enableTwoStepVerificationSchema }, req);
      await this.authService.enableTwoStepVerification(body);
      res.status(200).json({ success: true, message: "Two-step verification enabled" });
    } catch (error) {
      next(error);
    }
  };

  sendVerificationOtp = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.sendOtpSchema }, req);
      await this.authService.sendVerificationOtp(body);
      res.status(200).json({ message: "new otp sent,check user email", success: true });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.loginSchema }, req);
      const tokens = await this.authService.login(body);
      if (!tokens) {
        return res.json({ message: "check your inbox, we sent OTP", success: true });
      }
      const { accessToken, refreshToken } = tokens;
      setCookies(res, accessToken, refreshToken);
      res.status(200).json({ success: true, message: "user login successful", accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  };

  verifyLoginCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.verifyLoginCodeSchema }, req);
      const { accessToken, refreshToken } = await this.authService.verifyLoginCode(body);
      setCookies(res, accessToken, refreshToken);
      res.json({ message: "login successfully", success: true, accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  };

  sendOtp = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.sendOtpSchema }, req);
      await this.authService.sendOtp(body);
      res.status(200).json({ message: "new otp sent,check user email", success: true });
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.resetPasswordSchema }, req);
      await this.authService.resetPassword(body);
      res.status(200).json({ message: "you are reset password successful", success: true });
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.changePasswordSchema }, req);
      await this.authService.changePassword(body, requireUser(req));
      res.status(200).json({ message: "Password changed successfully", success: true });
    } catch (error) {
      next(error);
    }
  };

  loginWithGoogle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { body } = validate({ body: schemas.loginWithGoogleSchema }, req);
      const { accessToken, refreshToken } = await this.authService.loginWithGoogle(body);
      setCookies(res, accessToken, refreshToken);
      res.status(200).json({ message: "you are login with google successful", success: true, accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token: unknown = req.cookies?.refresh_token || req.headers.reftoken;
      if (typeof token !== "string" || !token) throw noTokenProvided;
      const { accessToken, refreshToken } = await this.authService.refreshToken({ refreshToken: token });
      setCookies(res, accessToken, refreshToken);
      res.status(200).json({ success: true, message: "user refresh token successful", accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accessTokenDecodedData, refreshTokenDecodedData } = req;
      if (!accessTokenDecodedData || !refreshTokenDecodedData) throw noTokenProvided;
      const data = await this.authService.logout({
        accessTokenData: accessTokenDecodedData,
        refreshTokenData: refreshTokenDecodedData,
      });
      res.clearCookie("access_token");
      res.clearCookie("refresh_token");
      res.status(200).json({ success: true, message: "user logout success", data });
    } catch (error) {
      next(error);
    }
  };

  logoutFromAllDevices = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await this.authService.logoutFromAllDevices({ user: requireUser(req) });
      res.clearCookie("access_token");
      res.clearCookie("refresh_token");
      res.status(200).json({ success: true, message: "user logout from all device success", data });
    } catch (error) {
      next(error);
    }
  };
}
