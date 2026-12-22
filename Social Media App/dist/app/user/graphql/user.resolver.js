"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GQLUserResolver = void 0;
const container_1 = __importDefault(require("../../../lib/di/container"));
const tokens_1 = require("../../../lib/di/tokens");
const errors_1 = require("../errors");
const userRepository = container_1.default.resolve(tokens_1.TOKENS.UserRepository);
const GQLUserResolver = async function (parent, args) {
    const userId = args.id;
    const user = await userRepository.findOneDocument({ _id: userId });
    if (!user) {
        throw errors_1.userNotFound;
    }
    return user;
};
exports.GQLUserResolver = GQLUserResolver;
