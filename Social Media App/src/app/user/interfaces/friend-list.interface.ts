import {Types} from "mongoose";

export interface IFriendList {
    userId: string | Types.ObjectId;
    friendId: string | Types.ObjectId;
    createdAt?: Date;
}