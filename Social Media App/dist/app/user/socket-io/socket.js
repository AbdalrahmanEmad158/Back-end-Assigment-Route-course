"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerChat = registerChat;
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const message_interface_1 = require("../interfaces/message.interface");
const userServices = tsyringe_1.container.resolve(tokens_1.TOKENS.UserService);
async function registerChat(socket, io) {
    try {
        let me = { id: socket.data.user._id };
        socket.on('private:send', async (data) => {
            const msg = await userServices.saveMessage(me.id, {
                text: data.text,
                to: data.to,
                onModel: message_interface_1.OnModel.User
            });
            await msg.populate("from", "firstName lastName");
            io.to([`user:${data.to}`, `user:${me.id}`])
                .emit("private:message", msg);
            console.log(data);
        });
    }
    catch (error) {
        console.error(error);
    }
    let me = { id: socket.data.user._id };
    const groups = await userServices.getGroups(me.id);
    groups?.forEach((group) => {
        socket.join(`group:${group._id}`);
    });
    socket.on('group:send', async (data) => {
        try {
            const msg = await userServices.saveMessage(me.id, {
                text: data.text,
                to: data.groupId,
                onModel: message_interface_1.OnModel.Group
            });
            await msg.populate("from", "firstName lastName");
            io.to(`group:${data.groupId}`)
                .emit("group:message", msg);
            console.log(data);
        }
        catch (error) {
            console.error(error);
        }
    });
}
