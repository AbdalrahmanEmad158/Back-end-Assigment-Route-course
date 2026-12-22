"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockList = void 0;
const mongoose_1 = require("mongoose");
const schema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
    blockedUserId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
    timestamps: {
        createdAt: true,
    }
});
exports.BlockList = (0, mongoose_1.model)('BlockList', schema);
