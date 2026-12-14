import { type HydratedDocument, model, Schema } from "mongoose";
import type { IComment } from "../interface/comment.interface";

export type CommentDocument = HydratedDocument<IComment>;

const commentSchema = new Schema<IComment>({
  content: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true, immutable: true },
  parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null, immutable: true },
  reactionsCounts: { type: Number, min: 0, default: 0 },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

// Both lists use the same index, scanning in opposite directions.
commentSchema.index({ postId: 1, parentId: 1, isDeleted: 1, createdAt: -1, _id: -1 });

export const commentModel = model<IComment>("Comment", commentSchema);
