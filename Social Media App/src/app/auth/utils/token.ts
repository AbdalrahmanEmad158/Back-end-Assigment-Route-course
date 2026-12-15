
import crypto from "node:crypto";
import jwt, { SignOptions } from "jsonwebtoken";
import { Response } from "express";
import { env } from "../../../lib/confiq/env";
import * as timeUtility from "../../../pkg/utils/time";
import { IUser } from "../../user/interfaces/user.interface";
import { TUserPayload } from "../../../lib/interface/userPayload.interface";
import { invalidToken, noRoleProvided } from ".././errors";
import { tokenTypesEnums } from "../../../lib/enums/tokenTypes.Enums";
import { roleEnums } from "../../../lib/enums/role.enums";
import { cacheProvider } from "../../../lib/cache/init";
import { AppError } from "../../../lib/error/error";
import { redisGet, redisSet } from "../../../lib/cacheRedis/redis.srvices";

type AuthTokenUser = Omit<Partial<IUser>, "role"> & {
  id?: string | { toString(): string };
  _id?: string | { toString(): string };
  email: string;
  name?: string;
  fullName?: string;
  role?: roleEnums | string;
};



export function generateToken(
  payload: TUserPayload,
  jwtSecKeyUse: string = env.jwt.userAccessSecret,
  expiresIn: SignOptions["expiresIn"] = env.jwt.accessTokenExpires as SignOptions["expiresIn"],
  jwtid: string = ""
): string {
  const secret = jwtSecKeyUse || env.jwt.userAccessSecret || process.env.JWT_SECRET || "";
  const token = jwt.sign(payload, secret, {
    expiresIn: expiresIn || "1h",
    jwtid: jwtid,
    subject: payload.id as string,
  });
  return token;
}

export function verifyToken(token: string, JWT_SECRET: string): TUserPayload | string {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return payload as TUserPayload | string;
  } catch (error) {
    throw invalidToken;
  }
}

export async function decodeToken(token: string, tokenType: tokenTypesEnums) {
  const data = jwt.decode(token) as TUserPayload | null;
  console.log("datasa", data, "datasa");
  if (data?.role === undefined || data?.role === null) {
    throw noRoleProvided;
  } else {
    const role = data.role as roleEnums | string;
    let JwtSecretKeyUse = "";
    if (role == "user" || role === roleEnums.USER) {
      if (tokenType == tokenTypesEnums.ACCESS_TOKEN) {
        JwtSecretKeyUse = env.jwt.userAccessSecret;
      }
      if (tokenType == tokenTypesEnums.REFRESH_TOKEN) {
        JwtSecretKeyUse = env.jwt.userRefreshSecret;
      }
    }

    if (role == "admin" || role === roleEnums.ADMIN) {
      if (tokenType == tokenTypesEnums.ACCESS_TOKEN) {
        JwtSecretKeyUse = env.jwt.adminAccessSecret;
      }
      if (tokenType == tokenTypesEnums.REFRESH_TOKEN) {
        JwtSecretKeyUse = env.jwt.adminRefreshSecret;
      }
    }

    const verifiedData = verifyToken(token, JwtSecretKeyUse);

    const blacklisted = await redisGet(`bl_${tokenType}_${data.jti}`);

    if (blacklisted) {
      if (tokenType === tokenTypesEnums.REFRESH_TOKEN) {
        await redisSet({
          key : `revoke_all_sessions_${data.id}`,
          value : "compromised",
          options : {EX: timeUtility.toSecounds(7, "d")}
        }
        );

        throw new AppError("Security alert: Session compromised, all sessions logged out", 401);
      }

      throw new AppError("token is revoked, you must login again", 401);
    }
    return { data, JwtSecretKeyUse };
  }
}

function getJwtSecrets(role?: roleEnums | string) {
  if (role === "admin" || role === roleEnums.ADMIN) {
    return {
      accessSecret: env.jwt.adminAccessSecret,
      refreshSecret: env.jwt.adminRefreshSecret,
    };
  }
  return {
    accessSecret: env.jwt.userAccessSecret,
    refreshSecret: env.jwt.userRefreshSecret,
  };
}

export function generateAuthTokens(user: AuthTokenUser) {
  const payload: TUserPayload = {
    id: (user.id || user._id)?.toString(),
    email: user.email,
    name: user.name || user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User",
    role: user.role as any,
  };

  const { accessSecret, refreshSecret } = getJwtSecrets(user.role);

  const accessToken = generateToken(
    payload,
    accessSecret,
    timeUtility.toSecounds(1, "h"),
    crypto.randomUUID()
  );

  const refreshToken = generateToken(
    payload,
    refreshSecret,
    timeUtility.toSecounds(7, "d"),
    crypto.randomUUID()
  );

  return { accessToken, refreshToken };
}

export function setCookies(res: Response, accessToken: string, refreshToken: string): void {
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
