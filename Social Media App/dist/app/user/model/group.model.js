"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Group = void 0;
const mongoose_1 = require("mongoose");
const schema = new mongoose_1.Schema({
    roomId: { type: String, required: true },
    name: { type: String, required: true },
    users: [{ type: mongoose_1.Schema.Types.ObjectId, ref: 'User' }],
    admins: [{ type: mongoose_1.Schema.Types.ObjectId, ref: 'User' }],
}, {
    timestamps: true
});
exports.Group = (0, mongoose_1.model)("Group", schema);
