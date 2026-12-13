import type { RequestHandler } from "express";
import { redisDel } from "../cacheRedis/redis.services";

export function invalidateCache(key: string): RequestHandler {
  return async (req, _res, next) => {
    if (req.method !== "GET") await redisDel(key);
    next();
  };
}
