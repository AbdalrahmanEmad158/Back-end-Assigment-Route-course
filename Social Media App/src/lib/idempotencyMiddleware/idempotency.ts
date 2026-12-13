import { redisGet, redisSet } from "../cacheRedis/redis.services.js"
import { NextFunction , Request , Response } from "express"
export default function idempotency(ttl = 60*60*1000){
   return async function(req:Request,res:Response,next:NextFunction){
    const idempotencyKey = req.headers['idempotency-key']
    if(!idempotencyKey){
        return res.status(400).json({error:"idempotency-key header is required"})
    }   
    let key = `${req.method}:${req.originalUrl}:${idempotencyKey}`
   const cache = await redisGet(key)
   if(cache){
    res.setHeader('X-cache',"HIT")
    return res.status(409).json({error:"Duplicate request"})
   }
   
const originalJson = res.json.bind(res)
res.json =  (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
       redisSet({key, value :JSON.stringify(body),options: {EX: ttl}})
       res.setHeader('X-cache',"MISS")

    }
   return originalJson(body)
}
     next()
   }
}
