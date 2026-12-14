import type { Types } from "mongoose";

export interface IComment {
  content: string;
  userId: Types.ObjectId;
  postId: Types.ObjectId;
  parentId: Types.ObjectId | null;
  reactionsCounts: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
