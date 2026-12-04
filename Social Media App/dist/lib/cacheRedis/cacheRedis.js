"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RidesConfig = void 0;
const env_1 = require("../confiq/env");
exports.RidesConfig = {
    url: env_1.env.redis.cloudUpstashUrl,
};
