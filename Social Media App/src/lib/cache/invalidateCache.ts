import { NextFunction,Request,Response } from "express";
import { redisDel } from "../cacheRedis/redis.srvices";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "..//di/tokens";
import container from "..//di/container";
import { ICacheProvider } from "../../pkg/cache/cache.interface";

const cacheProvider = container.resolve<ICacheProvider>(TOKENS.CacheProvider)

export function invalidateCache(key:string) {
    return async (req:Request, res:Response, next:NextFunction) => {
        if (req.method === "GET") {
            return next();
        }

       // const deleted = await cacheProvider.del(key);
        const deleted = await redisDel(key);
        if (deleted) {
            console.log(`Cache invalidated for key: ${key}`);
        } else {
            console.log(`No cache found for key: ${key}`);
        }
        next();
    };
}