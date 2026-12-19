import { AppError } from "../error/error";
import jwt ,{JwtPayload}from "jsonwebtoken";
import { env } from "../confiq/env";
import { NextFunction, Request, Response } from "express";
import { noTokenProvided } from "../../app/auth/errors";
import { tokenTypesEnums } from "../enums/tokenTypes.Enums";
import { decodeToken, verifyToken } from "../../app/auth/utils/token";
import { redisGet } from "../cacheRedis/redis.srvices";
import { userNotExist } from "../../app/user/errors";
import { userModel } from "../../app/user/model/user.model";
import { TUserPayload } from "../interface/userPayload.interface";
import container from "../di/container"
import { TOKENS } from "../di/tokens";
import { UserRepository } from "../../app/user/repository/user.repository";

const userRepo = container.resolve<UserRepository>(TOKENS.UserRepository)

export async function authGuard(req : Request, res:Response, next: NextFunction): Promise<void> {
  try {
    // logic of check token

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;
   
    
     const token = (req.cookies?.access_token || bearerToken || req.headers?.token) as string | undefined;
   console.log(token,"tokenene")



    if (!token) {
throw noTokenProvided
 }

    const {data,JwtSecretKeyUse} = await decodeToken(token,tokenTypesEnums.ACCESS_TOKEN)



const payload = verifyToken(token , JwtSecretKeyUse) as TUserPayload
const isRevoked = await redisGet(`revoke_all_sessions_${payload.sub}`);
if (isRevoked) {
 throw new AppError("Account locked for security reasons, please login again", 401);
}


const user =await userRepo.findOneByIdDocument(payload.sub as string)
 if (!user) {
 throw  userNotExist
 }
 if (
   payload.iat !== undefined &&
   user.changeCredentialTime &&
   payload.iat < user.changeCredentialTime.getTime() / 1000
 ) {
   throw new AppError("you make reset password please login again", 401);
 }
 
 req.user = user as TUserPayload;
 req.accessTokenDecodedData = data ?? undefined;
    next();
  } catch (error) {
    next(error);
  }
}


export const graphQlAuthGuard =(context: any)  => {
 try {
   const authorization  = context.headers.authorization;
  if (!authorization) throw new AppError("Authorization required",403);
  const token :any = authorization.split(' ')[1];
  if (!token) throw noTokenProvided;

  const payload = jwt.verify(token, env.jwt.userAccessSecret) as JwtPayload;
return payload
 } catch (error) {
  throw error
 }
}




/*
// صراحه صح 
import {noTokenProvided} from "../../app/auth/errors.js"
import envConfig from "../config/env.config.js"
import { decodeToken, verifyToken } from "../../app/auth/utils/token.js"
import { getUserById } from "../../app/user/repository/user.repository.js"
import { userNotExist } from "../../app/user/errors.js"
import { tokenTypesEnums } from "../enums/tokenTypes.Enums.js"
import { redisGet } from "../cacheRedis/redis.srvices.js"
import { AppError } from "../error/error.js"

export async function authGuardMiddleWare(req,res,next)
{
try {
  const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;
   
    
     const token = req.cookies?.access_token || bearerToken   || req.headers?.token
   

 if (!token) {
throw noTokenProvided
 }

const {data,JwtSecretKeyUse} = await decodeToken(token,tokenTypesEnums.ACCESS_TOKEN)



const payload = verifyToken(token , JwtSecretKeyUse)

const isRevoked = await redisGet(`revoke_all_sessions_${payload.id}`);
if (isRevoked) {
 throw new AppError("Account locked for security reasons, please login again", 401);
}


const user =await getUserById(payload.id)
console.log(user)
 if (!user) {
 throw  userNotExist
 }
 req.user = user
 req.accessTokenDecodedData=data

next()
} catch (error) {
  next(error)
}

}
 */






/*

import {noTokenProvided} from "../../app/auth/errors.js"

import envConfig from "../config/env.config.js"
import { verifyToken } from "../../app/auth/utils/token.js"
import { getUserById } from "../../app/user/repository/user.repository.js"
import { userNotExist } from "../../app/user/errors.js"

export async function authGuardMiddleWare(req,res,next)
{
   try {
     const token = req.cookies.access_token ||req.headers.token
    if (!token) {
        throw noTokenProvided
    }
    const [prefix,Token] = req.headers.Authorization.split(" ")
    
    const payload = verifyToken(token , envConfig.JWT_SECRET)
     const user =await getUserById(payload.id)
    if (!user) {
      throw  userNotExist
    }
    req.user = user
   
     next()
   } catch (error) {
    next(error)
   }

}
   
*/


/*

import {noTokenProvided} from "../../app/auth/errors.js"
import jwt from 'jsonwebtoken'
import envConfig from "../config/env.config.js"
import { verifyToken } from "../../app/auth/utils/token.js"
import { getUserById } from "../../app/user/repository/user.repository.js"
import { userNotExist } from "../../app/user/errors.js"

export async function authGuardMiddleWare(req,res,next)
{
   try {
 
      const token = /*req.cookies.access_token ||req.headers.token
    if (!token) {
        throw noTokenProvided
    }
    const payload = verifyToken(token , envConfig.JWT_SECRET)
    const user =await getUserById(payload.id)
    if (!user) {
      throw  userNotExist
    }
    req.user = payload
     next()
   } catch (error) {
    next(error)
   }

}
 */








/*

export function guard()
{
  return (req,res,next) =>{
      try {
     const token = req.cookies.access_token
    if (!token) {
        throw noTokenProvided
    }
    const payload = jwt.verify(token , envConfig.JWT_SECRET)
    req.user = payload
     next()
   } catch (error) {
    next(error)
   }
  }
 

}
  
*/