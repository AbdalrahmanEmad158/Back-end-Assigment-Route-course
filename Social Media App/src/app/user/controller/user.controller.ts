import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { requireUser } from "../../../lib/auth/requireUser";
import { TOKENS } from "../../../lib/di/tokens";
import { AppError } from "../../../lib/error/error";
import { validate } from "../../../lib/validation/validation";
import type { UserService } from "../service/user.service";
import * as schemas from "../validation/user.validation";

@injectable()
export class UserController {
  constructor(@inject(TOKENS.UserService) private readonly userService: UserService) {}

  uploadProfilePicture = async (req: Request, res: Response) => {
    const user = requireUser(req);
    if (!req.file) throw new AppError("Profile picture is required", 400);
    await this.userService.uploadProfilePicture(req.file, user._id.toString());
    res.json({ message: "profile picture uploaded", success: true });
  };

  deleteProfilePicture = async (req: Request, res: Response) => {
    await this.userService.deleteProfilePicture(requireUser(req)._id.toString());
    res.json({ message: "profile picture deleted", success: true });
  };

  generatePreSignedUrl = async (req: Request, res: Response) => {
    const user = requireUser(req);
    const { body } = validate({ body: schemas.presignedUrlSchema }, req);
    const url = await this.userService.uploadProfilePicturePreSignedUrl(
      { originalname: body.fileName, mimetype: body.contentType },
      user._id.toString()
    );
    res.json({ message: "ok", success: true, data: url });
  };

  saveFcmToken = async (req: Request, res: Response) => {
    const user = requireUser(req);
    const { body } = validate({ body: schemas.saveFcmTokenSchema }, req);
    const data = await this.userService.saveFcmToken(body.fcmToken, user._id.toString());
    res.json({ message: "ok", success: true, data });
  };

  sendNotification = async (req: Request, res: Response) => {
    const { body } = validate({ body: schemas.sendNotificationSchema }, req);
    const data = await this.userService.sendNotification(body.userId, body.title, body.body);
    res.json({ message: "ok", success: true, data });
  };
}
