import { JwtPayload } from "jsonwebtoken";
import { IUser } from "../../app/user/interfaces/user.interface";

// reopen
declare module "express-serve-static-core" {
   interface Request {
    user?: Partial<IUser>&JwtPayload
     correlationId?: string;
     refreshTokenDecodedData?: Partial<IUser>&JwtPayload
     accessTokenDecodedData?: Partial<IUser>&JwtPayload
    
   }
}