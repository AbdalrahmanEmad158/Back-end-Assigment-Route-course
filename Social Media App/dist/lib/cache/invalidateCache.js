"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateCache = invalidateCache;
const redis_srvices_1 = require("../cacheRedis/redis.srvices");
const tokens_1 = require("..//di/tokens");
const container_1 = __importDefault(require("..//di/container"));
const cacheProvider = container_1.default.resolve(tokens_1.TOKENS.CacheProvider);
function invalidateCache(key) {
    return async (req, res, next) => {
        if (req.method === "GET") {
            return next();
        }
        // const deleted = await cacheProvider.del(key);
        const deleted = await (0, redis_srvices_1.redisDel)(key);
        if (deleted) {
            console.log(`Cache invalidated for key: ${key}`);
        }
        else {
            console.log(`No cache found for key: ${key}`);
        }
        next();
    };
}
