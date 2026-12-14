import type { Types } from "mongoose";
import type { PostVisibility } from "../enums/post.enums";

export interface IPost {
  content?: string;
  image?: string;
  userId: Types.ObjectId;
  visibility: PostVisibility;
  commentsCounts: number;
  reactionsCounts: number;
  allowsComments: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
