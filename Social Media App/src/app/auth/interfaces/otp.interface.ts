import { Types } from "mongoose";
import { Gender, AuthProvider } from "../enums/enums";
import { Role } from "../../../lib/enums/role.enums";

export interface IOtp {
    _id?: Types.ObjectId;
   code: string;
   email: string;
   expiresAt: Date;
}
