"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPostsQuerySchema = exports.postIdSchema = exports.updatePostSchema = exports.createPostSchema = void 0;
const zod_1 = require("zod");
const post_enums_1 = require("../enums/post.enums");
const booleanField = zod_1.z.union([zod_1.z.boolean(), zod_1.z.literal("true"), zod_1.z.literal("false")])
    .transform(value => value === true || value === "true");
exports.createPostSchema = zod_1.z.strictObject({
    content: zod_1.z.string().trim().max(200).optional(),
    allowsComments: booleanField.optional(),
    visibility: zod_1.z.literal(post_enums_1.PostVisibility.PUBLIC, { error: "Only public posts are currently supported" }).optional(),
});
exports.updatePostSchema = exports.createPostSchema.extend({
    removeImage: booleanField.optional(),
});
exports.postIdSchema = zod_1.z.object({
    postId: zod_1.z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid post ID"),
});
const positiveInt = zod_1.z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(zod_1.z.int().positive());
exports.getPostsQuerySchema = zod_1.z.strictObject({
    page: positiveInt.default(1),
    limit: positiveInt.pipe(zod_1.z.number().max(50)).default(10),
}).refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), {
    path: ["page"], message: "Page is too large",
});
