import { Server } from "socket.io";
import { Server as HttpServer } from "node:http"
import jwt from "jsonwebtoken"
import { env } from "../confiq/env";
import { socketAuth } from "./socket.auth";

export function initSocket(httpServer:HttpServer){
    const io = new Server(httpServer,{cors:{origin:"*"}})



io.use(socketAuth)


     io.on('connection',
        (socket)=>{
          console.log("new socket connection")
          console.log(socket.id)

          socket.on('disconnect',
        ()=>{
          console.log("user disconnect")
          console.log(socket.id)
        })
        })



}