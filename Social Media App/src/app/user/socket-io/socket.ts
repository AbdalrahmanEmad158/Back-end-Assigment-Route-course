import { Socket,Server } from "socket.io";
import { container } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { UserService } from "../service/user.service";
import { OnModel } from "../interfaces/message.interface";

interface IprivateMessageSend{
    text:string,
    to:string
}

interface IGroupMessageSend{
    text:string,
    groupId:string
}

const userServices = container.resolve<UserService>(TOKENS.UserService)


export async function registerChat(socket:Socket,io:Server){
try {
        let me ={id:socket.data.user._id}

socket.on('private:send',async(data:IprivateMessageSend)=>{
    const msg = await userServices.saveMessage(me.id,{
        text:data.text,
        to:data.to,
        onModel:OnModel.User
    })

    await msg.populate("from","firstName lastName");

    io.to([`user:${data.to}`,`user:${me.id}`])
    .emit("private:message",msg)

    console.log(data)
})

} catch (error) {
    console.error(error)
}


let me ={id:socket.data.user._id,userName:socket.data.user.name}

const groups = await userServices.getGroups(me.id)

groups?.forEach((group)=>{
    socket.join(`group:${group._id}`)
})

socket.on('group:send',async(data:IGroupMessageSend)=>{
try {
    const msg = await userServices.saveMessage(me.id,{
        text:data.text,
        to:data.groupId,
        onModel:OnModel.Group
    })

    await msg.populate("from","firstName lastName");

    io.to(`group:${data.groupId}`)
    .emit("group:message",msg)

    console.log(data)

} catch (error) {
    console.error(error)
}
})







socket.on("typing",async(data:{to?:string,groupId?:string})=>{
    if (data.to) {
         socket.to(`user:${data.to}`).emit("typing",{from:{id:me.id,name:me.userName}})
    }
    else if (data.groupId) {
        socket.to(`group:${data.groupId}`).emit("typing",{from:{id:me.id,name:me.userName},groupId:data.groupId})
    }
    
})
}