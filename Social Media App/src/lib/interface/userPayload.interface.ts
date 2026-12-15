import { JwtPayload } from "jsonwebtoken";
import { IUser } from "../../app/user/interfaces/user.interface";

export type TUserPayload = JwtPayload & Partial<IUser>