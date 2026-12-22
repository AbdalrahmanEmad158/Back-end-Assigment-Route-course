"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendList = void 0;
const mongoose_1 = require("mongoose");
const schema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
    friendId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
}, {
    timestamps: {
        createdAt: true,
    }
});
exports.FriendList = (0, mongoose_1.model)('FriendList', schema);
