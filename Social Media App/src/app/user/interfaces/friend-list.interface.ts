import {Types} from "mongoose";
import { IUser } from "./user.interface";

export interface IFriendList {
    userId: string | Types.ObjectId |IUser;
    friendId: string | Types.ObjectId|IUser;
    createdAt?: Date;
}