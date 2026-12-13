import type { RequestHandler } from "express";
import { noTokenProvided } from "../../app/auth/errors";
import { decodeToken } from "../../app/auth/utils/token";
import { userNotFound } from "../../app/user/errors";
import type { UserRepository } from "../../app/user/repository/user.repository";
import { redisGet } from "../cacheRedis/redis.services";
import container from "../di/container";
import { TOKENS } from "../di/tokens";
import { TokenType } from "../enums/tokenType.enum";
import { AppError } from "../error/error";

const userRepository = container.resolve<UserRepository>(TOKENS.UserRepository);

export const authGuard: RequestHandler = async (req, _res, next) => {
  const authorization = req.headers.authorization;
  const bearer = authorization?.startsWith("Bearer ") ? authorization.slice(7) : authorization;
  const token: unknown = req.cookies?.access_token || bearer || req.headers.token;
  if (typeof token !== "string" || !token) throw noTokenProvided;

  const { data } = await decodeToken(token, TokenType.ACCESS_TOKEN);
  if (await redisGet(`revoke_all_sessions_${data.sub}`)) {
    throw new AppError("Account locked for security reasons, please login again", 401);
  }

  const user = await userRepository.findOneByIdDocument(data.sub);
  if (!user) throw userNotFound;
  if (user.changeCredentialTime && data.iat < user.changeCredentialTime.getTime() / 1000) {
    throw new AppError("Credentials changed. Please log in again", 401);
  }

  req.user = user;
  req.accessTokenDecodedData = data;
  next();
};
