import { Types } from "mongoose";
import { Gender, AuthProvider } from "../../auth/enums/enums";
import { Role } from "../../../lib/enums/role.enums";

export interface IUser {
    _id?: Types.ObjectId;
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
    provider?: AuthProvider;
    isVerified?: boolean;
    dop?: Date;
    gender?: Gender;
    role?: Role;
    isDeleted?: boolean;
    twoStepVerfication?: boolean;
    profilePicPath?: string;
    coverImagePaths?: string[];
    cvPath?: string;
     changeCredentialTime?: Date
      FCMTokens?: string[];
}
