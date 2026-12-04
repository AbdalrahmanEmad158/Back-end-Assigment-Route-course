"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
const mongoose_1 = __importDefault(require("mongoose"));
const user_model_js_1 = require("../../app/user/model/user.model.js");
const logger_1 = require("../../pkg/logger/logger");
const env_1 = require("../confiq/env");
async function connectDB() {
    const databaseUrl = env_1.env.db.atlas.url || env_1.env.db.url;
    try {
        await mongoose_1.default.connect(databaseUrl);
        await user_model_js_1.userModel.syncIndexes();
        logger_1.logger.info("MongoDB connected successfully");
    }
    catch (error) {
        logger_1.logger.error("MongoDB connection failed", {
            error: error instanceof Error ? error.message : String(error),
        });
        throw new Error("Failed to connect to MongoDB", { cause: error });
    }
}
