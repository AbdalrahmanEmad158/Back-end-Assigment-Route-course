import type { z } from "zod";
import type { TokenPayload } from "../../../lib/interface/userPayload.interface";
import type { UserDocument } from "../../user/model/user.model";
import type * as schemas from "../validation/auth.validation";

export type RegisterDto = z.output<typeof schemas.registerSchema>;
export type LoginDto = z.output<typeof schemas.loginSchema>;
export type SendOtpDto = z.output<typeof schemas.sendOtpSchema>;
export type VerifyAccountDto = z.output<typeof schemas.verifyAccountSchema>;
export type EnableTwoStepVerificationDto = z.output<typeof schemas.enableTwoStepVerificationSchema>;
export type VerifyLoginCodeDto = z.output<typeof schemas.verifyLoginCodeSchema>;
export type ResetPasswordDto = z.output<typeof schemas.resetPasswordSchema>;
export type ChangePasswordDto = z.output<typeof schemas.changePasswordSchema>;
export type LoginWithGoogleDto = z.output<typeof schemas.loginWithGoogleSchema>;

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface LogoutDto {
  accessTokenData: TokenPayload;
  refreshTokenData: TokenPayload;
}

export interface LogoutFromAllDevicesDto {
  user: UserDocument;
}

export interface SendOtpOptions {
  email: string;
  condition?: (user: UserDocument) => void;
}

export interface ConsumeOtpOptions<T> extends SendOtpOptions {
  code: string;
  factory: (user: UserDocument) => Promise<T>;
}
