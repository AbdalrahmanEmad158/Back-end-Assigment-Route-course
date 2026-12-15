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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentService = void 0;
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const errors_1 = require("../../post/errors");
const errors_2 = require("../errors");
let CommentService = class CommentService {
    comments;
    posts;
    constructor(comments, posts) {
        this.comments = comments;
        this.posts = posts;
    }
    response(comment) {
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
    async activePost(postId, session) {
        const post = await this.posts.findActivePostById(postId, session);
        if (!post)
            throw errors_1.postNotFound;
        return post;
    }
    async activeComment({ postId, commentId }, session, missing = errors_2.commentNotFound) {
        const comment = await this.comments.findActiveCommentById(postId, commentId, session);
        if (!comment)
            throw missing;
        if (comment.parentId && !await this.comments.hasActiveRoot(comment, session)) {
            throw errors_2.parentCommentNotFound;
        }
        return comment;
    }
    async changeCount(post, delta, session) {
        if (post.commentsCounts + delta < 0)
            throw errors_2.commentChanged;
        const result = await this.posts.changeCommentCount(post, delta, session);
        if (!result.modifiedCount)
            throw errors_2.commentChanged;
    }
    createComment(postId, userId, dto) {
        return this.comments.transaction(async (session) => {
            const post = await this.activePost(postId, session);
            if (!post.allowsComments)
                throw errors_2.commentsDisabled;
            const parent = dto.parentId
                ? await this.activeComment({ postId, commentId: dto.parentId }, session, errors_2.parentCommentNotFound)
                : null;
            if (parent) {
                const locked = await this.comments.lockParent(parent, session);
                if (!locked.modifiedCount)
                    throw errors_2.commentChanged;
            }
            const comment = await this.comments.createComment({
                postId: post._id, userId, content: dto.content, parentId: parent?._id ?? null,
            }, session);
            await this.changeCount(post, 1, session);
            return this.response(comment);
        });
    }
    async list(postId, query, parentId) {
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
    async getComments(postId, query) {
        await this.activePost(postId);
        return this.list(postId, query);
    }
    async getReplies({ postId, commentId }, query) {
        await this.activePost(postId);
        await this.activeComment({ postId, commentId }, undefined, errors_2.parentCommentNotFound);
        return this.list(postId, query, commentId);
    }
    async getCommentById(params) {
        await this.activePost(params.postId);
        return this.response(await this.activeComment(params));
    }
    async updateComment(params, userId, dto) {
        await this.activePost(params.postId);
        const comment = await this.activeComment(params);
        if (!comment.userId.equals(userId))
            throw errors_2.notCommentOwner;
        const saved = await this.comments.updateOwnedComment(comment, userId.toString(), dto.content);
        if (!saved)
            throw errors_2.commentChanged;
        return this.response(saved);
    }
    deleteComment(params, userId) {
        return this.comments.transaction(async (session) => {
            const post = await this.activePost(params.postId, session);
            const comment = await this.activeComment(params, session);
            if (!comment.userId.equals(userId) && !post.userId.equals(userId)) {
                throw errors_2.commentDeleteForbidden;
            }
            const removed = await this.comments.softDeleteComment(comment, session);
            if (!removed.modifiedCount)
                throw errors_2.commentChanged;
            const descendants = await this.comments.softDeleteDescendants(comment, session);
            await this.changeCount(post, -(removed.modifiedCount + descendants), session);
            return { id: comment._id.toString() };
        });
    }
};
exports.CommentService = CommentService;
exports.CommentService = CommentService = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.CommentRepository)),
    __param(1, (0, tsyringe_1.inject)(tokens_1.TOKENS.PostRepository)),
    __metadata("design:paramtypes", [Function, Function])
], CommentService);
