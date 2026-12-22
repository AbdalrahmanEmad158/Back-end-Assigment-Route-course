import { ExtendedError, Socket } from "socket.io"
import { env } from "../confiq/env"
import jwt,{ JsonWebTokenError } from "jsonwebtoken"

export const socketAuth = (socket:Socket,next:(err?:ExtendedError|undefined)=>void)=>{
     try {
           const token = socket.handshake.auth.token
        if (!token) {
          next(new Error("UNAUTHORIZED"))
        }
        const payload = jwt.verify(token,env.jwt.userAccessSecret)
        socket.data.user = payload  
        next()
     } catch (error) {
    next(new Error("UNAUTHORIZED"))
     }
        
       
}
