import { Router } from "express";
import authController from "./controller/auth.controller";
import { authGuard} from "../../lib/auth/guard";
import { decodeRefreshMiddleWare} from "../../lib/auth/decodeRefreshToken";
import { invalidateCache } from "../../lib/cache/invalidateCache";
import idEmpotency from "../../lib/idEmpotency/idEmpotency";
import { toSecounds } from "../../pkg/utils/time";

export const authRouter = Router();
authRouter.post("/register",invalidateCache("GET:/api/user/getUsers"),authController.register)
authRouter.patch("/verify-account",authController.verifyAccounr )
authRouter.patch("/enable-To-Step-Vefication",authController.enableToStepVefication )
authRouter.post("/login",authController.logIn)
authRouter.post("/verify-Code-To-Login",authController.verifyCodeToLogin)
authRouter.post("/send-otp",authController.sendOtp )
authRouter.post("/send-otp-verify",authController.sendOtpVerify )
authRouter.patch("/reset-password",idEmpotency(toSecounds(1,'d'))/*
,invalidateCache("GET:/api/user/getUsers")   مش هعملها لاني لما بعرض ال users اكييييد مش بعرض ال password*/
,authController.resetPassword)
authRouter.patch("/login-with-google",authController.loginWithGoogle)
authRouter.post("/gmail/login",authController.loginWithGoogle)
authRouter.post("/gmail/login",authController.loginWithGoogle)

authRouter.post("/refresh-token",authController.refreshToken)
authRouter.post("/logout",authGuard,decodeRefreshMiddleWare,authController.logout)
authRouter.post("/logout-from-all-device",authGuard,authController.logoutFromAllDevice)
authRouter.post("/change-password",authGuard,authController.changePassword)