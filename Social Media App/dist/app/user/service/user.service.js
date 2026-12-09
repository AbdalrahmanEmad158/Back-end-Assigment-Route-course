"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const user_repository_1 = require("../repository/user.repository");
const node_fs_1 = __importDefault(require("node:fs"));
const error_1 = require("../../../lib/error/error");
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
let UserService = class UserService {
    userRepository;
    cloudProvider;
    fireBaseProvider;
    constructor(userRepository, cloudProvider, fireBaseProvider) {
        this.userRepository = userRepository;
        this.cloudProvider = cloudProvider;
        this.fireBaseProvider = fireBaseProvider;
    }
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
    getFcmToken = async (fcmToken, userId) => {
        const user = await this.userRepository.findOneDocument({ _id: userId });
        if (!user) {
            throw new Error("User not found");
        }
        this.userRepository.findOneAndUpdateDocument({ _id: user._id }, { $addToSet: { FCMTokens: fcmToken } });
        return "success save token";
    };
    sendNotification = async (userId, title, body) => {
        const user = await this.userRepository.findOneDocument({ _id: userId });
        if (!user) {
            throw new Error("User not found");
        }
        if (!user.FCMTokens?.[0]) {
            throw new error_1.AppError("there is no fcm token assign to this user", 400);
        }
        console.log("test : ", user?.FCMTokens[0]);
        await this.fireBaseProvider.send(user?.FCMTokens[0], title, body);
        return "succes send notification";
    };
};
exports.UserService = UserService;
exports.UserService = UserService = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.UserRepository)),
    __param(1, (0, tsyringe_1.inject)(tokens_1.TOKENS.CloudProvider)),
    __param(2, (0, tsyringe_1.inject)(tokens_1.TOKENS.FirebaseProvider)),
    __metadata("design:paramtypes", [user_repository_1.UserRepository, Object, Object])
], UserService);
