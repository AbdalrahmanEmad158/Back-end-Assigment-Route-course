import type { RequestHandler } from "express";
import { noTokenProvided } from "../../app/auth/errors";
import { decodeToken } from "../../app/auth/utils/token";
import { TokenType } from "../enums/tokenType.enum";

export const decodeRefreshToken: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.refresh_token || req.headers.reftoken;
  if (typeof token !== "string" || !token) throw noTokenProvided;

  const { data } = await decodeToken(token, TokenType.REFRESH_TOKEN);
  req.refreshTokenDecodedData = data;
  next();
};
