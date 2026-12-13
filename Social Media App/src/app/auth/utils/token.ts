import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { env } from "../../../lib/config/env";
import { toMs, toSeconds } from "../../../pkg/utils/time";
import type { UserDocument } from "../../user/model/user.model";
import { tokenPayloadSchema, tokenRoleSchema, type TokenPayload } from "../../../lib/interface/userPayload.interface";
import { invalidToken, noRoleProvided } from "../errors";
import { TokenType } from "../../../lib/enums/tokenType.enum";
import { Role } from "../../../lib/enums/role.enums";
import { AppError } from "../../../lib/error/error";
import { redisGet, redisSet } from "../../../lib/cacheRedis/redis.services";

function getJwtSecrets(role: TokenPayload["role"]) {
  if (role === "admin" || role === Role.ADMIN) {
    return { access: env.jwt.adminAccessSecret, refresh: env.jwt.adminRefreshSecret };
  }
  return { access: env.jwt.userAccessSecret, refresh: env.jwt.userRefreshSecret };
}

export function verifyToken(token: string, secret: string): TokenPayload {
  try {
    return tokenPayloadSchema.parse(jwt.verify(token, secret));
  } catch {
    throw invalidToken;
  }
}

export function revokedTokenKey(type: TokenType, id: string) {
  return `bl_${type}_${id}`;
}

export async function decodeToken(token: string, tokenType: TokenType) {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === "string") throw invalidToken;
  const role = tokenRoleSchema.safeParse(decoded.role);
  if (!role.success) throw noRoleProvided;
  const secrets = getJwtSecrets(role.data);
  const secret = tokenType === TokenType.ACCESS_TOKEN ? secrets.access : secrets.refresh;
  const data = verifyToken(token, secret);

  if (await redisGet(revokedTokenKey(tokenType, data.jti))) {
    if (tokenType === TokenType.REFRESH_TOKEN) {
      await redisSet({
        key: `revoke_all_sessions_${data.id}`,
        value: "compromised",
        options: { EX: toSeconds(7, "d") },
      });
      throw new AppError("Security alert: Session compromised, all sessions logged out", 401);
    }
    throw new AppError("Token is revoked. Please log in again", 401);
  }
  return { data };
}

export function generateAuthTokens(user: UserDocument) {
  const payload = {
    id: user._id.toString(),
    email: user.email,
    name: `${user.firstName} ${user.lastName}`.trim(),
    role: user.role ?? Role.USER,
  };
  const secrets = getJwtSecrets(payload.role);
  const sign = (secret: string, expiresIn: number) => jwt.sign(payload, secret, {
    expiresIn,
    jwtid: crypto.randomUUID(),
    subject: payload.id,
  });
  return {
    accessToken: sign(secrets.access, toSeconds(1, "h")),
    refreshToken: sign(secrets.refresh, toSeconds(7, "d")),
  };
}

export function setCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie("access_token", accessToken, { httpOnly: true, maxAge: toMs(1, "h") });
  res.cookie("refresh_token", refreshToken, { httpOnly: true, maxAge: toMs(7, "d") });
}
