"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
exports.redisConnection = redisConnection;
const redis_1 = require("redis");
const env_1 = require("../confiq/env");
const logger_1 = require("../../pkg/logger/logger");
const cacheRedis_1 = require("./cacheRedis");
exports.redisClient = (0, redis_1.createClient)(cacheRedis_1.RidesConfig.url
    ? { url: cacheRedis_1.RidesConfig.url }
    : {
        socket: {
            host: env_1.env.redis.host,
            port: env_1.env.redis.port,
        },
        password: env_1.env.redis.password || undefined,
    });
exports.redisClient.on("error", (error) => {
    logger_1.logger.error("Redis client error", { error: error.message });
});
let connectionPromise;
function redisConnection() {
    if (exports.redisClient.isReady) {
        return Promise.resolve();
    }
    if (!connectionPromise) {
        connectionPromise = exports.redisClient
            .connect()
            .then(() => {
            logger_1.logger.info("Redis connected successfully");
        })
            .catch((error) => {
            logger_1.logger.error("Redis connection failed", {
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
