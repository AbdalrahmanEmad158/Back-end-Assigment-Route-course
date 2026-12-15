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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentRepository = void 0;
const tsyringe_1 = require("tsyringe");
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const comment_model_1 = require("../model/comment.model");
let CommentRepository = class CommentRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(comment_model_1.commentModel);
    }
    transaction(work) {
        return this.model.db.transaction(work);
    }
    createComment(data, session) {
        return new this.model(data).save({ session });
    }
    findActiveCommentById(postId, commentId, session) {
        return this.model.findOne({ _id: commentId, postId, isDeleted: false })
            .session(session ?? null).exec();
    }
    async hasActiveRoot(comment, session) {
        // Each node has one parent. A broken or cyclic chain cannot reach a live root.
        const active = { postId: comment.postId, isDeleted: false };
        const query = this.model.aggregate([
            { $match: { ...active, _id: comment._id } },
            { $graphLookup: {
                    from: this.model.collection.name,
                    startWith: "$parentId",
                    connectFromField: "parentId",
                    connectToField: "_id",
                    restrictSearchWithMatch: active,
                    as: "ancestors",
                } },
            { $match: { ancestors: { $elemMatch: { parentId: null } } } },
            { $project: { _id: 1 } },
        ]);
        if (session)
            query.session(session);
        return (await query.exec()).length > 0;
    }
    list(postId, parentId, { page, limit }) {
        const direction = parentId ? 1 : -1;
        return this.model.find({ postId, parentId, isDeleted: false })
            .sort({ createdAt: direction, _id: direction })
            .skip((page - 1) * limit).limit(limit).exec();
    }
    findActiveComments(postId, query) {
        return this.list(postId, null, query);
    }
    findActiveReplies(postId, parentId, query) {
        return this.list(postId, parentId, query);
    }
    countActiveComments(postId) {
        return this.model.countDocuments({ postId, parentId: null, isDeleted: false }).exec();
    }
    countActiveReplies(postId, parentId) {
        return this.model.countDocuments({ postId, parentId, isDeleted: false }).exec();
    }
    current(comment) {
        return {
            _id: comment._id, postId: comment.postId, userId: comment.userId,
            isDeleted: false, __v: comment.__v,
        };
    }
    // A concurrent parent deletion must conflict with a new reply in this transaction.
    lockParent(parent, session) {
        return this.model.updateOne(this.current(parent), { $inc: { __v: 1 } }, {
            session,
            timestamps: false //لأن إضافة شخص ردًا على تعليقي لا تعني أنني عدلت محتوى تعليقي.
        }).exec();
    }
    updateOwnedComment(comment, userId, content) {
        return this.findOneAndUpdateDocument({ ...this.current(comment), userId }, { $set: { content }, $inc: { __v: 1 } });
    }
    softDeleteComment(comment, session) {
        return this.model.updateOne(this.current(comment), { $set: { isDeleted: true }, $inc: { __v: 1 } }, { session }).exec();
    }
    async softDeleteDescendants(comment, session) {
        const active = { postId: comment.postId, isDeleted: false };
        const pending = [comment._id];
        const batchSize = 500;
        let removed = 0;
        // Walk the branch in batches without building the whole tree in memory.
        while (pending.length) {
            const parents = pending.splice(-batchSize);
            const children = await this.model.find({ ...active, parentId: { $in: parents } })
                .select("_id").limit(batchSize).session(session).lean().exec();
            if (!children.length)
                continue;
            const ids = children.map(child => child._id);
            const result = await this.model.updateMany({ ...active, _id: { $in: ids } }, { $set: { isDeleted: true }, $inc: { __v: 1 } }, { session }).exec();
            removed += result.modifiedCount;
            // A full batch may have more siblings. Already deleted children are filtered out.
            if (children.length === batchSize)
                pending.push(...parents);
            pending.push(...ids);
        }
        return removed;
    }
};
exports.CommentRepository = CommentRepository;
exports.CommentRepository = CommentRepository = __decorate([
    (0, tsyringe_1.injectable)(),
    __metadata("design:paramtypes", [])
], CommentRepository);
