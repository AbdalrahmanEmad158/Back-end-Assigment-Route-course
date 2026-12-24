import { ExtendedError, Socket } from "socket.io"
import { env } from "../confiq/env"
import jwt,{ JsonWebTokenError, JwtPayload } from "jsonwebtoken"

export const socketAuth = (socket:Socket,next:(err?:ExtendedError|undefined)=>void)=>{
     try {
           const token = socket.handshake.auth.token
        if (!token) {
          next(new Error("UNAUTHORIZED"))
        }
        const payload = jwt.verify(token,env.jwt.userAccessSecret) as JwtPayload
        socket.data.user = {...payload,_id:payload.id}
        next()
     } catch (error) {
    next(new Error("UNAUTHORIZED"))
     }
        
       
}
