import { AppError } from "../../lib/error/error";

export const commentNotFound = new AppError("Comment not found", 404);
export const parentCommentNotFound = new AppError("Parent comment not found", 404);
export const commentsDisabled = new AppError("Comments are disabled on this post", 403);
export const notCommentOwner = new AppError("Only the comment author can edit this comment", 403);
export const commentDeleteForbidden = new AppError("Only the comment or post author can delete this comment", 403);
export const commentChanged = new AppError("Comment changed. Reload and try again", 409);
