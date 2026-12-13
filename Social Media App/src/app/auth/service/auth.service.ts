import crypto from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { AppError } from "../../../lib/error/error";
import { INotificationProvider } from "../../../pkg/notify/notify.interface";
import { toSeconds } from "../../../pkg/utils/time";
import * as userErrors from "../../user/errors";
import type { UserRepository } from "../../user/repository/user.repository";
import type { UserDocument } from "../../user/model/user.model";
import type {
  RegisterDto,
  LoginDto,
  SendOtpDto,
  VerifyAccountDto,
  EnableTwoStepVerificationDto,
  VerifyLoginCodeDto,
  ResetPasswordDto,
  ChangePasswordDto,
  LoginWithGoogleDto,
  RefreshTokenDto,
  LogoutDto,
  LogoutFromAllDevicesDto,
  SendOtpOptions,
  ConsumeOtpOptions,
} from "../dto/dto";
import { Gender, AuthProvider } from "../enums/enums";
import {
  invalidCode,
  invalidToken,
  invalidCredentials,
  noTokenProvided,
  otpExpired,
} from "../errors";
import { decodeToken, generateAuthTokens, revokedTokenKey } from "../utils/token";
import { comparePassword, hashPassword } from "../utils/password";
import {
  calcTtl,
  redisDel,
  redisGet,
  redisSet,
  redisTtl,
} from "../../../lib/cacheRedis/redis.services";
import { encrypt } from "../../../lib/utils/encryption/encryption";
import type { TokenPayload } from "../../../lib/interface/userPayload.interface";
import { TokenType } from "../../../lib/enums/tokenType.enum";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { FirebaseProvider } from "../../../pkg/notify/firebase";

@injectable()
export class AuthService {

  constructor(
    @inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
    @inject(TOKENS.NodeMailerProvider) private readonly mailProvider: INotificationProvider,
    @inject(TOKENS.FirebaseProvider) private readonly firebaseProvider: FirebaseProvider
  ) {}

  generateAndSendOtp = async (options: SendOtpOptions) => {
    const existingUser = await this.userRepository.findUserByEmail(
      options.email
    );
    if (!existingUser) {
      throw userErrors.userNotFound;
    }

    if (options.condition) {
      options.condition(existingUser);
    }
    await redisDel(`email_verificaton:${existingUser.email}`);
    const otpCode = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = await hashPassword(otpCode);
    await redisSet({
      key: `email_verificaton:${existingUser.email}`,
      value: hashedOtp,
      options: { EX: 300 },
    });

    await this.mailProvider.send(
      options.email,
      "رمز التحقق الخاص بحسابك في Ngl",
      `مرحباً بك! رمز التحقق الخاص بك هو: ${otpCode}. هذا الرمز صال لمدة 5 دقائق.`,
      `
    <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: #333;">مرحباً بك في Ngl</h2>
      <p>شكراً لتسجيلك معنا. استخدم رمز التحقق التالي لإكمال عملية التسجيل:</p>
      <div style="background-color: #f4f4f4; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 4px; color: #007bff; border-radius: 5px; margin: 20px 0;">
        ${otpCode}
      </div>
      <p style="color: #777; font-size: 12px;">هذا الرمز صالحة لمدة 5 دقائق فقط. إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بصفة آمنة.</p>
    </div>
    `
    );
  };

  consumeOtp = async <T>(options: ConsumeOtpOptions<T>) => {
    const user = await this.userRepository.findUserByEmail(
      options.email
    );
    if (!user) {
      throw userErrors.userNotFound;
    }
    if (options.condition) {
      await options.condition(user);
    }

    const hashedOtp = await redisGet(
      `email_verificaton:${options.email}`
    );
    if (!hashedOtp) {
      throw otpExpired;
    }

    const match = await comparePassword(options.code, hashedOtp);
    if (!match) {
      throw invalidCode;
    }

    const result = await options.factory(user);
    await redisDel(
      `email_verificaton:${options.email}`
    );
    return result;
  };

  register = async (userData: RegisterDto) => {
    if (!userData.email) {
      throw userErrors.emailIsRequired;
    }

    const user = await this.userRepository.findUserByEmail(userData.email);
    if (user) {
      throw userErrors.userAlreadyExists;
    }
    userData.password = await hashPassword(userData.password);

    if (userData.phone) {
      userData.phone = encrypt(userData.phone);
    }

    const createUser = await this.userRepository.createDocument(userData);
    if (!createUser) {
      throw userErrors.userCreationFailed;
    }
    await this.sendVerificationOtp({ email: createUser.email });
    return createUser;
  };

