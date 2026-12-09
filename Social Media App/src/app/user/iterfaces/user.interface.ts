import { Types } from "mongoose";
import { genderEnums, providerEnums } from "../../auth/enums/enums";
import { roleEnums } from "../../../lib/enums/role.enums";

export interface IUser {
    _id?: Types.ObjectId;
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
    provider?: providerEnums;
    isVerified?: boolean;
    dop?: Date;
    gender?: genderEnums;
    role?: roleEnums;
    isDeleted?: boolean;
    twoStepVerfication?: boolean;
    profilePicPath?: string;
    coverImagePaths?: string[];
    cvPath?: string;
     changeCredentialTime?: Date
      FCMTokens?: string[];
}