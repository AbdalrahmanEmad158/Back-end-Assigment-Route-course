import type { z } from "zod";
import type {
  commentParamsSchema, createCommentSchema, getCommentsQuerySchema,
  postParamsSchema, updateCommentSchema,
} from "./dto.zod";

export type CreateCommentDto = z.output<typeof createCommentSchema>;
export type UpdateCommentDto = z.output<typeof updateCommentSchema>;
export type PostParamsDto = z.output<typeof postParamsSchema>;
export type CommentParamsDto = z.output<typeof commentParamsSchema>;
export type GetCommentsQueryDto = z.output<typeof getCommentsQuerySchema>;

export type CommentResponseDto = {
  id: string;
  postId: string;
  userId: string;
  parentId: string | null;
  content: string;
  reactionsCounts: number;
  createdAt: Date;
  updatedAt: Date;
};
