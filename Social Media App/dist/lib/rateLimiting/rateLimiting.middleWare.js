"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.limiter = void 0;
const express_rate_limit_1 = require("express-rate-limit");
const rate_limit_redis_1 = require("rate-limit-redis");
const error_1 = require("../error/error");
const redisClient_1 = require("../cacheRedis/redisClient");
const time_js_1 = require("../../pkg/utils/time.js");
const countryLimits = {
    EG: 5,
    US: 4,
};
async function getCountryCode(ip) {
    if (ip === "127.0.0.1" || ip === "::1") {
        return "EG";
    }
    try {
        const response = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`, { signal: AbortSignal.timeout(1_000) });
        if (!response.ok) {
            return "UNKNOWN";
        }
        const data = (await response.json());
        return data.countryCode || "UNKNOWN";
    }
    catch {
        return "UNKNOWN";
    }
}
exports.limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: (0, time_js_1.toMs)(2, "m"),
    limit: async (req) => countryLimits[await getCountryCode(req.ip ?? "")] ?? 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
        next(new error_1.AppError("Too many requests. Please try again later.", 429));
    },
    keyGenerator: (req) => `${(0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "")}:${req.baseUrl}${req.path}`,
    store: new rate_limit_redis_1.RedisStore({
        sendCommand: async (...args) => {
            return redisClient_1.redisClient.sendCommand(args);
        },
    }),
});
