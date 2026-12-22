"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Message = void 0;
const mongoose_1 = require("mongoose");
const message_interface_1 = require("../interfaces/message.interface");
const schema = new mongoose_1.Schema({
    text: { type: String, required: true },
    from: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    to: { type: mongoose_1.Schema.Types.ObjectId, refPath: 'onModel', required: true },
    onModel: { type: String, required: true, enum: message_interface_1.OnModel }
}, { timestamps: true });
schema.index({ to: 1, onModel: 1, createdAt: -1 });
schema.index({ from: 1, to: 1, createdAt: -1 });
exports.Message = (0, mongoose_1.model)('Message', schema);
