"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCommentSchema = exports.createCommentSchema = exports.getCommentsQuerySchema = exports.commentParamsSchema = exports.postParamsSchema = void 0;
const zod_1 = require("zod");
const dto_zod_1 = require("../../post/dto/dto.zod");
const commentId = zod_1.z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid comment ID");
const content = zod_1.z.string().trim().min(1).max(200);
exports.postParamsSchema = dto_zod_1.postIdSchema;
exports.commentParamsSchema = exports.postParamsSchema.extend({ commentId });
exports.getCommentsQuerySchema = dto_zod_1.getPostsQuerySchema;
exports.createCommentSchema = zod_1.z.strictObject({
    content,
    parentId: commentId.optional(),
});
exports.updateCommentSchema = zod_1.z.strictObject({ content });
