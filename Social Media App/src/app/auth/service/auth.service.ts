import crypto from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { initnodemailer } from "../../../lib/notification/init";
import { AppError } from "../../../lib/error/error";
import { INotificationProvider } from "../../../pkg/notify/notify.interface";
import { toSecounds } from "../../../pkg/utils/time";
import * as userErrors from "../../user/errors";
import  {
  UserRepository,
} from "../../user/repository/user.repository";
import { userDocument } from "../../user/model/user.model";
import {
  RegisterDto,
  BaseCodeToSendOtp,
  BaseCodeToUseOtp,
} from "../dto/dto";
import { genderEnums, providerEnums } from "../enums/enums";
import {
  invalidCode,
  invalidToken,
  invailedCreadintials,
  noTokenProvided,
  otpExpired,
} from "../errors";
import { decodeToken, generateAuthTokens } from "../utils/token";
import { comparePassword, hashPassword } from "../utils/password";
import { TUserPayload } from "../../../lib/interface/userPayload.interface";
import {
  calcTtl,
  redisDel,
  redisGet,
  redisSet,
  redisTtl,
} from "../../../lib/cacheRedis/redis.srvices";
import { encrypt } from "../../../lib/utils/encryption/encryption";
import { tokenTypesEnums } from "../../../lib/enums/tokenTypes.Enums";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { FirebaseProvider } from "../../../pkg/notify/firebase";

@injectable()
export class AuthService {
  /*
   private twoStepVerificationKey: string = "2-step-verification:";
  private sendOtpKey: string = "otp:";
   */

  constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
 @inject(TOKENS.NodeMailerProvider) private readonly mailProvider : INotificationProvider,
 @inject(TOKENS.FirebaseProvider) private readonly fireBaseProvider:FirebaseProvider
) {
  
  }

  baseCodeToSendOtp = async (baseCodeToSendOtp: BaseCodeToSendOtp) => {
    const userExist = await this.userRepository.findUserByEmail(
      baseCodeToSendOtp.email
    );
    if (!userExist) {
      throw userErrors.userNotExist;
    }

    if (baseCodeToSendOtp.condition) {
      baseCodeToSendOtp.condition(userExist);
    }
    //const deleteOtp = await otpRepo.deleteOtpByEmail(email)
    await redisDel(`email_verificaton:${userExist.email}`);
    const OtpCode = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = await hashPassword(OtpCode);
    await redisSet({
      key: `email_verificaton:${userExist.email}`,
      value: hashedOtp,
      options: { EX: 300 },
    });
    /*
   const createOtp =  await otpRepo.createOtp({
    code : OtpCode,
    email:email,
    expiresAt : new Date(Date.now()+ timeUtility.toMs("5","m") )
   })
     */

    await this.mailProvider.send(
      baseCodeToSendOtp.email,
      "رمز التحقق الخاص بحسابك في Ngl",
      `مرحباً بك! رمز التحقق الخاص بك هو: ${OtpCode}. هذا الرمز صال لمدة 5 دقائق.`,
      `
    <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: #333;">مرحباً بك في Ngl</h2>
      <p>شكراً لتسجيلك معنا. استخدم رمز التحقق التالي لإكمال عملية التسجيل:</p>
      <div style="background-color: #f4f4f4; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 4px; color: #007bff; border-radius: 5px; margin: 20px 0;">
        ${OtpCode}
      </div>
      <p style="color: #777; font-size: 12px;">هذا الرمز صالحة لمدة 5 دقائق فقط. إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بصفة آمنة.</p>
    </div>
    `
    );
  };

  baseCodeToUseOtp = async (baseCodeToUseOtp: BaseCodeToUseOtp) => {
    const user = await this.userRepository.findUserByEmail(
      baseCodeToUseOtp.email
    );
    if (!user) {
      throw userErrors.userNotExist;
    }
    if (baseCodeToUseOtp.condition) {
      await baseCodeToUseOtp.condition(user);
    }

    /*
const otpExist = await otpRepo.getOtpByEmail(email)
  if (!otpExist) {
   throw otpExpired
  }
   if (otpExist.code !=code) {
  throw invalidCode
  }
  */

    const hashedOtp = await redisGet(
      `email_verificaton:${baseCodeToUseOtp.email}`
    );
    if (!hashedOtp) {
      throw otpExpired;
    }

    const match = await comparePassword(baseCodeToUseOtp.code, hashedOtp);
    if (!match) {
      throw invalidCode;
    }

    const result = await baseCodeToUseOtp.factory(user);
    //const userUpdate = await userRepo.updateByEmail(email,{isVerified:true})
    //const deleteOtp = await otpRepo.deleteOtpByEmail(email)
    const deleteOtp = await redisDel(
      `email_verificaton:${baseCodeToUseOtp.email}`
    );
    return result;
  };

  register = async (userData: RegisterDto) => {
    if (!userData.email) {
      throw userErrors.emailIsRequired;
    }

    const user = await this.userRepository.findUserByEmail(userData.email);
    if (user) {
      throw userErrors.userAlreadyExist;
    }
    userData.password = await hashPassword(userData.password);

    if (userData.phone) {
      userData.phone = encrypt(userData.phone);
    }

    const createUser = await this.userRepository.createDocument(userData);
    if (!createUser) {
      throw userErrors.userNotCteated;
    }
    //await otpRepo.deleteOtpByEmail(userData.email)
    await this.sendOtpVerify(createUser.email);
    return createUser;
  };

  sendOtpVerify = async (email: string) => {
    return await this.baseCodeToSendOtp({
      email,
      condition: (userExist: userDocument) => {
        if (userExist.isVerified) {
          throw userErrors.userAlreadyVerified;
        }
      },
    });
  };

  sendOtp = async (email: string) => {
    return await this.baseCodeToSendOtp({
      email,
      condition: (userExist: userDocument) => {
        if (!userExist.isVerified) {
          throw userErrors.userNotVerified;
        }
      },
    });
  };

  verifyAccount = async (email: string, code: string) => {
    return await this.baseCodeToUseOtp({
      email,
      code,
      condition: (user: userDocument) => {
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

  enableTwoStepVerication = async (email: string, code: string) => {
    return await this.baseCodeToUseOtp({
      email,
      code,
      condition: (user: userDocument) => {
        if (user.twoStepVerfication) {
          throw new AppError("user already enable to step verfication", 400);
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

  logIn = async (email: string, password: string,fcmToken:string) => {
    const attemptsKey = `login-triles:${email}`;

    let cashedTrails = await redisGet(attemptsKey);
    console.log(cashedTrails, "cashedTrails");
    if (cashedTrails !== null && Number(cashedTrails) <= 0) {
      const remainingTime = await redisTtl(attemptsKey);
      throw new AppError(
        `Too many login attempts. Try again in ${
          remainingTime && remainingTime > 0 ? remainingTime : 180
        } seconds`,
        429
      );
    }

    const userExist = await this.userRepository.findUserByEmail(email);
    if (!userExist) {
      throw userErrors.userNotExist;
    }

    if (!userExist.isVerified) {
      throw userErrors.userNotVerified;
    }

    const match = await comparePassword(password, userExist.password);
    if (!match) {
      let cashedTtl = await redisTtl(attemptsKey);
      const ttl =
        cashedTtl && cashedTtl > 0 ? cashedTtl : toSecounds(3, "m");
      const current = cashedTrails !== null ? Number(cashedTrails) : 5;
      const remaining = current - 1;

      console.log("Remaining attempts:", remaining, "with TTL:", ttl);

      await redisSet({
        key: attemptsKey,
        value: remaining.toString(),
        options: { EX: ttl },
      });

      throw invailedCreadintials;
    }

    await redisDel(attemptsKey);

    if (userExist.twoStepVerfication) {
      await this.baseCodeToSendOtp({
        email: userExist.email,
        condition: undefined,
      });
      return;
    }
this.userRepository.findOneAndUpdateDocument({_id:userExist._id},{$addToSet:{FCMTokens:fcmToken}})
    await redisDel(`revoke_all_sessions_${userExist._id}`);
    // this.fireBaseProvider.send(fcmToken,"social app","welcome back")
    return {tokens:generateAuthTokens(userExist),user:userExist};
  };

  verifyCode2StepVerification = async (email: string, code: string) => {
    return await this.baseCodeToUseOtp({
      email,
      code,
      condition: (user: userDocument) => {
        if (!user.isVerified) {
          throw userErrors.userNotVerified;
        }

        if (!user.twoStepVerfication) {
          throw new AppError(
            "you are disapled two step verification please enable it",
            400
          );
        }
      },
      factory: async (user: userDocument) => {
        await redisDel(`revoke_all_sessions_${user._id}`);
        return generateAuthTokens(user);
      },
    });
  };

  resetPassword = async (
    email: string,
    code: string,
    newPassword: string,
    user?: userDocument
  ) => {
    if (
      !newPassword ||
      typeof newPassword !== "string" ||
      !newPassword.trim()
    ) {
      throw new AppError("New password is required", 400);
    }

    return await this.baseCodeToUseOtp({
      email,
      code,
      condition: (user: userDocument) => {
        if (!user.isVerified) {
          throw userErrors.userNotVerified;
        }
      },
      factory: async (user: userDocument) => {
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
    currentPassword: string,
    newPassword: string,
    reNewPassword: string,
    user: userDocument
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

  loginWithGoogle = async (idToken: string) => {
    const payload: any = await this.verifyGoogleIdToken(idToken);
    let user = await this.userRepository.findUserByEmail(payload.email);
    if (user && user.isDeleted) {
      throw userErrors.userNotExist;
    }
    if (!user) {
      const [firstName, ...rest] = (payload.name || "Google User").split(" ");
      const lastName = rest.join(" ") || "User";
      user = await this.userRepository.createDocument({
        firstName,
        lastName,
        email: payload.email,
        isVerified: true,
        provider: providerEnums.GOOGLE,
        gender:
          payload.gender === "female" ? genderEnums.FEMALE : genderEnums.MALE,
        dop: payload.dob ? new Date(payload.dob) : undefined,
        phone: payload.phone || undefined,
      });
    }

    await redisDel(`revoke_all_sessions_${user._id}`);
    return generateAuthTokens(user);
  };

  refreshToken = async (refreshtoken: string) => {
    if (!refreshtoken) {
      throw noTokenProvided;
    }

    const { data, JwtSecretKeyUse } = await decodeToken(
      refreshtoken,
      tokenTypesEnums.REFRESH_TOKEN
    );

    /*
const tokenExpiryDate = data.iat + 60*60
const currentDate = Date.now() / 1000; // الوقت الحالي بالثواني

if (tokenExpiryDate > currentDate) {
  throw new AppError("Old Token Still Valid",402);
} */

    const user = await this.userRepository.findOneByIdDocument(data?.id);
    if (!user || user.isDeleted || !user.isVerified) {
      throw userErrors.userNotExist;
    }

    const remainingTtl = await calcTtl(data?.exp ?? 0);
    if (remainingTtl <= 0) {
      throw invalidToken;
    }

    if (remainingTtl > 0) {
      await redisSet({
        key: `bl_${tokenTypesEnums.REFRESH_TOKEN}_${data?.jti}`,
        value: data?.jti ?? "",
        options: { EX: remainingTtl },
      });
    }

    return generateAuthTokens(user);
  };

  logout = async (
    accessTokenData: TUserPayload,
    refreshTokenData: TUserPayload
  ) => {
    const { exp: accessExpiration, jti: accessId } = accessTokenData;
    const { exp: refreshExpiration, jti: refreshId } = refreshTokenData;
    const acessTtl = await calcTtl(accessExpiration ?? 0);
    if (acessTtl > 0) {
      await redisSet({
        key: `bl_access_token_${accessId}`,
        value: accessId ?? "",
        options: { EX: acessTtl },
      });
    }
    const refreshTtl = await calcTtl(refreshExpiration ?? 0);
    if (refreshTtl > 0) {
      await redisSet({
        key: `bl_refresh_token_${refreshId}`,
        value: refreshId ?? "",
        options: { EX: refreshTtl },
      });
    }

    return true;
  };

  logoutFromAllDevice = async (
    accessTokenData: TUserPayload,
    user: userDocument
  ) => {
    user.changeCredentialTime = new Date();
    await user.save();
  };
}

