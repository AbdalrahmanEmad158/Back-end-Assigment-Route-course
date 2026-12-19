import type { Types } from "mongoose";
import type { PostVisibility } from "../enums/post.enums";
import { IUser } from "../../user/interfaces/user.interface";

export interface IPost {
  content?: string;
  image?: string;
  userId: Types.ObjectId;
  user?:IUser
  visibility: PostVisibility;
  commentsCounts: number;
  reactionsCounts: number;
  allowsComments: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
