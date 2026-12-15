"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postModel = void 0;
const mongoose_1 = require("mongoose");
const post_enums_1 = require("../enums/post.enums");
const postSchema = new mongoose_1.Schema({
    content: { type: String, trim: true, maxlength: 200 },
    image: { type: String, trim: true },
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, immutable: true }, // immutable يمنع تغيير صاحب البوست بعد إنشائه عبر عمليات Mongoose المعتادة.
    visibility: { type: String, enum: Object.values(post_enums_1.PostVisibility), default: post_enums_1.PostVisibility.PUBLIC },
    isDeleted: { type: Boolean, default: false },
    commentsCounts: { type: Number, min: 0, default: 0 },
    reactionsCounts: { type: Number, min: 0, default: 0 },
    allowsComments: { type: Boolean, default: true },
}, { timestamps: true });
postSchema.pre("validate", function () {
    if (!this.content && !this.image)
        this.invalidate("content", "Text or an image is required");
});
// Preserve existing counters during the transition from the original post schema.
postSchema.pre("init", function (raw) {
    raw.commentsCounts ??= raw.commentsCount ?? 0;
    raw.reactionsCounts ??= raw.reactionsCount ?? 0;
});
postSchema.index({ isDeleted: 1, visibility: 1, createdAt: -1, _id: -1 });
postSchema.index({ userId: 1, isDeleted: 1, createdAt: -1, _id: -1 });
exports.postModel = (0, mongoose_1.model)("Post", postSchema);
