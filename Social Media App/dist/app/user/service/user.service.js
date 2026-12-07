"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const init_1 = require("../../../lib/cloud/init");
const user_repository_1 = __importDefault(require("../repository/user.repository"));
const node_fs_1 = __importDefault(require("node:fs"));
const error_1 = require("../../../lib/error/error");
class UserService {
    userRepository = user_repository_1.default;
    cloudProvider = init_1.s3CloudProvide4;
    uploadProfilePicture = async (file, userId) => {
        const buffer = node_fs_1.default.readFileSync(file.path);
        file.buffer = buffer;
        console.log("file : " + file.path);
        const key = await this.cloudProvider.uploadFile(file, `users/${userId}`);
        await this.userRepository.findOneAndUpdateDocument({ _id: userId }, { profilePicPath: key });
    };
    uploadProfilePicturePreSignedUrl = async (file, userId) => {
        const url = await this.cloudProvider.generatePreSignedUrl(file, `users/${userId}`);
        return url;
    };
    deleteProfilePicture = async (userId) => {
        const user = await this.userRepository.findOneDocument({ _id: userId });
        if (!user) {
            throw new Error("User not found");
        }
        if (!user.profilePicPath) {
            throw new error_1.AppError("User does not have a profile picture", 404);
        }
        if (user && user.profilePicPath) {
            await this.cloudProvider.deleteFile(user.profilePicPath);
            await this.userRepository.findOneAndUpdateDocument({ _id: userId }, { $unset: { profilePicPath: "" } });
        }
        return;
    };
}
exports.UserService = UserService;
exports.default = new UserService();