  sendVerificationOtp = async ({ email }: SendOtpDto) => {
    return await this.generateAndSendOtp({
      email,
      condition: (existingUser: UserDocument) => {
        if (existingUser.isVerified) {
          throw userErrors.userAlreadyVerified;
        }
      },
    });
  };

  sendOtp = async ({ email }: SendOtpDto) => {
    return await this.generateAndSendOtp({
      email,
      condition: (existingUser: UserDocument) => {
        if (!existingUser.isVerified) {
          throw userErrors.userNotVerified;
        }
      },
    });
  };

  verifyAccount = async ({ email, code }: VerifyAccountDto) => {
    return await this.consumeOtp({
      email,
      code,
      condition: (user: UserDocument) => {
        if (user.isVerified) {
          throw userErrors.userAlreadyVerified;
        }
      },
      factory: async () => {
        const userUpdated =
          await this.userRepository.findOneAndUpdateDocument(
            { email },
            { isVerified: true },
            { new: true }
          );
        return userUpdated;
      },
    });
  };

  enableTwoStepVerification = async ({ email, code }: EnableTwoStepVerificationDto) => {
    return await this.consumeOtp({
      email,
      code,
      condition: (user: UserDocument) => {
        if (user.twoStepVerfication) {
          throw new AppError("Two-step verification already enabled", 400);
        }
        if (!user.isVerified) {
          throw userErrors.userNotVerified;
        }
      },
      factory: async () => {
        const userUpdated =
          await this.userRepository.findOneAndUpdateDocument(
            { email },
            { twoStepVerfication: true },
            { new: true }
          );
        return userUpdated;
      },
    });
  };

  login = async ({ email, password, fcmToken }: LoginDto) => {
    const attemptsKey = `login-triles:${email}`;

    const cachedAttempts = await redisGet(attemptsKey);
    if (cachedAttempts !== null && Number(cachedAttempts) <= 0) {
      const remainingTime = await redisTtl(attemptsKey);
      throw new AppError(
        `Too many login attempts. Try again in ${
          remainingTime && remainingTime > 0 ? remainingTime : 180
        } seconds`,
        429
      );
    }

    const existingUser = await this.userRepository.findUserByEmail(email);
    if (!existingUser) {
      throw userErrors.userNotFound;
    }

    if (!existingUser.isVerified) {
      throw userErrors.userNotVerified;
    }

    const match = await comparePassword(password, existingUser.password);
    if (!match) {
      const cachedTtl = await redisTtl(attemptsKey);
      const ttl =
        cachedTtl && cachedTtl > 0 ? cachedTtl : toSeconds(3, "m");
      const current = cachedAttempts !== null ? Number(cachedAttempts) : 5;
      const remaining = current - 1;

      await redisSet({
        key: attemptsKey,
        value: remaining.toString(),
        options: { EX: ttl },
      });

      throw invalidCredentials;
    }

    await redisDel(attemptsKey);

    if (existingUser.twoStepVerfication) {
      await this.generateAndSendOtp({
        email: existingUser.email,
        condition: undefined,
      });
      return;
    }
    await this.userRepository.findOneAndUpdateDocument(
      { _id: existingUser._id }, { $addToSet: { FCMTokens: fcmToken } }
    );
    await redisDel(`revoke_all_sessions_${existingUser._id}`);
    return generateAuthTokens(existingUser);
  };

  verifyLoginCode = async ({ email, code }: VerifyLoginCodeDto) => {
    return await this.consumeOtp({
      email,
      code,
      condition: (user: UserDocument) => {
        if (!user.isVerified) {
          throw userErrors.userNotVerified;
        }

        if (!user.twoStepVerfication) {
          throw new AppError(
            "Two-step verification is disabled",
            400
          );
        }
      },
      factory: async (user: UserDocument) => {
        await redisDel(`revoke_all_sessions_${user._id}`);
        return generateAuthTokens(user);
      },
    });
  };

  resetPassword = async ({ email, code, newPassword }: ResetPasswordDto) => {
    if (
      !newPassword ||
      typeof newPassword !== "string" ||
      !newPassword.trim()
    ) {
      throw new AppError("New password is required", 400);
    }

    return await this.consumeOtp({
      email,
      code,
      condition: (user: UserDocument) => {
        if (!user.isVerified) {
          throw userErrors.userNotVerified;
        }
      },
      factory: async (user: UserDocument) => {
        if (user.password) {
          const isSame = await comparePassword(newPassword, user.password);
          if (isSame) {
            throw new AppError(
              "New password must be different from current password",
              400
            );
          }
        }

        const hashedPassword = await hashPassword(newPassword);
        const userUpdated =
          await this.userRepository.findOneAndUpdateDocument(
            { email },
            { password: hashedPassword },
            { new: true }
          );

        user.changeCredentialTime = new Date();
        await user.save();

        return userUpdated;
      },
    });
  };

