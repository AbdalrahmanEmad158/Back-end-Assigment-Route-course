import { logger } from "../../pkg/logger/logger";
import { redisClient } from "./redisClient.js";

type RedisSetOptions = Parameters<typeof redisClient.set>[2];

interface RedisSetInput {
  key: string;
  value: string;
  options?: RedisSetOptions;
}

export async function redisSet({ key, value, options }: RedisSetInput) {
  try {
    return await redisClient.set(key, value, options);
  } catch {
    logger.error("Redis SET error");
    return null;
  }
}

export async function redisGet(key: string) {
  try {
    return await redisClient.get(key);
  } catch {
    logger.error("Redis GET error");
    return null;
  }
}

export async function redisDel(key: string) {
  try {
    return await redisClient.del(key);
  } catch {
    logger.error("Redis DELETE error");
    return null;
  }
}

export async function redisTtl(key: string) {
  try {
    return await redisClient.ttl(key);
  } catch {
    logger.error("Redis TTL error");
    return null;
  }
}

export async function redisExpire(key: string, expireInSeconds: number) {
  try {
    return await redisClient.expire(key, expireInSeconds);
  } catch {
    logger.error("Redis EXPIRE error");
    return null;
  }
}

export function calcTtl(expire: number): number {
 const currentTime = Math.ceil(Date.now()/1000)       
    return Math.ceil(expire-currentTime)
}
