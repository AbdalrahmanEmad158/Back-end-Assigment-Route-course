"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Otp = void 0;
const mongoose_1 = require("mongoose");
const otpSchema = new mongoose_1.Schema({
    code: {
        type: String,
        required: true,
        length: 6
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 0 }
    }
}, {
    timestamps: {
        createdAt: true,
        updatedAt: false
    }
});
//otpSchema.index({createdAt : 1},{expireAfterSeconds:10*60})
exports.Otp = (0, mongoose_1.model)("Otp", otpSchema);
