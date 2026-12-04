"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withCache = withCache;
const init_1 = require("./init");
function withCache(ttl = 3600) {
    return async (req, res, next) => {
        if (req.method !== "GET") {
            return next();
        }
        let key = `${req.method}:${req.originalUrl}`;
        // const cachedData = await cacheProvider.get(key)
        const cachedData = await init_1.cacheProvider.get(key);
        if (cachedData) {
            res.setHeader('X-Cache', 'HIT');
            return res.status(200).json(JSON.parse(cachedData));
        }
        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                init_1.cacheProvider.set(key, JSON.stringify(body), ttl);
                res.setHeader('X-Cache', 'MISS');
            }
            return originalJson(body);
        };
        next();
    };
}
