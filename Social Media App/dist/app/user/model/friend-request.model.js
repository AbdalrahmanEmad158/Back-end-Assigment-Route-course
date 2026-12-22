"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequest = void 0;
const mongoose_1 = require("mongoose");
const schema = new mongoose_1.Schema({
    senderId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    receiverId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
}, {
    timestamps: {
        updatedAt: false,
        //createdAt:true
    },
});
exports.FriendRequest = (0, mongoose_1.model)("FriendRequest", schema);
