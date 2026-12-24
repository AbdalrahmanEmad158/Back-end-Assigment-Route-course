import { Socket, Server } from "socket.io";
import { Types } from "mongoose";
import { container } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { UserService } from "../service/user.service";
import { OnModel } from "../interfaces/message.interface";

const userServices = container.resolve<UserService>(TOKENS.UserService);

type Ack = (result: { ok: boolean; error?: string }) => void;

export function registerChat(socket: Socket, io: Server) {
    const userId = socket.data.user._id;

    async function send(onModel: OnModel, to: string, text: string, ack?: Ack) {
        const reply = typeof ack === "function" ? ack : () => {};
        if (typeof to !== "string" || !Types.ObjectId.isValid(to) ||
            typeof text !== "string" || !text.trim()) {
            return reply({ ok: false, error: "Invalid message or recipient" });
        }

        try {
            const group = onModel === OnModel.Group
                ? await userServices.requireGroupMember(userId, to)
                : null;
            const recipients = group ? group.users : [userId, to];
            const msg = await userServices.saveMessage(userId, { text: text.trim(), to, onModel });
            await msg.populate("from", "firstName lastName");

            // Each connection already joins its user room in initSocket.
            io.to(recipients.map(id => "user:" + id))
                .emit(group ? "group:message" : "private:message", msg);
            reply({ ok: true });
        } catch (error) {
            console.error("Message delivery failed", error);
            reply({ ok: false, error: "Could not deliver the message. Check the chat and retry." });
        }
    }

    socket.on("private:send", (data, ack) => send(OnModel.User, data?.to, data?.text, ack));
    socket.on("group:send", (data, ack) => send(OnModel.Group, data?.groupId, data?.text, ack));
}
