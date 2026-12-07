"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withCache = withCache;
const tokens_1 = require("..//di/tokens");
const container_1 = __importDefault(require("..//di/container"));
const cacheProvider = container_1.default.resolve(tokens_1.TOKENS.CacheProvider);
function withCache(ttl = 3600) {
    return async (req, res, next) => {
        if (req.method !== "GET") {
            return next();
        }
        let key = `${req.method}:${req.originalUrl}`;
        // const cachedData = await cacheProvider.get(key)
        const cachedData = await cacheProvider.get(key);
        if (cachedData) {
            res.setHeader('X-Cache', 'HIT');
            return res.status(200).json(JSON.parse(cachedData));
        }
        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                cacheProvider.set(key, JSON.stringify(body), ttl);
                res.setHeader('X-Cache', 'MISS');
            }
            return originalJson(body);
        };
        next();
    };
}
