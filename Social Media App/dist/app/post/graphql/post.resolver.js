"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.addPostResolver = void 0;
const mongoose_1 = require("mongoose");
const container_1 = __importDefault(require("../../../lib/di/container"));
const tokens_1 = require("../../../lib/di/tokens");
const errors_1 = require("../errors");
const guard_1 = require("../../../lib/auth/guard");
const postService = container_1.default.resolve(tokens_1.TOKENS.PostService);
const userRepository = container_1.default.resolve(tokens_1.TOKENS.UserRepository);
const addPostResolver = async function (parent, args, context) {
    const payload = (0, guard_1.graphQlAuthGuard)(context);
    const userId = new mongoose_1.Types.ObjectId(payload.sub);
    const post = await postService.createPost(args, userId);
    if (!post) {
        throw errors_1.postNotCreated;
    }
    const user = userRepository.findOneDocument({ _id: userId });
    post.user = user;
    return { message: "post created successful", success: true, data: post };
};
exports.addPostResolver = addPostResolver;
