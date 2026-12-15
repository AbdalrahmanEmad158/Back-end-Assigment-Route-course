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
exports.PostRepository = void 0;
const tsyringe_1 = require("tsyringe");
const abstract_repository_1 = require("../../../lib/db/abstract.repository");
const post_enums_1 = require("../enums/post.enums");
const post_model_1 = require("../model/post.model");
// Older posts have neither flag. Never expose an explicitly restricted post.
const active = {
    isDeleted: { $ne: true },
    $or: [{ visibility: post_enums_1.PostVisibility.PUBLIC }, { visibility: { $exists: false } }],
};
let PostRepository = class PostRepository extends abstract_repository_1.AbstractRepository {
    constructor() {
        super(post_model_1.postModel);
    }
    findActivePostById(postId, session) {
        return this.model.findOne({ ...active, _id: postId }).session(session ?? null).exec();
    }
    // Read and write in the same transaction. Hydration also handles legacy commentsCount.
    changeCommentCount(post, delta, session) {
        return this.model.updateOne({ ...active, _id: post._id, ...(delta > 0 && { allowsComments: { $ne: false } }) }, { $set: { commentsCounts: post.commentsCounts + delta } }, { session, runValidators: true, timestamps: false }).exec();
    }
    findActivePosts({ page, limit }) {
        return this.model.find(active).sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit).limit(limit).exec();
    }
    countActivePosts() {
        return this.model.countDocuments(active).exec();
    }
    // Reject a concurrent edit rather than deleting an image another write still uses.
    updateOwnedPost(post, userId, update) {
        return this.findOneAndUpdateDocument({ ...active, _id: post._id, userId, __v: post.__v ?? { $exists: false } }, { ...update, $inc: { __v: 1 } });
    }
    softDeleteOwnedPost(post, userId) {
        return this.updateOwnedPost(post, userId, { $set: { isDeleted: true } });
    }
};
exports.PostRepository = PostRepository;
exports.PostRepository = PostRepository = __decorate([
    (0, tsyringe_1.injectable)(),
    __metadata("design:paramtypes", [])
], PostRepository);
