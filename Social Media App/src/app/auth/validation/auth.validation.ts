import { z } from "zod";
import { Gender } from "../enums/enums";
import { emailSchema, fcmTokenSchema, nameSchema } from "../../user/validation/user.rules";

const passwordSchema = z.string().trim().min(8).max(20)
  .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[#?!@$%^&*-]).+$/, "Invalid password format");
const otpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/, "Expected a six-digit code"),
});

export const registerSchema = z.object({
  email: emailSchema,
  firstName: nameSchema,
  lastName: nameSchema,
  password: passwordSchema,
  phone: z.string().regex(/^(\+20)?01[0125][0-9]{8}$/).optional(),
  gender: z.enum(Gender).default(Gender.MALE),
  dop: z.coerce.date().optional(),
});

export const verifyAccountSchema = otpSchema;
export const enableTwoStepVerificationSchema = otpSchema;
export const verifyLoginCodeSchema = otpSchema;
export const sendOtpSchema = z.object({ email: emailSchema });

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fcmToken: fcmTokenSchema,
});

export const resetPasswordSchema = otpSchema.extend({ newPassword: passwordSchema });

export const changePasswordSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
  reNewPassword: passwordSchema,
}).refine(({ newPassword, reNewPassword }) => newPassword === reNewPassword, {
  message: "Passwords do not match",
  path: ["reNewPassword"],
});

export const loginWithGoogleSchema = z.object({ idToken: z.string().trim().min(1) });
