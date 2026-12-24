import { ICloudProvider } from "../../../pkg/cloud/cloud.interface";
import { s3CloudProvider,s3CloudProvide3, s3CloudProvide4 } from "../../../lib/cloud/init";
import  { UserRepository } from "../repository/user.repository";
import fs from "node:fs";
import { AppError } from "../../../lib/error/error";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { INotificationProvider } from "../../../pkg/notify/notify.interface";
import { userNotFound } from "../errors";
import { FriendRequestRepository } from "../repository/friend-request.repository";
import { BlockListRepository } from "../repository/block-list.repository";
import { FriendListRepository } from "../repository/friend-list.repository";
import { ICacheProvider } from "../../../pkg/cache/cache.interface";
import { CreateGroupDTO } from "../dto/dto";
import { GroupRepository } from "../repository/group.repository";
import { IGroup } from "../interfaces/group.interface";
import { HydratedDocument, Types, QueryFilter } from "mongoose";
import { IFriendList } from "../interfaces/friend-list.interface";
import { IUser } from "../interfaces/user.interface";
import { MessageRepository } from "../repository/message.repository";
import { IMessage, OnModel } from "../interfaces/message.interface";

@injectable()
export class UserService{
    constructor(@inject(TOKENS.UserRepository) private readonly userRepository: UserRepository,
                @inject(TOKENS.CloudProvider) private readonly cloudProvider : ICloudProvider,
                @inject(TOKENS.FirebaseProvider) private readonly fireBaseProvider : INotificationProvider,
                @inject(TOKENS.FriendRequestRepository) private readonly friendRequestRepository: FriendRequestRepository,
                   @inject(TOKENS.FriendListRepository) private readonly friendListRepository: FriendListRepository,
              @inject(TOKENS.BlockListRepository) private readonly blockListRepository: BlockListRepository,
             @inject(TOKENS.CacheProvider) private readonly cacheProvider: ICacheProvider,
               @inject(TOKENS.GroupRepository) private readonly groupRepository: GroupRepository,
              @inject(TOKENS.MessageRepository) private readonly messageRepository: MessageRepository){}

   
    uploadProfilePicture = async(file: Express.Multer.File,userId:string): Promise<void> =>{
        const buffer = fs.readFileSync(file.path)
        file.buffer = buffer
        console.log("file : "+file.path)
    const key = await this.cloudProvider.uploadFile(file,`users/${userId}`)
    await this.userRepository.findOneAndUpdateDocument({_id:userId},{profilePicPath:key})
    }
     

        uploadProfilePicturePreSignedUrl = async(file: Partial<Express.Multer.File>,userId:string): Promise<string> =>{
   const url =  await this.cloudProvider.generatePreSignedUrl(file,`users/${userId}`)
   return url    
}

