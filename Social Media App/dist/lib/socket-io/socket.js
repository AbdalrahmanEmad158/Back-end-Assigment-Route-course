"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocket = initSocket;
const socket_io_1 = require("socket.io");
const socket_auth_1 = require("./socket.auth");
function initSocket(httpServer) {
    const io = new socket_io_1.Server(httpServer, { cors: { origin: "*" } });
    io.use(socket_auth_1.socketAuth);
    io.on('connection', (socket) => {
        console.log("new socket connection");
        console.log(socket.id);
        socket.on('disconnect', () => {
            console.log("user disconnect");
            console.log(socket.id);
        });
    });
}
