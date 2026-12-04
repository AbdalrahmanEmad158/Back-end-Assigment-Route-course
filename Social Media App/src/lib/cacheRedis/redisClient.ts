import { createClient } from "redis";
import { env } from "../confiq/env";
import { logger } from "../../pkg/logger/logger";
import { RidesConfig } from "./cacheRedis";

export const redisClient = createClient(
  RidesConfig.url
    ? { url: RidesConfig.url }
    : {
        socket: {
          host: env.redis.host,
          port: env.redis.port,
        },
        password: env.redis.password || undefined,
      },
);

redisClient.on("error", (error: Error) => {
  logger.error("Redis client error", { error: error.message });
});

let connectionPromise: Promise<void> | undefined;

export function redisConnection(): Promise<void> {
  if (redisClient.isReady) {
    return Promise.resolve();
  }

  if (!connectionPromise) {
    connectionPromise = redisClient
      .connect()
      .then(() => {
        logger.info("Redis connected successfully");
      })
      .catch((error: unknown) => {
        logger.error("Redis connection failed", {
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      })
      .finally(() => {
        connectionPromise = undefined;
      });
  }

  return connectionPromise;
}
