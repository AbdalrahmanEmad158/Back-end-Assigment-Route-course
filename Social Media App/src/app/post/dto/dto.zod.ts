import { z } from "zod";
import { PostVisibility } from "../enums/post.enums";

const booleanField = z.union([z.boolean(), z.literal("true"), z.literal("false")])
  .transform(value => value === true || value === "true");

export const createPostSchema = z.strictObject({
  content: z.string().trim().max(200).optional(),
  allowsComments: booleanField.optional(),
  visibility: z.literal(PostVisibility.PUBLIC, { error: "Only public posts are currently supported" }).optional(),
});

export const updatePostSchema = createPostSchema.extend({
  removeImage: booleanField.optional(),
});

export const postIdSchema = z.object({
  postId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid post ID"),
});

const positiveInt = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int().positive());
export const getPostsQuerySchema = z.strictObject({
  page: positiveInt.default(1),
  limit: positiveInt.pipe(z.number().max(50)).default(10),
}).refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), {
  path: ["page"], message: "Page is too large",
});
