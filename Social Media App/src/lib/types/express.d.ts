import type { UserDocument } from "../../app/user/model/user.model";
import { TokenPayload } from "../interface/userPayload.interface";

export {};

declare module "express-serve-static-core" {
  interface Request {
    user?: UserDocument;
    correlationId?: string;
    refreshTokenDecodedData?: TokenPayload;
    accessTokenDecodedData?: TokenPayload;

  }
}
