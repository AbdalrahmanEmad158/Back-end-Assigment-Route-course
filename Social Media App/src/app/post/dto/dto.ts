import type { z } from "zod";
import type { createPostSchema, getPostsQuerySchema, postIdSchema, updatePostSchema } from "./dto.zod";
import type { IPost } from "../interface/post.interface";

export type CreatePostDto = z.output<typeof createPostSchema>;
export type UpdatePostDto = z.output<typeof updatePostSchema>;
export type PostIdDto = z.output<typeof postIdSchema>;
export type GetPostsQueryDto = z.output<typeof getPostsQuerySchema>;

export type PostResponseDto = Omit<IPost, "isDeleted" | "userId" | "image"> & {
  id: string;
  userId: string;
  image?: string;
};
