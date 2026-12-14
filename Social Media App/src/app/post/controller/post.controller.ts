import type { RequestHandler } from "express";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import validateBody from "../../../lib/validation/validation";
import type { CreatePostDto, GetPostsQueryDto, PostIdDto, UpdatePostDto } from "../dto/dto";
import { createPostSchema, getPostsQuerySchema, postIdSchema, updatePostSchema } from "../dto/dto.zod";
import type { PostService } from "../service/post.service";
import { noTokenProvided } from "../../auth/errors";

@injectable()
export class PostController {
  constructor(@inject(TOKENS.PostService) private readonly service: PostService) {}

  createPost: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const dto: CreatePostDto = validateBody(createPostSchema, req.body ?? {});
    const data = await this.service.createPost(dto, req.user._id, req.file);
    res.status(201).json({ success: true, message: "Post created", data });
  };

  getPosts: RequestHandler = async (req, res) => {
    const query: GetPostsQueryDto = validateBody(getPostsQuerySchema, req.query);
    const result = await this.service.getPosts(query);
    res.json({ success: true, message: "Posts retrieved", ...result });
  };

  getPostById: RequestHandler = async (req, res) => {
    const { postId }: PostIdDto = validateBody(postIdSchema, req.params);
    const data = await this.service.getPostById(postId);
    res.json({ success: true, message: "Post retrieved", data });
  };

  updatePost: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const { postId }: PostIdDto = validateBody(postIdSchema, req.params);
    const dto: UpdatePostDto = validateBody(updatePostSchema, req.body ?? {});
    const data = await this.service.updatePost(postId, req.user._id.toString(), dto, req.file);
    res.json({ success: true, message: "Post updated", data });
  };

  deletePost: RequestHandler = async (req, res) => {
    if (!req.user?._id) throw noTokenProvided;
    const { postId }: PostIdDto = validateBody(postIdSchema, req.params);
    const data = await this.service.deletePost(postId, req.user._id.toString());
    res.json({ success: true, message: "Post deleted", data });
  };
}
