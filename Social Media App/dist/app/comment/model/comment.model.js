"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentModel = void 0;
const mongoose_1 = require("mongoose");
const commentSchema = new mongoose_1.Schema({
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    postId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Post", required: true, immutable: true },
    parentId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Comment", default: null, immutable: true },
    reactionsCounts: { type: Number, min: 0, default: 0 },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });
// Both lists use the same index, scanning in opposite directions.
commentSchema.index({ postId: 1, parentId: 1, isDeleted: 1, createdAt: -1, _id: -1 });
exports.commentModel = (0, mongoose_1.model)("Comment", commentSchema);
