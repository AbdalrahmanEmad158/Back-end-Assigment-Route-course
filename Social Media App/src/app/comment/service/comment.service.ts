import type { ClientSession, Types } from "mongoose";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import { postNotFound } from "../../post/errors";
import type { PostDocument } from "../../post/model/post.model";
import type { PostRepository } from "../../post/repository/post.repository";
import type {
  CommentParamsDto, CommentResponseDto, CreateCommentDto, GetCommentsQueryDto, UpdateCommentDto,
} from "../dto/dto";
import {
  commentChanged, commentDeleteForbidden, commentNotFound, commentsDisabled,
  notCommentOwner, parentCommentNotFound,
} from "../errors";
import type { CommentDocument } from "../model/comment.model";
import type { CommentRepository } from "../repository/comment.repository";

@injectable()
export class CommentService {
  constructor(
    @inject(TOKENS.CommentRepository) private readonly comments: CommentRepository,
    @inject(TOKENS.PostRepository) private readonly posts: PostRepository,
  ) {}

  private response(comment: CommentDocument): CommentResponseDto {
    return {
      id: comment._id.toString(),
      postId: comment.postId.toString(),
      userId: comment.userId.toString(),
      parentId: comment.parentId?.toString() ?? null,
      content: comment.content,
      reactionsCounts: comment.reactionsCounts,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  private async activePost(postId: string, session?: ClientSession) {
    const post = await this.posts.findActivePostById(postId, session);
    if (!post) throw postNotFound;
    return post;
  }

  private async activeComment(
    { postId, commentId }: CommentParamsDto,
    session?: ClientSession,
    missing = commentNotFound,
  ) {
    const comment = await this.comments.findActiveCommentById(postId, commentId, session);
    if (!comment) throw missing;
    if (comment.parentId && !await this.comments.hasActiveRoot(comment, session)) {
      throw parentCommentNotFound;
    }
    return comment;
  }

  private async changeCount(post: PostDocument, delta: number, session: ClientSession) {
    if (post.commentsCounts + delta < 0) throw commentChanged;
    const result = await this.posts.changeCommentCount(post, delta, session);
    if (!result.modifiedCount) throw commentChanged;
  }

  createComment(postId: string, userId: Types.ObjectId, dto: CreateCommentDto) {
    return this.comments.transaction(async session => {
      const post = await this.activePost(postId, session);
      if (!post.allowsComments) throw commentsDisabled;

      const parent = dto.parentId
        ? await this.activeComment({ postId, commentId: dto.parentId }, session, parentCommentNotFound)
        : null;
      if (parent) {
        const locked = await this.comments.lockParent(parent, session);
        if (!locked.modifiedCount) throw commentChanged;
      }

      const comment = await this.comments.createComment({
        postId: post._id, userId, content: dto.content, parentId: parent?._id ?? null,
      }, session);
      await this.changeCount(post, 1, session);
      return this.response(comment);
    });
  }

  private async list(postId: string, query: GetCommentsQueryDto, parentId?: string) {
    const [items, total] = await Promise.all([
      parentId ? this.comments.findActiveReplies(postId, parentId, query)
        : this.comments.findActiveComments(postId, query),
      parentId ? this.comments.countActiveReplies(postId, parentId)
        : this.comments.countActiveComments(postId),
    ]);
    return {
      data: items.map(comment => this.response(comment)),
      pagination: { ...query, total, totalPages: Math.ceil(total / query.limit) },
    };
  }

  async getComments(postId: string, query: GetCommentsQueryDto) {
    await this.activePost(postId);
    return this.list(postId, query);
  }

  async getReplies({ postId, commentId }: CommentParamsDto, query: GetCommentsQueryDto) {
    await this.activePost(postId);
    await this.activeComment({ postId, commentId }, undefined, parentCommentNotFound);
    return this.list(postId, query, commentId);
  }

  async getCommentById(params: CommentParamsDto) {
    await this.activePost(params.postId);
    return this.response(await this.activeComment(params));
  }

  async updateComment(params: CommentParamsDto, userId: Types.ObjectId, dto: UpdateCommentDto) {
    await this.activePost(params.postId);
    const comment = await this.activeComment(params);
    if (!comment.userId.equals(userId)) throw notCommentOwner;

    const saved = await this.comments.updateOwnedComment(comment, userId.toString(), dto.content);
    if (!saved) throw commentChanged;
    return this.response(saved);
  }

  deleteComment(params: CommentParamsDto, userId: Types.ObjectId) {
    return this.comments.transaction(async session => {
      const post = await this.activePost(params.postId, session);
      const comment = await this.activeComment(params, session);
      if (!comment.userId.equals(userId) && !post.userId.equals(userId)) {
        throw commentDeleteForbidden;
      }

      const removed = await this.comments.softDeleteComment(comment, session);
      if (!removed.modifiedCount) throw commentChanged;
      const descendants = await this.comments.softDeleteDescendants(comment, session);
      await this.changeCount(post, -(removed.modifiedCount + descendants), session);
      return { id: comment._id.toString() };
    });
  }
}
