import { Types } from "mongoose";
import { genderEnums, providerEnums } from "../enums/enums";
import { roleEnums } from "../../../lib/enums/role.enums";

export interface IOtp {
    _id?: Types.ObjectId;
   code: string;
   email: string;
   expiresAt: Date;
}