import { logger } from "../../pkg/logger/logger";
import { redisClient } from "./redisClient.js";

type RedisSetOptions = Parameters<typeof redisClient.set>[2];

interface RedisSetInput {
  key: string;
  value: string;
  options?: RedisSetOptions;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function redisSet({ key, value, options }: RedisSetInput) {
  try {
    return await redisClient.set(key, value, options);
  } catch (error) {
    logger.error("Redis SET error", { error: errorMessage(error), key });
    return null;
  }
}

export async function redisGet(key: string) {
  try {
    return await redisClient.get(key);
  } catch (error) {
    logger.error("Redis GET error", { error: errorMessage(error), key });
    return null;
  }
}

export async function redisDel(key: string) {
  try {
    return await redisClient.del(key);
  } catch (error) {
    logger.error("Redis DELETE error", { error: errorMessage(error), key });
    return null;
  }
}

export async function redisTtl(key: string) {
  try {
    return await redisClient.ttl(key);
  } catch (error) {
    logger.error("Redis TTL error", { error: errorMessage(error), key });
    return null;
  }
}

export async function redisExpire(key: string, expireInSeconds: number) {
  try {
    return await redisClient.expire(key, expireInSeconds);
  } catch (error) {
    logger.error("Redis EXPIRE error", { error: errorMessage(error), key });
    return null;
  }
}

export function calcTtl(expire: number): number {
 const currentTime = Math.ceil(Date.now()/1000)       
    return Math.ceil(expire-currentTime)
}

export function redissAdd(key: string, value: string): Promise<number> {
  return redisClient.sAdd(key, value);
}

export function redissIsMember(key: string, value: string): Promise<number> {
  return redisClient.sIsMember(key, value)
}

export function redissMembers(key: string): Promise<string[]> {
  return redisClient.sMembers(key);
}

export function redissRem(key: string, value: string): Promise<number> {
  return redisClient.sRem(key,value);
}
