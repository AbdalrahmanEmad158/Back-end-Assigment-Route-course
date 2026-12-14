import { randomUUID } from "node:crypto";
import type { UpdateQuery } from "mongoose";
import sharp from "sharp";
import { inject, injectable } from "tsyringe";
import { TOKENS } from "../../../lib/di/tokens";
import type { ICloudProvider } from "../../../pkg/cloud/cloud.interface";
import { logger } from "../../../pkg/logger/logger";
import type { CreatePostDto, GetPostsQueryDto, PostResponseDto, UpdatePostDto } from "../dto/dto";
import {
  conflictingImage, emptyPost, emptyUpdate, imageUnavailable, invalidImage,
  notPostOwner, postChanged, postNotFound,
} from "../errors";
import type { IPost } from "../interface/post.interface";
import type { PostDocument } from "../model/post.model";
import type { PostRepository } from "../repository/post.repository";

@injectable()
export class PostService {
  constructor(
    @inject(TOKENS.PostRepository) private readonly posts: PostRepository,
    @inject(TOKENS.CloudProvider) private readonly cloud: ICloudProvider,
  ) {}

  private async upload(file: Express.Multer.File, userId: string) {
    let format: string;
    try {
      const image = sharp(file.buffer, { limitInputPixels: 36_000_000 });
      const metadata = await image.metadata();
      if (metadata.format !== "jpeg" && metadata.format !== "png") throw invalidImage;
      format = metadata.format;
      if (file.mimetype !== "image/" + format) throw invalidImage;
      await image.stats(); // Decode the pixels so a valid header alone is insufficient.
    } catch {
      throw invalidImage;
    }
    try {
      return await this.cloud.uploadFile(
        { ...file, originalname: randomUUID() + "." + format }, "posts/" + userId,
      );
    } catch {
      throw imageUnavailable;
    }
  }

  private async cleanup(key: string) {
    try {
      await this.cloud.deleteFile(key);
    } catch {
      logger.error("Post image cleanup failed", { key });
    }
  }

  private async readUrl(key?: string) {
    if (!key) return undefined;
    try {
      return await this.cloud.generateReadUrl(key);
    } catch {
      throw imageUnavailable;
    }
  }

  private response(post: PostDocument, image?: string): PostResponseDto {
    return {
      id: post._id.toString(),
      userId: post.userId.toString(),
      content: post.content,
      image,
      visibility: post.visibility,
      allowsComments: post.allowsComments,
      commentsCounts: post.commentsCounts,
      reactionsCounts: post.reactionsCounts,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  private async ownedPost(postId: string, userId: string) {
    const post = await this.posts.findActivePostById(postId);
    if (!post) throw postNotFound;
    if (!post.userId.equals(userId)) throw notPostOwner;
    return post;
  }

  async createPost(dto: CreatePostDto, userId: IPost["userId"], file?: Express.Multer.File) {
    if (!dto.content && !file) throw emptyPost;
    const image = file && await this.upload(file, userId.toString());
    try {
      const url = await this.readUrl(image);
      const post = await this.posts.createDocument({
        userId, image, content: dto.content || undefined,
        allowsComments: dto.allowsComments, visibility: dto.visibility,
      });
      return this.response(post, url);
    } catch (error) {
      if (image) await this.cleanup(image);
      throw error;
    }
  }

  async getPosts(query: GetPostsQueryDto) {
    const [posts, total] = await Promise.all([
      this.posts.findActivePosts(query), this.posts.countActivePosts(),
    ]);
    const data = await Promise.all(posts.map(async post =>
      this.response(post, await this.readUrl(post.image))));
    return { data, pagination: { ...query, total, totalPages: Math.ceil(total / query.limit) } };
  }

  async getPostById(postId: string) {
    const post = await this.posts.findActivePostById(postId);
    if (!post) throw postNotFound;
    return this.response(post, await this.readUrl(post.image));
  }

  async updatePost(postId: string, userId: string, dto: UpdatePostDto, file?: Express.Multer.File) {
    const post = await this.ownedPost(postId, userId);
    const { content, allowsComments, visibility, removeImage } = dto;
    if (file && removeImage) throw conflictingImage;
    if (content === undefined && allowsComments === undefined && visibility === undefined &&
        !file && !removeImage) throw emptyUpdate;
    if (!(content ?? post.content) && !file && (removeImage || !post.image)) throw emptyPost;

    const replacement = file && await this.upload(file, userId);
    const set: Partial<IPost> = {};
    const unset: { content?: 1; image?: 1 } = {};
    if (content) set.content = content;
    if (content === "") unset.content = 1;
    if (allowsComments !== undefined) set.allowsComments = allowsComments;
    if (visibility !== undefined) set.visibility = visibility;
    if (replacement) set.image = replacement;
    if (removeImage) unset.image = 1;
    const update: UpdateQuery<IPost> = { $set: set, $unset: unset };

    let updated: PostDocument;
    let url: string | undefined;
    try {
      url = await this.readUrl(removeImage ? undefined : replacement ?? post.image);
      const saved = await this.posts.updateOwnedPost(post, userId, update);
      if (!saved) throw postChanged;
      updated = saved;
    } catch (error) {
      if (replacement) await this.cleanup(replacement);
      throw error;
    }
    if (post.image && (replacement || removeImage)) await this.cleanup(post.image);
    return this.response(updated, url);
  }

  async deletePost(postId: string, userId: string) {
    const post = await this.ownedPost(postId, userId);
    if (!await this.posts.softDeleteOwnedPost(post, userId)) throw postChanged;
    return { id: postId };
  }
}
