import type { RequestHandler } from "express";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import validateBody from "../../../lib/validation/validation";
import { noTokenProvided } from "../../auth/errors";
import type {
  CommentParamsDto, CreateCommentDto, GetCommentsQueryDto, PostParamsDto, UpdateCommentDto,
} from "../dto/dto";
import {
  commentParamsSchema, createCommentSchema, getCommentsQuerySchema, postParamsSchema, updateCommentSchema,
} from "../dto/dto.zod";
import type { CommentService } from "../service/comment.service";

@injectable()
export class CommentController {
  constructor(@inject(TOKENS.CommentService) private readonly service: CommentService) {}

  createComment: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const { postId }: PostParamsDto = validateBody(postParamsSchema, req.params);
    const dto: CreateCommentDto = validateBody(createCommentSchema, req.body ?? {});
    const data = await this.service.createComment(postId, req.user._id, dto);
    res.status(201).json({ success: true, message: "Comment created", data });
  };

  getComments: RequestHandler = async (req, res) => {
    const { postId }: PostParamsDto = validateBody(postParamsSchema, req.params);
    const query: GetCommentsQueryDto = validateBody(getCommentsQuerySchema, req.query);
    const result = await this.service.getComments(postId, query);
    res.json({ success: true, message: "Comments retrieved", ...result });
  };

  getCommentById: RequestHandler = async (req, res) => {
    const params: CommentParamsDto = validateBody(commentParamsSchema, req.params);
    const data = await this.service.getCommentById(params);
    res.json({ success: true, message: "Comment retrieved", data });
  };

  getReplies: RequestHandler = async (req, res) => {
    const params: CommentParamsDto = validateBody(commentParamsSchema, req.params);
    const query: GetCommentsQueryDto = validateBody(getCommentsQuerySchema, req.query);
    const result = await this.service.getReplies(params, query);
    res.json({ success: true, message: "Replies retrieved", ...result });
  };

  updateComment: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const params: CommentParamsDto = validateBody(commentParamsSchema, req.params);
    const dto: UpdateCommentDto = validateBody(updateCommentSchema, req.body ?? {});
    const data = await this.service.updateComment(params, req.user._id, dto);
    res.json({ success: true, message: "Comment updated", data });
  };

  deleteComment: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const params: CommentParamsDto = validateBody(commentParamsSchema, req.params);
    const data = await this.service.deleteComment(params, req.user._id);
    res.json({ success: true, message: "Comment deleted", data });
  };
}
