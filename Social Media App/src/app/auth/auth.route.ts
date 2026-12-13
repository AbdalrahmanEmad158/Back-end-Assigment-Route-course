import { Router } from "express";
import { authGuard } from "../../lib/auth/guard";
import { decodeRefreshToken } from "../../lib/auth/decodeRefreshToken";
import { invalidateCache } from "../../lib/cache/invalidateCache";
import idempotency from "../../lib/idempotencyMiddleware/idempotency";
import { toSeconds } from "../../pkg/utils/time";
import container from "../../lib/di/container";
import { TOKENS } from "../../lib/di/tokens";
import type { AuthController } from "./controller/auth.controller";

const authController = container.resolve<AuthController>(TOKENS.AuthController);

export const authRouter = Router();
authRouter.post("/register", invalidateCache("GET:/api/user/getUsers"), authController.register);
authRouter.patch("/verify-account", authController.verifyAccount);
authRouter.patch(["/enable-two-step-verification", "/enable-To-Step-Vefication"], authController.enableTwoStepVerification);
authRouter.post("/login", authController.login);
authRouter.post("/verify-code-to-login", authController.verifyLoginCode);
authRouter.post("/send-otp", authController.sendOtp);
authRouter.post("/send-otp-verify", authController.sendVerificationOtp);
authRouter.patch("/reset-password", idempotency(toSeconds(1, "d")), authController.resetPassword);
authRouter.patch("/login-with-google", authController.loginWithGoogle);
authRouter.post("/gmail/login", authController.loginWithGoogle);
authRouter.post("/refresh-token", authController.refreshToken);
authRouter.post("/logout", authGuard, decodeRefreshToken, authController.logout);
authRouter.post("/logout-from-all-device", authGuard, authController.logoutFromAllDevices);
authRouter.post("/change-password", authGuard, authController.changePassword);
