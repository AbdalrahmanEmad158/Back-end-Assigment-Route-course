import { NextFunction,Request,Response } from "express";

import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { UserService } from "../service/user.service";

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
        
      }
    }
}


