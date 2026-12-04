"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = idEmpotency;
const redis_srvices_js_1 = require("../cacheRedis/redis.srvices.js");
function idEmpotency(ttl = 60 * 60 * 1000) {
    return async function (req, res, next) {
        const idempotencyKey = req.headers['idempotency-key'];
        if (!idempotencyKey) {
            return res.status(400).json({ error: "idempotency-key header is required" });
        }
        let key = `${req.method}:${req.originalUrl}:${idempotencyKey}`;
        const cache = await (0, redis_srvices_js_1.redisGet)(key);
        console.log(key);
        console.log(cache);
        if (cache) {
            res.setHeader('X-cache', "HIT");
            return res.status(409).json({ error: "Duplicate request" });
        }
        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                (0, redis_srvices_js_1.redisSet)({ key, value: JSON.stringify(body), options: { EX: ttl } });
                res.setHeader('X-cache', "MISS");
            }
            return originalJson(body);
        };
        next();
    };
}
