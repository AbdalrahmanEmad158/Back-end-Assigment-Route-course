"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisSet = redisSet;
exports.redisGet = redisGet;
exports.redisDel = redisDel;
exports.redisTtl = redisTtl;
exports.redisExpire = redisExpire;
exports.calcTtl = calcTtl;
exports.redissAdd = redissAdd;
exports.redissIsMember = redissIsMember;
exports.redissMembers = redissMembers;
exports.redissRem = redissRem;
const logger_1 = require("../../pkg/logger/logger");
const redisClient_js_1 = require("./redisClient.js");
function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
async function redisSet({ key, value, options }) {
    try {
        return await redisClient_js_1.redisClient.set(key, value, options);
    }
    catch (error) {
        logger_1.logger.error("Redis SET error", { error: errorMessage(error), key });
        return null;
    }
}
async function redisGet(key) {
    try {
        return await redisClient_js_1.redisClient.get(key);
    }
    catch (error) {
        logger_1.logger.error("Redis GET error", { error: errorMessage(error), key });
        return null;
    }
}
async function redisDel(key) {
    try {
        return await redisClient_js_1.redisClient.del(key);
    }
    catch (error) {
        logger_1.logger.error("Redis DELETE error", { error: errorMessage(error), key });
        return null;
    }
}
async function redisTtl(key) {
    try {
        return await redisClient_js_1.redisClient.ttl(key);
    }
    catch (error) {
        logger_1.logger.error("Redis TTL error", { error: errorMessage(error), key });
        return null;
    }
}
async function redisExpire(key, expireInSeconds) {
    try {
        return await redisClient_js_1.redisClient.expire(key, expireInSeconds);
    }
    catch (error) {
        logger_1.logger.error("Redis EXPIRE error", { error: errorMessage(error), key });
        return null;
    }
}
function calcTtl(expire) {
    const currentTime = Math.ceil(Date.now() / 1000);
    return Math.ceil(expire - currentTime);
}
function redissAdd(key, value) {
    return redisClient_js_1.redisClient.sAdd(key, value);
}
function redissIsMember(key, value) {
    return redisClient_js_1.redisClient.sIsMember(key, value);
}
function redissMembers(key) {
    return redisClient_js_1.redisClient.sMembers(key);
}
function redissRem(key, value) {
    return redisClient_js_1.redisClient.sRem(key, value);
}
