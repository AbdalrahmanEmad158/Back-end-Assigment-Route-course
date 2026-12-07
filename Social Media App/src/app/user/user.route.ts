

import { Router } from "express";
import userController from "./controller/user.controller";
import { authGuard } from "../../lib/auth/guard"; 
import { multerUploadSingleFile } from "../../lib/media/multer";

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
