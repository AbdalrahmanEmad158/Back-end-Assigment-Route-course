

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

userRouter.post('/save-token', authGuard, userController.saveFcmToken);

userRouter.post('/send-notification', authGuard, userController.sendNotification);