  changePassword = async (
    { currentPassword, newPassword, reNewPassword }: ChangePasswordDto,
    user: UserDocument
  ) => {
    if (
      !newPassword ||
      typeof newPassword !== "string" ||
      !newPassword.trim()
    ) {
      throw new AppError("New password is required", 400);
    }
    if (
      !currentPassword ||
      typeof currentPassword !== "string" ||
      !currentPassword.trim()
    ) {
      throw new AppError("current Password is required", 400);
    }

    if (
      !reNewPassword ||
      typeof reNewPassword !== "string" ||
      !reNewPassword.trim()
    ) {
      throw new AppError("reNewPasswordis required", 400);
    }

    const isSame = await comparePassword(currentPassword, user.password);
    if (!isSame) {
      throw new AppError("this is wrong password", 400);
    }

    if (newPassword != reNewPassword) {
      throw new AppError("the newPassword is not equal reNewPassword", 400);
    }

    const hashedPassword = await hashPassword(newPassword);
    const userUpdated = await this.userRepository.findOneAndUpdateDocument(
      { email: user.email },
      { password: hashedPassword },
      { new: true }
    );

    user.changeCredentialTime = new Date();
    await user.save();

    return userUpdated;
  };

  private verifyGoogleIdToken = async (idToken: string) => {
    try {
      const clientId =
        process.env.clientid ||
        process.env.GOOGLE_CLIENT_ID ||
        "364647380391-d1ledlqkotgrdrp5rm8plc64482uqc98.apps.googleusercontent.com";
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: idToken,
        audience: clientId,
      });
      return ticket.getPayload();
    } catch (error) {
      throw new AppError("Invalid Google ID token", 403);
    }
  };

  loginWithGoogle = async ({ idToken }: LoginWithGoogleDto) => {
    const payload = await this.verifyGoogleIdToken(idToken);
    if (!payload?.email) throw new AppError("Invalid Google ID token", 403);
    let user = await this.userRepository.findUserByEmail(payload.email);
    if (user && user.isDeleted) {
      throw userErrors.userNotFound;
    }
    if (!user) {
      const [firstName, ...rest] = (payload.name || "Google User").split(" ");
      const lastName = rest.join(" ") || "User";
      user = await this.userRepository.createDocument({
        firstName,
        lastName,
        email: payload.email,
        isVerified: true,
        provider: AuthProvider.GOOGLE,
        gender:
          "gender" in payload && payload.gender === "female" ? Gender.FEMALE : Gender.MALE,
        dop: "dob" in payload && typeof payload.dob === "string" ? new Date(payload.dob) : undefined,
        phone: "phone" in payload && typeof payload.phone === "string" ? payload.phone : undefined,
      });
    }

    await redisDel(`revoke_all_sessions_${user._id}`);
    return generateAuthTokens(user);
  };

  refreshToken = async ({ refreshToken }: RefreshTokenDto) => {
    if (!refreshToken) {
      throw noTokenProvided;
    }

    const { data } = await decodeToken(
      refreshToken,
      TokenType.REFRESH_TOKEN
    );

    const user = await this.userRepository.findOneByIdDocument(data.id);
    if (!user || user.isDeleted || !user.isVerified) {
      throw userErrors.userNotFound;
    }

    const remainingTtl = calcTtl(data.exp);
    if (remainingTtl <= 0) {
      throw invalidToken;
    }

    await redisSet({
      key: revokedTokenKey(TokenType.REFRESH_TOKEN, data.jti),
      value: data.jti,
      options: { EX: remainingTtl },
    });

    return generateAuthTokens(user);
  };

  logout = async ({ accessTokenData, refreshTokenData }: LogoutDto) => {
    const revoke = async (type: TokenType, { exp, jti }: TokenPayload) => {
      const ttl = calcTtl(exp);
      if (ttl > 0) {
        await redisSet({ key: revokedTokenKey(type, jti), value: jti, options: { EX: ttl } });
      }
    };
    await revoke(TokenType.ACCESS_TOKEN, accessTokenData);
    await revoke(TokenType.REFRESH_TOKEN, refreshTokenData);
    return true;
  };

  logoutFromAllDevices = async ({ user }: LogoutFromAllDevicesDto) => {
    user.changeCredentialTime = new Date();
    await user.save();
  };
}