    deleteProfilePicture = async(userId:string): Promise<void> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw userNotFound
        }
        if(!user.profilePicPath){
            throw new AppError("User does not have a profile picture",404)
        }

        if(user && user.profilePicPath){
            await this.cloudProvider.deleteFile(user.profilePicPath)
            await this.userRepository.findOneAndUpdateDocument({_id:userId},{$unset: {profilePicPath:""}})
        }
        return
       

    }


    getFcmToken = async(fcmToken:string,userId:string): Promise<string> =>{
        const user = await this.userRepository.findOneDocument({_id:userId})
         if(!user){
            throw userNotFound
        }
       await this.userRepository.findOneAndUpdateDocument({_id:user._id},{$addToSet:{FCMTokens:fcmToken}})
        return "success save token"
    }

    sendNotification = async (
    userId: string,
    title: string,
    body: string
): Promise<string> => {

    const user = await this.userRepository.findOneDocument({
        _id: userId
    });

    if (!user) {
        throw new AppError("User not found", 404);
    }

    if (!user.FCMTokens?.length) {
        throw new AppError("No FCM tokens found", 400);
    }

    let sentCount = 0;

    for (const token of user.FCMTokens) {
        try {
            await this.fireBaseProvider.send(token, title, body);

            sentCount++;

        } catch (error: any) {

            if (
                error.code ===
                "messaging/registration-token-not-registered"
            ) {
                await this.userRepository.findOneAndUpdateDocument(
                    { _id: user._id },
                    { $pull: { FCMTokens: token } }
                );

            } else {
                throw error;
            }
        }
    }

    if (sentCount === 0) {
        throw new AppError("No valid FCM tokens", 400);
    }

    return "Success send notification";
}


  createFriendRequest = async(userId:string,receiverId: string) =>{
          if (userId === receiverId) throw new AppError('you cannot send friend request to yourself', 400);

     // check is already friends  
       const friendsKey = `friends:${userId}`;
    const isFriend = await this.cacheProvider.sIsMember(friendsKey, receiverId);
        if (isFriend) throw new AppError('we are already friends', 400);

     // check is blocked user
        const isBlocked1 = await this.blockListRepository.findOneDocument({
            userId: userId, blockedUserId: receiverId,
        });// null - doc
         if (isBlocked1) throw new AppError('you block this account', 403);

         const isBlocked2 = await this.blockListRepository.findOneDocument({
            userId: receiverId, blockedUserId: userId,
        });// null - doc
         if (isBlocked2) throw new AppError('you are blocked', 400);


 // check is already have friend request
           const friendRequest = await this.friendRequestRepository.findOneDocument({
            $or: [
                {senderId: userId, receiverId: receiverId},
                {senderId: receiverId, receiverId: userId}
            ]
        });
        if (friendRequest) throw new AppError('you already send a request or you already have a request ', 400);
      
          await this.friendRequestRepository.createDocument({
            senderId: userId,
            receiverId: receiverId,
        });

    }




     acceptRequest =async(userId: string, requestId: string) =>{
          const friendRequest = await this.friendRequestRepository.findOneDocument({_id: requestId});
           if (!friendRequest) throw new AppError('friend request not found', 404);
console.log(friendRequest,"_____",userId)

  if (userId == friendRequest.senderId.toString()){
            throw new AppError('you are not allowed to accept your request', 403);
              }


              if (userId != friendRequest.receiverId.toString()){
            throw new AppError('you are not allowed to accept this request', 403);
              }
        await this.friendListRepository.createDocument({userId:userId,friendId:friendRequest.senderId})

         const key1 = `friends:${userId}`;
        const key2 = `friends:${friendRequest.senderId.toString()}`;
        await this.cacheProvider.sAdd(key1,friendRequest.senderId.toString())
        await this.cacheProvider.sAdd(key2,userId)

        await this.friendRequestRepository.deleteDocument({_id:requestId})
    }


    async declineRequest(userId: string, requestId: string) {
        // check request exists
        const friendRequest = await this.friendRequestRepository.findOneDocument({_id: requestId});
        if (!friendRequest) throw new AppError('friend request not found', 404);
        // userId === receiverId
        if (userId !== friendRequest.receiverId.toString())
            throw new AppError('you are not allowed to decline this request', 403);
        // remove from friend request list
        await this.friendRequestRepository.deleteDocument({_id: requestId});
    }

         blockUser = async(userId: string, blockedUserId: string) =>{
            if (userId==blockedUserId) {
                 throw new AppError('you can not block your self', 403);
            }
                const youBloke= await this.blockListRepository.findOneDocument({userId: userId, blockedUserId: blockedUserId});
                if (youBloke) {
                       throw new AppError('you are block its account already', 403);
                }
                   const youAreBloked= await this.blockListRepository.findOneDocument({userId: blockedUserId, blockedUserId: userId});
                    if (youAreBloked) {
                       throw new AppError('you are blocked from account already', 403);
                }
        // add to block list
        await this.blockListRepository.createDocument({userId: userId, blockedUserId: blockedUserId});
       
 
 // remove from friend req
        await this.friendRequestRepository.deleteDocument({
            $or: [
                {senderId: userId, receiverId: blockedUserId},
                {senderId: blockedUserId, receiverId:userId}
            ]
        })
 // remove from friend list
               await this.friendListRepository.deleteDocument({
            $or: [
                {userId: userId, friendId: blockedUserId},
                {userId: blockedUserId, friendId: userId}
            ]
        })
        // remove from cache
        const key1 = `friends:${userId}`;
        const key2 = `friends:${blockedUserId}`;
        await this.cacheProvider.sRem(key1, blockedUserId);
        await this.cacheProvider.sRem(key2, userId);
    }


        unBlockUser = async(userId: string, blockedUserId: string) =>{
      this.blockListRepository.deleteDocument({
        userId:userId,blockedUserId:blockedUserId
      })
    }

       async unfriend(userId: string, friendId: string) {
        const isFriend =   await this.friendListRepository.findOneDocument({
            $or: [
                {userId: userId, friendId: friendId},
                {userId: friendId, friendId: userId}
            ]
        });

        if (!isFriend) {
            throw new AppError('you are not friend for this account already', 403);
        }


        await this.friendListRepository.deleteDocument({
            $or: [
                {userId: userId, friendId: friendId},
                {userId: friendId, friendId: userId}
            ]
        });
        // remove from cache
        await this.cacheProvider.sRem(`friends:${userId}`, friendId);
        await this.cacheProvider.sRem(`friends:${friendId}`, userId);
    }
 async createGroup(userId: string, createGroupDTO:CreateGroupDTO){
    createGroupDTO.users?.push(userId)
    createGroupDTO
    const createGroupData = await this.groupRepository.createDocument(
        {
            name:createGroupDTO.name,
            users:createGroupDTO.users,
            roomId:crypto.randomUUID(),
            admins:[userId]
        }
    )
    return createGroupData
 }

 async getGroups(userId: string): Promise<HydratedDocument<IGroup>[]|null> {
  const userObjectId = new Types.ObjectId(userId);
  return this.groupRepository.findDocuments(
    {users: userObjectId});
}
async getAllFreinds(userId: string): Promise<Partial<IFriendList>[]|null> {
    const getAllFreinds = await this.friendListRepository.findDocuments({
            $or: [
                {userId: userId},
                {friendId: userId}
            ]
        },
        {},
        {lean:true,
            populate:
            [
                {path:"userId",select:"-password"},
                {path:"friendId",select:"-password"}
            ]
        }
    )
          const result = getAllFreinds?.map(f=>{
                
              if ((f.userId as IUser)._id?.toString() == userId) {
                const{userId,...rest} = f
                return {...rest,friend:rest.friendId,friendId:undefined}
              } 
              else 
              {
                const{friendId,...rest} = f
                return{...rest,friend:rest.userId,userId:undefined }
              }
             })

return result
}


