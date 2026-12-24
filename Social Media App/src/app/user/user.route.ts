

import { Router } from "express";
import { authGuard } from "../../lib/auth/guard"; 
import { multerUploadSingleFile } from "../../lib/media/multer";
import container from "../../lib/di/container"
import { TOKENS } from "../../lib/di/tokens";
import { UserController } from "./controller/user.controller";


const userController = container.resolve<UserController>(TOKENS.UserController)
export const userRouter: Router = Router();
userRouter.patch(
  '/upload-profile-pic',
  authGuard,
  multerUploadSingleFile('pp'),
  userController.uploadProfilePicture
);

userRouter.post(
  '/get-presigned-url',
  authGuard,
  userController.generatePreSignedUrl
);

userRouter.delete(
  '/delete-profile-pic',
  authGuard,
  userController.deleteProfilePicture
);

userRouter.post('/save-token', userController.getFcmToken);

userRouter.post('/send-notification',userController.sendNotification);
userRouter.post('/create-friend-request', authGuard, userController.createFriendRequest);
userRouter.post('/accept-friend-request/:requestId', authGuard, userController.acceptFriendRequest);
userRouter.post('/decline-friend-request/:requestId', authGuard, userController.declineFriendRequest);
userRouter.post('/block-user', authGuard, userController.blockUser);
userRouter.post('/un-block-user', authGuard, userController.unBlockUser);
userRouter.post('/un-friend', authGuard, userController.unFriend);
userRouter.post('/group', authGuard, userController.createGroup);
userRouter.get('/groups', authGuard, userController.getMyGroups)
userRouter.get('/friends', authGuard, userController.getAllFreinds)
userRouter.get('/messages/private/:friendId', authGuard, userController.getPrivateMessges)
userRouter.get('/messages/group/:groupId', authGuard, userController.getGroupMessges)