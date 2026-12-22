"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.graphQlAuthGuard = void 0;
exports.authGuard = authGuard;
const error_1 = require("../error/error");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../confiq/env");
const errors_1 = require("../../app/auth/errors");
const tokenTypes_Enums_1 = require("../enums/tokenTypes.Enums");
const token_1 = require("../../app/auth/utils/token");
const redis_srvices_1 = require("../cacheRedis/redis.srvices");
const errors_2 = require("../../app/user/errors");
const container_1 = __importDefault(require("../di/container"));
const tokens_1 = require("../di/tokens");
const userRepo = container_1.default.resolve(tokens_1.TOKENS.UserRepository);
async function authGuard(req, res, next) {
    try {
        // logic of check token
        const authHeader = req.headers.authorization;
        const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;
        const token = (req.cookies?.access_token || bearerToken || req.headers?.token);
        console.log(token, "tokenene");
        if (!token) {
            throw errors_1.noTokenProvided;
        }
        const { data, JwtSecretKeyUse } = await (0, token_1.decodeToken)(token, tokenTypes_Enums_1.tokenTypesEnums.ACCESS_TOKEN);
        const payload = (0, token_1.verifyToken)(token, JwtSecretKeyUse);
        const isRevoked = await (0, redis_srvices_1.redisGet)(`revoke_all_sessions_${payload.sub}`);
        if (isRevoked) {
            throw new error_1.AppError("Account locked for security reasons, please login again", 401);
        }
        const user = await userRepo.findOneByIdDocument(payload.sub);
        if (!user) {
            throw errors_2.userNotExist;
        }
        if (payload.iat !== undefined &&
            user.changeCredentialTime &&
            payload.iat < user.changeCredentialTime.getTime() / 1000) {
            throw new error_1.AppError("you make reset password please login again", 401);
        }
        req.user = user;
        req.accessTokenDecodedData = data ?? undefined;
        next();
    }
    catch (error) {
        next(error);
    }
}
const graphQlAuthGuard = (context) => {
    try {
        const authorization = context.headers.authorization;
        if (!authorization)
            throw new error_1.AppError("Authorization required", 403);
        const token = authorization.split(' ')[1];
        if (!token)
            throw errors_1.noTokenProvided;
        const payload = jsonwebtoken_1.default.verify(token, env_1.env.jwt.userAccessSecret);
        return payload;
    }
    catch (error) {
        throw error;
    }
};
exports.graphQlAuthGuard = graphQlAuthGuard;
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
