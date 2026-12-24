import { NextFunction,Request,Response } from "express";

import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { UserService } from "../service/user.service";
import * as userDto from "../dto/dto.zod"
import validateBody from "../../../lib/validation/validation";
import {CreateGroupDTO} from "../dto/dto"
import {CreateGroupSchema} from "../dto/dto.zod"


@injectable()
export class UserController {
  constructor(@inject(TOKENS.UserService) private readonly userService: UserService){}

  uploadProfilePicture = async (req: Request, res: Response, next: NextFunction) => {
    try {
        console.log("file : "+req.file)
      await this.userService.uploadProfilePicture(req.file as Express.Multer.File, req.user?.id);
      res.json({ message: "profile picture uploaded", success: true });
    } catch (error) {
      next(error);
    }
  };

  deleteProfilePicture = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.userService.deleteProfilePicture(req.user?.id);
      res.json({ message: "profile picture deleted", success: true });
    } catch (error) {
      next(error);
    }
    };

   generatePreSignedUrl = async(req: Request, res: Response, next: NextFunction)=>{
      try {
        const {fileName,contentType} = req.body
          const url = await this.userService.uploadProfilePicturePreSignedUrl({originalname:fileName,mimetype:contentType},req?.user?.id)
            res.json({ message: "ok", success: true ,data:url});
      } catch (error) {
        next(error)
      }
    }
 getFcmToken = async(req: Request, res: Response, next: NextFunction)=>{
      try {
        const fcmToken = req.body.fcmToken
     
        const userId = req.body.userId
         console.log(req.body,"fbody")
        const getFcmToken = await this.userService.getFcmToken(fcmToken,userId)
        console.log(req.body,"fbody")
            res.json({ message: "ok", success: true ,data:getFcmToken});
      } catch (error) {
        next(error)
      }
    }



      sendNotification = async(req: Request, res: Response, next: NextFunction)=>{
      try {
        const data = validateBody(userDto.sendNotificationDto,req.body)
        const  {userId,title,body} = data
        console.log(req.body,"fbody")
                   const sendNotification = await this.userService.sendNotification(userId,title,body)
            res.json({ message: "ok", success: true ,data:sendNotification});
      } catch (error) {
        next(error)
      }
    }


     createFriendRequest = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {receiverId} = req.body;
            const userId = req.user?._id?.toString() as string ;
            await this.userService.createFriendRequest(userId, receiverId);
            res.json({message: "Friend request sent successfully", success: true});
        } catch (error) {
            next(error);
        }
    }

      acceptFriendRequest = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {requestId} = req.params;
            const userId = req.user?._id?.toString() as string
            await this.userService.acceptRequest(userId, requestId as string);
            res.json({message: "Friend request accepted successfully", success: true});
        } catch (error) {
            next(error);
        }
    }

     declineFriendRequest = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {requestId} = req.params;
            const userId = req.user?._id?.toString() as string
            await this.userService.declineRequest(userId, requestId as string);
            res.json({message: "Friend request decline successfully", success: true});
        } catch (error) {
            next(error);
        }
    }


       blockUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {blockedUserId} = req.body;
           const userId = req.user?._id?.toString() as string
            await this.userService.blockUser(userId as string, blockedUserId as string);
            res.json({message: "block friend successfully", success: true});
        } catch (error) {
            next(error);
        }
    }


      unBlockUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {blockedUserId} = req.body;
           const userId = req.user?._id?.toString() as string
            await this.userService.unBlockUser(userId as string, blockedUserId as string);
            res.json({message: "un block friend successfully", success: true});
        } catch (error) {
            next(error);
        }
    }


       unFriend = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const {friendId} = req.body;
           const userId = req.user?._id?.toString() as string
            await this.userService.unfriend(userId as string, friendId as string);
            res.json({message: "un friend successfully", success: true});
        } catch (error) {
            next(error);
        }
    }

    createGroup = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
  try {
    const data:CreateGroupDTO = validateBody(CreateGroupSchema,req.body)
    const userId  = req.user?._id?.toString();
    const group = await this.userService.createGroup(userId!, data);
    res.json({message: "group created successfully", success: true, data: {group}});
  } catch (error) {
    next(error);
  }
}


   getMyGroups = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
  try {
   
    const userId  = req.user?._id?.toString();
    const groups = await this.userService.getGroups(userId!);
    res.json({message: "get your groups successfully", success: true, data: {groups}});
  } catch (error) {
    next(error);
  }
}

   getAllFreinds = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
  try {
   
    const userId  = req.user?._id?.toString();
    const friends = await this.userService.getAllFreinds(userId!);
    res.json({message: "get your friends successfully", success: true, data: {friends}});
  } catch (error) {
    next(error);
  }
}



 getPrivateMessges = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
  try {
   
    const userId  = req.user?._id?.toString();
    const friendId  = req.params.friendId;
    const messages = await this.userService.getPrivateMessges(userId!,friendId as string);
    res.json({message: "get Messges", success: true, data: {messages}});
  } catch (error) {
    next(error);
  }
}



 getGroupMessges = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
  try {
   
    const userId  = req.user?._id?.toString();
    const groupId  = req.params.groupId;
    const messages = await this.userService.getGroupMessges(userId!,groupId as string);
    res.json({message: "get Messges", success: true, data: {messages}});
  } catch (error) {
    next(error);
  }
}
}


