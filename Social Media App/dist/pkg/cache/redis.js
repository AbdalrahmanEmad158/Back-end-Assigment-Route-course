"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisCacheProvider = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
class RedisCacheProvider {
    client;
    constructor(config) {
        this.client = new ioredis_1.default({
            host: config.host,
            port: config.port,
            password: config.password,
            lazyConnect: true,
            maxLoadingRetryTime: 3,
            // db: config.db,
            // tls: config.tls ? {} : undefined
        });
        // handle Redis errors but not connection errors
        this.client.on("error", (err) => {
            console.error("Redis server error:", err);
        });
        // handle connection errors
        this.client.connect().catch((err) => {
            console.error("Redis connection error:", err);
        });
    }
    async set(key, value, ttl) {
        try {
            return await this.client.set(key, value, "EX", ttl);
        }
        catch (error) {
            console.error("Redis SET error:", error);
            return null;
        }
    }
    async get(key) {
        try {
            return await this.client.get(key);
        }
        catch (error) {
            console.error("Redis GET error:", error);
            return null;
        }
    }
    async del(key) {
        try {
            return await this.client.del(key);
        }
        catch (error) {
            console.error("Redis DELETE error:", error);
            return null;
        }
    }
    async ttl(key) {
        try {
            return await this.client.ttl(key);
        }
        catch (error) {
            console.error("Redis TTL error:", error);
            return null;
        }
    }
    sAdd(key, value) {
        return this.client.sadd(key, value);
    }
    sIsMember(key, value) {
        return this.client.sismember(key, value);
    }
    sMembers(key) {
        return this.client.smembers(key);
    }
    sRem(key, value) {
        return this.client.srem(key, value);
    }
}
exports.RedisCacheProvider = RedisCacheProvider;
