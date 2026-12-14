import { z } from "zod";
import { getPostsQuerySchema, postIdSchema } from "../../post/dto/dto.zod";

const commentId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid comment ID");
const content = z.string().trim().min(1).max(200);

export const postParamsSchema = postIdSchema;
export const commentParamsSchema = postParamsSchema.extend({ commentId });
export const getCommentsQuerySchema = getPostsQuerySchema;

export const createCommentSchema = z.strictObject({
  content,
  parentId: commentId.optional(),
});

export const updateCommentSchema = z.strictObject({ content });
