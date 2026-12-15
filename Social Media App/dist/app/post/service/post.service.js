"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostService = void 0;
const node_crypto_1 = require("node:crypto");
const sharp_1 = __importDefault(require("sharp"));
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const logger_1 = require("../../../pkg/logger/logger");
const errors_1 = require("../errors");
let PostService = class PostService {
    posts;
    cloud;
    constructor(posts, cloud) {
        this.posts = posts;
        this.cloud = cloud;
    }
    async upload(file, userId) {
        let format;
        try {
            const image = (0, sharp_1.default)(file.buffer, { limitInputPixels: 36_000_000 });
            const metadata = await image.metadata();
            if (metadata.format !== "jpeg" && metadata.format !== "png")
                throw errors_1.invalidImage;
            format = metadata.format;
            if (file.mimetype !== "image/" + format)
                throw errors_1.invalidImage;
            await image.stats(); // Decode the pixels so a valid header alone is insufficient.
        }
        catch {
            throw errors_1.invalidImage;
        }
        try {
            return await this.cloud.uploadFile({ ...file, originalname: (0, node_crypto_1.randomUUID)() + "." + format }, "posts/" + userId);
        }
        catch {
            throw errors_1.imageUnavailable;
        }
    }
    async cleanup(key) {
        try {
            await this.cloud.deleteFile(key);
        }
        catch {
            logger_1.logger.error("Post image cleanup failed", { key });
        }
    }
    async readUrl(key) {
        if (!key)
            return undefined;
        try {
            return await this.cloud.generateReadUrl(key);
        }
        catch {
            throw errors_1.imageUnavailable;
        }
    }
    response(post, image) {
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
    async ownedPost(postId, userId) {
        const post = await this.posts.findActivePostById(postId);
        if (!post)
            throw errors_1.postNotFound;
        if (!post.userId.equals(userId))
            throw errors_1.notPostOwner;
        return post;
    }
    async createPost(dto, userId, file) {
        if (!dto.content && !file)
            throw errors_1.emptyPost;
        const image = file && await this.upload(file, userId.toString());
        try {
            const url = await this.readUrl(image);
            const post = await this.posts.createDocument({
                userId, image, content: dto.content || undefined,
                allowsComments: dto.allowsComments, visibility: dto.visibility,
            });
            return this.response(post, url);
        }
        catch (error) {
            if (image)
                await this.cleanup(image);
            throw error;
        }
    }
    async getPosts(query) {
        const [posts, total] = await Promise.all([
            this.posts.findActivePosts(query), this.posts.countActivePosts(),
        ]);
        const data = await Promise.all(posts.map(async (post) => this.response(post, await this.readUrl(post.image))));
        return { data, pagination: { ...query, total, totalPages: Math.ceil(total / query.limit) } };
    }
    async getPostById(postId) {
        const post = await this.posts.findActivePostById(postId);
        if (!post)
            throw errors_1.postNotFound;
        return this.response(post, await this.readUrl(post.image));
    }
    async updatePost(postId, userId, dto, file) {
        const post = await this.ownedPost(postId, userId);
        const { content, allowsComments, visibility, removeImage } = dto;
        if (file && removeImage)
            throw errors_1.conflictingImage;
        if (content === undefined && allowsComments === undefined && visibility === undefined &&
            !file && !removeImage)
            throw errors_1.emptyUpdate;
        if (!(content ?? post.content) && !file && (removeImage || !post.image))
            throw errors_1.emptyPost;
        const replacement = file && await this.upload(file, userId);
        const set = {};
        const unset = {};
        if (content)
            set.content = content;
        if (content === "")
            unset.content = 1;
        if (allowsComments !== undefined)
            set.allowsComments = allowsComments;
        if (visibility !== undefined)
            set.visibility = visibility;
        if (replacement)
            set.image = replacement;
        if (removeImage)
            unset.image = 1;
        const update = { $set: set, $unset: unset };
        let updated;
        let url;
        try {
            url = await this.readUrl(removeImage ? undefined : replacement ?? post.image);
            const saved = await this.posts.updateOwnedPost(post, userId, update);
            if (!saved)
                throw errors_1.postChanged;
            updated = saved;
        }
        catch (error) {
            if (replacement)
                await this.cleanup(replacement);
            throw error;
        }
        if (post.image && (replacement || removeImage))
            await this.cleanup(post.image);
        return this.response(updated, url);
    }
    async deletePost(postId, userId) {
        const post = await this.ownedPost(postId, userId);
        if (!await this.posts.softDeleteOwnedPost(post, userId))
            throw errors_1.postChanged;
        return { id: postId };
    }
};
exports.PostService = PostService;
exports.PostService = PostService = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.PostRepository)),
    __param(1, (0, tsyringe_1.inject)(tokens_1.TOKENS.CloudProvider)),
    __metadata("design:paramtypes", [Function, Object])
], PostService);