/*
private messageHistory(filter: QueryFilter<IMessage>) {
  return this.messageRepository.findDocuments(filter, {}, {
    sort: { createdAt: 1, _id: 1 },
    populate: [{ path: "from", select: "firstName lastName" }]
  });
}

async getPrivateMessges(userId: string, friendId: string) {
  return this.messageHistory({
    onModel: OnModel.User,
    $or: [{ from: userId, to: friendId }, { from: friendId, to: userId }]
  });
}

async requireGroupMember(userId: string, groupId: string) {
  if (!Types.ObjectId.isValid(groupId)) throw new AppError("Invalid group", 400);
  const group = await this.groupRepository.findOneDocument({ _id: groupId, users: userId });
  if (!group) throw new AppError("Group unavailable", 403);
  return group;
}

async getGroupMessges(userId: string, groupId: string) {
  await this.requireGroupMember(userId, groupId);
  return this.messageHistory({ to: groupId, onModel: OnModel.Group });
}


   */



async getPrivateMessges (userId:string,friendId:string){
  const messages =await this.messageRepository.findDocuments(
    {$or:
        [
            {from:userId,to:friendId},
             {from:friendId,to:userId},

        ]
    },
    {},
    {
        populate:[
            {path:"from",select:"-password"},
            {path:"to",select:"-password"}
        ]
    }
)
return messages

}


async getGroupMessges (userId:string,groupId:string){
  const messages =await this.messageRepository.findDocuments(
    { to:groupId},
    {},
    {
        populate:[
            {path:"from",select:"-password"},
        ]
    }
)
return messages

}

async saveMessage(userId: string, data: {
    text: string,
    to: string,
    onModel: OnModel
}) {
  const msg =await this.messageRepository.createDocument({
    from: userId,
    to: data.to,
    text: data.text,
    onModel: data.onModel
  })
  return msg
}
}