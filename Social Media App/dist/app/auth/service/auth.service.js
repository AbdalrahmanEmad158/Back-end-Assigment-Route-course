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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const google_auth_library_1 = require("google-auth-library");
const error_1 = require("../../../lib/error/error");
const time_1 = require("../../../pkg/utils/time");
const userErrors = __importStar(require("../../user/errors"));
const user_repository_1 = require("../../user/repository/user.repository");
const enums_1 = require("../enums/enums");
const errors_1 = require("../errors");
const token_1 = require("../utils/token");
const password_1 = require("../utils/password");
const redis_srvices_1 = require("../../../lib/cacheRedis/redis.srvices");
const encryption_1 = require("../../../lib/utils/encryption/encryption");
const tokenTypes_Enums_1 = require("../../../lib/enums/tokenTypes.Enums");
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const firebase_1 = require("../../../pkg/notify/firebase");
let AuthService = class AuthService {
    userRepository;
    mailProvider;
    fireBaseProvider;
    /*
     private twoStepVerificationKey: string = "2-step-verification:";
    private sendOtpKey: string = "otp:";
     */
    constructor(userRepository, mailProvider, fireBaseProvider) {
        this.userRepository = userRepository;
        this.mailProvider = mailProvider;
        this.fireBaseProvider = fireBaseProvider;
    }
    baseCodeToSendOtp = async (baseCodeToSendOtp) => {
        const userExist = await this.userRepository.findUserByEmail(baseCodeToSendOtp.email);
        if (!userExist) {
            throw userErrors.userNotExist;
        }
        if (baseCodeToSendOtp.condition) {
            baseCodeToSendOtp.condition(userExist);
        }
        //const deleteOtp = await otpRepo.deleteOtpByEmail(email)
        await (0, redis_srvices_1.redisDel)(`email_verificaton:${userExist.email}`);
        const OtpCode = node_crypto_1.default.randomInt(100000, 999999).toString();
        const hashedOtp = await (0, password_1.hashPassword)(OtpCode);
        await (0, redis_srvices_1.redisSet)({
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
        await this.mailProvider.send(baseCodeToSendOtp.email, "رمز التحقق الخاص بحسابك في Ngl", `مرحباً بك! رمز التحقق الخاص بك هو: ${OtpCode}. هذا الرمز صال لمدة 5 دقائق.`, `
    <div style="font-family: Arial, sans-serif; direction: rtl; text-align: right; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: #333;">مرحباً بك في Ngl</h2>
      <p>شكراً لتسجيلك معنا. استخدم رمز التحقق التالي لإكمال عملية التسجيل:</p>
      <div style="background-color: #f4f4f4; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 4px; color: #007bff; border-radius: 5px; margin: 20px 0;">
        ${OtpCode}
      </div>
      <p style="color: #777; font-size: 12px;">هذا الرمز صالحة لمدة 5 دقائق فقط. إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بصفة آمنة.</p>
    </div>
    `);
    };
    baseCodeToUseOtp = async (baseCodeToUseOtp) => {
        const user = await this.userRepository.findUserByEmail(baseCodeToUseOtp.email);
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
        const hashedOtp = await (0, redis_srvices_1.redisGet)(`email_verificaton:${baseCodeToUseOtp.email}`);
        if (!hashedOtp) {
            throw errors_1.otpExpired;
        }
        const match = await (0, password_1.comparePassword)(baseCodeToUseOtp.code, hashedOtp);
        if (!match) {
            throw errors_1.invalidCode;
        }
        const result = await baseCodeToUseOtp.factory(user);
        //const userUpdate = await userRepo.updateByEmail(email,{isVerified:true})
        //const deleteOtp = await otpRepo.deleteOtpByEmail(email)
        const deleteOtp = await (0, redis_srvices_1.redisDel)(`email_verificaton:${baseCodeToUseOtp.email}`);
        return result;
    };
    register = async (userData) => {
        if (!userData.email) {
            throw userErrors.emailIsRequired;
        }
        const user = await this.userRepository.findUserByEmail(userData.email);
        if (user) {
            throw userErrors.userAlreadyExist;
        }
        userData.password = await (0, password_1.hashPassword)(userData.password);
        if (userData.phone) {
            userData.phone = (0, encryption_1.encrypt)(userData.phone);
        }
        const createUser = await this.userRepository.createDocument(userData);
        if (!createUser) {
            throw userErrors.userNotCteated;
        }
        //await otpRepo.deleteOtpByEmail(userData.email)
        await this.sendOtpVerify(createUser.email);
        return createUser;
    };
    sendOtpVerify = async (email) => {
        return await this.baseCodeToSendOtp({
            email,
            condition: (userExist) => {
                if (userExist.isVerified) {
                    throw userErrors.userAlreadyVerified;
                }
            },
        });
    };
    sendOtp = async (email) => {
        return await this.baseCodeToSendOtp({
            email,
            condition: (userExist) => {
                if (!userExist.isVerified) {
                    throw userErrors.userNotVerified;
                }
            },
        });
    };
    verifyAccount = async (email, code) => {
        return await this.baseCodeToUseOtp({
            email,
            code,
            condition: (user) => {
                if (user.isVerified) {
                    throw userErrors.userAlreadyVerified;
                }
            },
            factory: async () => {
                const userUpdated = await this.userRepository.findOneAndUpdateDocument({ email }, { isVerified: true }, { new: true });
                return userUpdated;
            },
        });
    };
    enableTwoStepVerication = async (email, code) => {
        return await this.baseCodeToUseOtp({
            email,
            code,
            condition: (user) => {
                if (user.twoStepVerfication) {
                    throw new error_1.AppError("user already enable to step verfication", 400);
                }
                if (!user.isVerified) {
                    throw userErrors.userNotVerified;
                }
            },
            factory: async () => {
                const userUpdated = await this.userRepository.findOneAndUpdateDocument({ email }, { twoStepVerfication: true }, { new: true });
                return userUpdated;
            },
        });
    };
    logIn = async (email, password, fcmToken) => {
        const attemptsKey = `login-triles:${email}`;
        let cashedTrails = await (0, redis_srvices_1.redisGet)(attemptsKey);
        console.log(cashedTrails, "cashedTrails");
        if (cashedTrails !== null && Number(cashedTrails) <= 0) {
            const remainingTime = await (0, redis_srvices_1.redisTtl)(attemptsKey);
            throw new error_1.AppError(`Too many login attempts. Try again in ${remainingTime && remainingTime > 0 ? remainingTime : 180} seconds`, 429);
        }
        const userExist = await this.userRepository.findUserByEmail(email);
        if (!userExist) {
            throw userErrors.userNotExist;
        }
        if (!userExist.isVerified) {
            throw userErrors.userNotVerified;
        }
        const match = await (0, password_1.comparePassword)(password, userExist.password);
        if (!match) {
            let cashedTtl = await (0, redis_srvices_1.redisTtl)(attemptsKey);
            const ttl = cashedTtl && cashedTtl > 0 ? cashedTtl : (0, time_1.toSecounds)(3, "m");
            const current = cashedTrails !== null ? Number(cashedTrails) : 5;
            const remaining = current - 1;
            console.log("Remaining attempts:", remaining, "with TTL:", ttl);
            await (0, redis_srvices_1.redisSet)({
                key: attemptsKey,
                value: remaining.toString(),
                options: { EX: ttl },
            });
            throw errors_1.invailedCreadintials;
        }
        await (0, redis_srvices_1.redisDel)(attemptsKey);
        if (userExist.twoStepVerfication) {
            await this.baseCodeToSendOtp({
                email: userExist.email,
                condition: undefined,
            });
            return;
        }
        this.userRepository.findOneAndUpdateDocument({ _id: userExist._id }, { $addToSet: { FCMTokens: fcmToken } });
        await (0, redis_srvices_1.redisDel)(`revoke_all_sessions_${userExist._id}`);
        // this.fireBaseProvider.send(fcmToken,"social app","welcome back")
        return { tokens: (0, token_1.generateAuthTokens)(userExist), user: userExist };
    };
    verifyCode2StepVerification = async (email, code) => {
        return await this.baseCodeToUseOtp({
            email,
            code,
            condition: (user) => {
                if (!user.isVerified) {
                    throw userErrors.userNotVerified;
                }
                if (!user.twoStepVerfication) {
                    throw new error_1.AppError("you are disapled two step verification please enable it", 400);
                }
            },
            factory: async (user) => {
                await (0, redis_srvices_1.redisDel)(`revoke_all_sessions_${user._id}`);
                return (0, token_1.generateAuthTokens)(user);
            },
        });
    };
    resetPassword = async (email, code, newPassword, user) => {
        if (!newPassword ||
            typeof newPassword !== "string" ||
            !newPassword.trim()) {
            throw new error_1.AppError("New password is required", 400);
        }
        return await this.baseCodeToUseOtp({
            email,
            code,
            condition: (user) => {
                if (!user.isVerified) {
                    throw userErrors.userNotVerified;
                }
            },
            factory: async (user) => {
                if (user.password) {
                    const isSame = await (0, password_1.comparePassword)(newPassword, user.password);
                    if (isSame) {
                        throw new error_1.AppError("New password must be different from current password", 400);
                    }
                }
                const hashedPassword = await (0, password_1.hashPassword)(newPassword);
                const userUpdated = await this.userRepository.findOneAndUpdateDocument({ email }, { password: hashedPassword }, { new: true });
                user.changeCredentialTime = new Date();
                await user.save();
                return userUpdated;
            },
        });
    };
    changePassword = async (currentPassword, newPassword, reNewPassword, user) => {
        if (!newPassword ||
            typeof newPassword !== "string" ||
            !newPassword.trim()) {
            throw new error_1.AppError("New password is required", 400);
        }
        if (!currentPassword ||
            typeof currentPassword !== "string" ||
            !currentPassword.trim()) {
            throw new error_1.AppError("current Password is required", 400);
        }
        if (!reNewPassword ||
            typeof reNewPassword !== "string" ||
            !reNewPassword.trim()) {
            throw new error_1.AppError("reNewPasswordis required", 400);
        }
        const isSame = await (0, password_1.comparePassword)(currentPassword, user.password);
        if (!isSame) {
            throw new error_1.AppError("this is wrong password", 400);
        }
        if (newPassword != reNewPassword) {
            throw new error_1.AppError("the newPassword is not equal reNewPassword", 400);
        }
        const hashedPassword = await (0, password_1.hashPassword)(newPassword);
        const userUpdated = await this.userRepository.findOneAndUpdateDocument({ email: user.email }, { password: hashedPassword }, { new: true });
        user.changeCredentialTime = new Date();
        await user.save();
        return userUpdated;
    };
    verifyGoogleIdToken = async (idToken) => {
        try {
            const clientId = process.env.clientid ||
                process.env.GOOGLE_CLIENT_ID ||
                "364647380391-d1ledlqkotgrdrp5rm8plc64482uqc98.apps.googleusercontent.com";
            const client = new google_auth_library_1.OAuth2Client(clientId);
            const ticket = await client.verifyIdToken({
                idToken: idToken,
                audience: clientId,
            });
            return ticket.getPayload();
        }
        catch (error) {
            throw new error_1.AppError("Invalid Google ID token", 403);
        }
    };
    loginWithGoogle = async (idToken) => {
        const payload = await this.verifyGoogleIdToken(idToken);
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
                provider: enums_1.providerEnums.GOOGLE,
                gender: payload.gender === "female" ? enums_1.genderEnums.FEMALE : enums_1.genderEnums.MALE,
                dop: payload.dob ? new Date(payload.dob) : undefined,
                phone: payload.phone || undefined,
            });
        }
        await (0, redis_srvices_1.redisDel)(`revoke_all_sessions_${user._id}`);
        return (0, token_1.generateAuthTokens)(user);
    };
    refreshToken = async (refreshtoken) => {
        if (!refreshtoken) {
            throw errors_1.noTokenProvided;
        }
        const { data, JwtSecretKeyUse } = await (0, token_1.decodeToken)(refreshtoken, tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN);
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
        const remainingTtl = await (0, redis_srvices_1.calcTtl)(data?.exp ?? 0);
        if (remainingTtl <= 0) {
            throw errors_1.invalidToken;
        }
        if (remainingTtl > 0) {
            await (0, redis_srvices_1.redisSet)({
                key: `bl_${tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN}_${data?.jti}`,
                value: data?.jti ?? "",
                options: { EX: remainingTtl },
            });
        }
        return (0, token_1.generateAuthTokens)(user);
    };
    logout = async (accessTokenData, refreshTokenData) => {
        const { exp: accessExpiration, jti: accessId } = accessTokenData;
        const { exp: refreshExpiration, jti: refreshId } = refreshTokenData;
        const acessTtl = await (0, redis_srvices_1.calcTtl)(accessExpiration ?? 0);
        if (acessTtl > 0) {
            await (0, redis_srvices_1.redisSet)({
                key: `bl_access_token_${accessId}`,
                value: accessId ?? "",
                options: { EX: acessTtl },
            });
        }
        const refreshTtl = await (0, redis_srvices_1.calcTtl)(refreshExpiration ?? 0);
        if (refreshTtl > 0) {
            await (0, redis_srvices_1.redisSet)({
                key: `bl_refresh_token_${refreshId}`,
                value: refreshId ?? "",
                options: { EX: refreshTtl },
            });
        }
        return true;
    };
    logoutFromAllDevice = async (accessTokenData, user) => {
        user.changeCredentialTime = new Date();
        await user.save();
    };
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.UserRepository)),
    __param(1, (0, tsyringe_1.inject)(tokens_1.TOKENS.NodeMailerProvider)),
    __param(2, (0, tsyringe_1.inject)(tokens_1.TOKENS.FirebaseProvider)),
    __metadata("design:paramtypes", [user_repository_1.UserRepository, Object, firebase_1.FirebaseProvider])
], AuthService);
