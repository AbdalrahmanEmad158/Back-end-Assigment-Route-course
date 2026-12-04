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
exports.generateToken = generateToken;
exports.verifyToken = verifyToken;
exports.decodeToken = decodeToken;
exports.generateAuthTokens = generateAuthTokens;
exports.setCookies = setCookies;
const node_crypto_1 = __importDefault(require("node:crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../../lib/confiq/env");
const timeUtility = __importStar(require("../../../pkg/utils/time"));
const errors_1 = require(".././errors");
const tokenTypes_Enums_1 = require("../../../lib/enums/tokenTypes.Enums");
const role_enums_1 = require("../../../lib/enums/role.enums");
const error_1 = require("../../../lib/error/error");
const redis_srvices_1 = require("../../../lib/cacheRedis/redis.srvices");
function generateToken(payload, jwtSecKeyUse = env_1.env.jwt.userAccessSecret, expiresIn = env_1.env.jwt.accessTokenExpires, jwtid = "") {
    const secret = jwtSecKeyUse || env_1.env.jwt.userAccessSecret || process.env.JWT_SECRET || "";
    const token = jsonwebtoken_1.default.sign(payload, secret, {
        expiresIn: expiresIn || "1h",
        jwtid: jwtid,
        subject: payload.id,
    });
    return token;
}
function verifyToken(token, JWT_SECRET) {
    try {
        const payload = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        return payload;
    }
    catch (error) {
        throw errors_1.invalidToken;
    }
}
async function decodeToken(token, tokenType) {
    const data = jsonwebtoken_1.default.decode(token);
    console.log("datasa", data, "datasa");
    if (data?.role === undefined || data?.role === null) {
        throw errors_1.noRoleProvided;
    }
    else {
        const role = data.role;
        let JwtSecretKeyUse = "";
        if (role == "user" || role === role_enums_1.roleEnums.USER) {
            if (tokenType == tokenTypes_Enums_1.tokenTypesEnums.ACCESS_TOKEN) {
                JwtSecretKeyUse = env_1.env.jwt.userAccessSecret;
            }
            if (tokenType == tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN) {
                JwtSecretKeyUse = env_1.env.jwt.userRefreshSecret;
            }
        }
        if (role == "admin" || role === role_enums_1.roleEnums.ADMIN) {
            if (tokenType == tokenTypes_Enums_1.tokenTypesEnums.ACCESS_TOKEN) {
                JwtSecretKeyUse = env_1.env.jwt.adminAccessSecret;
            }
            if (tokenType == tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN) {
                JwtSecretKeyUse = env_1.env.jwt.adminRefreshSecret;
            }
        }
        const verifiedData = verifyToken(token, JwtSecretKeyUse);
        const blacklisted = await (0, redis_srvices_1.redisGet)(`bl_${tokenType}_${data.jti}`);
        if (blacklisted) {
            if (tokenType === tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN) {
                await (0, redis_srvices_1.redisSet)({
                    key: `revoke_all_sessions_${data.id}`,
                    value: "compromised",
                    options: { EX: timeUtility.toSecounds(7, "d") }
                });
                throw new error_1.AppError("Security alert: Session compromised, all sessions logged out", 401);
            }
            throw new error_1.AppError("token is revoked, you must login again", 401);
        }
        return { data, JwtSecretKeyUse };
    }
}
function getJwtSecrets(role) {
    if (role === "admin" || role === role_enums_1.roleEnums.ADMIN) {
        return {
            accessSecret: env_1.env.jwt.adminAccessSecret,
            refreshSecret: env_1.env.jwt.adminRefreshSecret,
        };
    }
    return {
        accessSecret: env_1.env.jwt.userAccessSecret,
        refreshSecret: env_1.env.jwt.userRefreshSecret,
    };
}
function generateAuthTokens(user) {
    const payload = {
        id: (user.id || user._id)?.toString(),
        email: user.email,
        name: user.name || user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User",
        role: user.role,
    };
    const { accessSecret, refreshSecret } = getJwtSecrets(user.role);
    const accessToken = generateToken(payload, accessSecret, timeUtility.toSecounds(1, "h"), node_crypto_1.default.randomUUID());
    const refreshToken = generateToken(payload, refreshSecret, timeUtility.toSecounds(7, "d"), node_crypto_1.default.randomUUID());
    return { accessToken, refreshToken };
}
function setCookies(res, accessToken, refreshToken) {
    res.cookie("access_token", accessToken, {
        httpOnly: true, //set or modify by backend http req only not by js Script code
        maxAge: timeUtility.toMs(1, "h"), // exoire in guardAuth directly
    });
    res.cookie("refresh_token", refreshToken, {
        httpOnly: true, //set or modify by backend http req only not by js Script code
        maxAge: timeUtility.toMs(7, "d"), // exoire in guardAuth directly
        // ,path: "/api/auth/refresh-token",
    });
}
