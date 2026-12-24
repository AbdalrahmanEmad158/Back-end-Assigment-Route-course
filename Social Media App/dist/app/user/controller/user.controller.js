"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
exports.UserController = void 0;
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const user_service_1 = require("../service/user.service");
const userDto = __importStar(require("../dto/dto.zod"));
const validation_1 = __importDefault(require("../../../lib/validation/validation"));
const dto_zod_1 = require("../dto/dto.zod");
let UserController = class UserController {
    userService;
    constructor(userService) {
        this.userService = userService;
    }
    uploadProfilePicture = async (req, res, next) => {
        try {
            console.log("file : " + req.file);
            await this.userService.uploadProfilePicture(req.file, req.user?.id);
            res.json({ message: "profile picture uploaded", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    deleteProfilePicture = async (req, res, next) => {
        try {
            await this.userService.deleteProfilePicture(req.user?.id);
            res.json({ message: "profile picture deleted", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    generatePreSignedUrl = async (req, res, next) => {
        try {
            const { fileName, contentType } = req.body;
            const url = await this.userService.uploadProfilePicturePreSignedUrl({ originalname: fileName, mimetype: contentType }, req?.user?.id);
            res.json({ message: "ok", success: true, data: url });
        }
        catch (error) {
            next(error);
        }
    };
    getFcmToken = async (req, res, next) => {
        try {
            const fcmToken = req.body.fcmToken;
            const userId = req.body.userId;
            console.log(req.body, "fbody");
            const getFcmToken = await this.userService.getFcmToken(fcmToken, userId);
            console.log(req.body, "fbody");
            res.json({ message: "ok", success: true, data: getFcmToken });
        }
        catch (error) {
            next(error);
        }
    };
    sendNotification = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(userDto.sendNotificationDto, req.body);
            const { userId, title, body } = data;
            console.log(req.body, "fbody");
            const sendNotification = await this.userService.sendNotification(userId, title, body);
            res.json({ message: "ok", success: true, data: sendNotification });
        }
        catch (error) {
            next(error);
        }
    };
    createFriendRequest = async (req, res, next) => {
        try {
            const { receiverId } = req.body;
            const userId = req.user?._id?.toString();
            await this.userService.createFriendRequest(userId, receiverId);
            res.json({ message: "Friend request sent successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    acceptFriendRequest = async (req, res, next) => {
        try {
            const { requestId } = req.params;
            const userId = req.user?._id?.toString();
            await this.userService.acceptRequest(userId, requestId);
            res.json({ message: "Friend request accepted successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    declineFriendRequest = async (req, res, next) => {
        try {
            const { requestId } = req.params;
            const userId = req.user?._id?.toString();
            await this.userService.declineRequest(userId, requestId);
            res.json({ message: "Friend request decline successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    blockUser = async (req, res, next) => {
        try {
            const { blockedUserId } = req.body;
            const userId = req.user?._id?.toString();
            await this.userService.blockUser(userId, blockedUserId);
            res.json({ message: "block friend successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    unBlockUser = async (req, res, next) => {
        try {
            const { blockedUserId } = req.body;
            const userId = req.user?._id?.toString();
            await this.userService.unBlockUser(userId, blockedUserId);
            res.json({ message: "un block friend successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    unFriend = async (req, res, next) => {
        try {
            const { friendId } = req.body;
            const userId = req.user?._id?.toString();
            await this.userService.unfriend(userId, friendId);
            res.json({ message: "un friend successfully", success: true });
        }
        catch (error) {
            next(error);
        }
    };
    createGroup = async (req, res, next) => {
        try {
            const data = (0, validation_1.default)(dto_zod_1.CreateGroupSchema, req.body);
            const userId = req.user?._id?.toString();
            const group = await this.userService.createGroup(userId, data);
            res.json({ message: "group created successfully", success: true, data: { group } });
        }
        catch (error) {
            next(error);
        }
    };
    getMyGroups = async (req, res, next) => {
        try {
            const userId = req.user?._id?.toString();
            const groups = await this.userService.getGroups(userId);
            res.json({ message: "get your groups successfully", success: true, data: { groups } });
        }
        catch (error) {
            next(error);
        }
    };
    getAllFreinds = async (req, res, next) => {
        try {
            const userId = req.user?._id?.toString();
            const friends = await this.userService.getAllFreinds(userId);
            res.json({ message: "get your friends successfully", success: true, data: { friends } });
        }
        catch (error) {
            next(error);
        }
    };
    getPrivateMessges = async (req, res, next) => {
        try {
            const userId = req.user?._id?.toString();
            const friendId = req.params.friendId;
            const messages = await this.userService.getPrivateMessges(userId, friendId);
            res.json({ message: "get Messges", success: true, data: { messages } });
        }
        catch (error) {
            next(error);
        }
    };
    getGroupMessges = async (req, res, next) => {
        try {
            const userId = req.user?._id?.toString();
            const groupId = req.params.groupId;
            const messages = await this.userService.getGroupMessges(userId, groupId);
            res.json({ message: "get Messges", success: true, data: { messages } });
        }
        catch (error) {
            next(error);
        }
    };
};
exports.UserController = UserController;
exports.UserController = UserController = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.UserService)),
    __metadata("design:paramtypes", [user_service_1.UserService])
], UserController);
