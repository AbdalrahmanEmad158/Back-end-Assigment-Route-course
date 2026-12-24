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
const errors_1 = require("../errors");
const friend_request_repository_1 = require("../repository/friend-request.repository");
const block_list_repository_1 = require("../repository/block-list.repository");
const friend_list_repository_1 = require("../repository/friend-list.repository");
const group_repository_1 = require("../repository/group.repository");
const mongoose_1 = require("mongoose");
const message_repository_1 = require("../repository/message.repository");
let UserService = class UserService {
    userRepository;
    cloudProvider;
    fireBaseProvider;
    friendRequestRepository;
    friendListRepository;
    blockListRepository;
    cacheProvider;
    groupRepository;
    messageRepository;
    constructor(userRepository, cloudProvider, fireBaseProvider, friendRequestRepository, friendListRepository, blockListRepository, cacheProvider, groupRepository, messageRepository) {
        this.userRepository = userRepository;
        this.cloudProvider = cloudProvider;
        this.fireBaseProvider = fireBaseProvider;
        this.friendRequestRepository = friendRequestRepository;
        this.friendListRepository = friendListRepository;
        this.blockListRepository = blockListRepository;
        this.cacheProvider = cacheProvider;
        this.groupRepository = groupRepository;
        this.messageRepository = messageRepository;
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
            throw errors_1.userNotFound;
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
            throw errors_1.userNotFound;
        }
        await this.userRepository.findOneAndUpdateDocument({ _id: user._id }, { $addToSet: { FCMTokens: fcmToken } });
        return "success save token";
    };
    sendNotification = async (userId, title, body) => {
        const user = await this.userRepository.findOneDocument({
            _id: userId
        });
        if (!user) {
            throw new error_1.AppError("User not found", 404);
        }
        if (!user.FCMTokens?.length) {
            throw new error_1.AppError("No FCM tokens found", 400);
        }
        let sentCount = 0;
        for (const token of user.FCMTokens) {
            try {
                await this.fireBaseProvider.send(token, title, body);
                sentCount++;
            }
            catch (error) {
                if (error.code ===
                    "messaging/registration-token-not-registered") {
                    await this.userRepository.findOneAndUpdateDocument({ _id: user._id }, { $pull: { FCMTokens: token } });
                }
                else {
                    throw error;
                }
            }
        }
        if (sentCount === 0) {
            throw new error_1.AppError("No valid FCM tokens", 400);
        }
        return "Success send notification";
    };
    createFriendRequest = async (userId, receiverId) => {
        if (userId === receiverId)
            throw new error_1.AppError('you cannot send friend request to yourself', 400);
        // check is already friends  
        const friendsKey = `friends:${userId}`;
        const isFriend = await this.cacheProvider.sIsMember(friendsKey, receiverId);
        if (isFriend)
            throw new error_1.AppError('we are already friends', 400);
        // check is blocked user
        const isBlocked1 = await this.blockListRepository.findOneDocument({
            userId: userId, blockedUserId: receiverId,
        }); // null - doc
        if (isBlocked1)
            throw new error_1.AppError('you block this account', 403);
        const isBlocked2 = await this.blockListRepository.findOneDocument({
            userId: receiverId, blockedUserId: userId,
        }); // null - doc
        if (isBlocked2)
            throw new error_1.AppError('you are blocked', 400);
        // check is already have friend request
        const friendRequest = await this.friendRequestRepository.findOneDocument({
            $or: [
                { senderId: userId, receiverId: receiverId },
                { senderId: receiverId, receiverId: userId }
            ]
        });
        if (friendRequest)
            throw new error_1.AppError('you already send a request or you already have a request ', 400);
        await this.friendRequestRepository.createDocument({
            senderId: userId,
            receiverId: receiverId,
        });
    };
    acceptRequest = async (userId, requestId) => {
        const friendRequest = await this.friendRequestRepository.findOneDocument({ _id: requestId });
        if (!friendRequest)
            throw new error_1.AppError('friend request not found', 404);
        console.log(friendRequest, "_____", userId);
        if (userId == friendRequest.senderId.toString()) {
            throw new error_1.AppError('you are not allowed to accept your request', 403);
        }
        if (userId != friendRequest.receiverId.toString()) {
            throw new error_1.AppError('you are not allowed to accept this request', 403);
        }
        await this.friendListRepository.createDocument({ userId: userId, friendId: friendRequest.senderId });
        const key1 = `friends:${userId}`;
        const key2 = `friends:${friendRequest.senderId.toString()}`;
        await this.cacheProvider.sAdd(key1, friendRequest.senderId.toString());
        await this.cacheProvider.sAdd(key2, userId);
        await this.friendRequestRepository.deleteDocument({ _id: requestId });
    };
    async declineRequest(userId, requestId) {
        // check request exists
        const friendRequest = await this.friendRequestRepository.findOneDocument({ _id: requestId });
        if (!friendRequest)
            throw new error_1.AppError('friend request not found', 404);
        // userId === receiverId
        if (userId !== friendRequest.receiverId.toString())
            throw new error_1.AppError('you are not allowed to decline this request', 403);
        // remove from friend request list
        await this.friendRequestRepository.deleteDocument({ _id: requestId });
    }
    blockUser = async (userId, blockedUserId) => {
        if (userId == blockedUserId) {
            throw new error_1.AppError('you can not block your self', 403);
        }
        const youBloke = await this.blockListRepository.findOneDocument({ userId: userId, blockedUserId: blockedUserId });
        if (youBloke) {
            throw new error_1.AppError('you are block its account already', 403);
        }
        const youAreBloked = await this.blockListRepository.findOneDocument({ userId: blockedUserId, blockedUserId: userId });
        if (youAreBloked) {
            throw new error_1.AppError('you are blocked from account already', 403);
        }
        // add to block list
        await this.blockListRepository.createDocument({ userId: userId, blockedUserId: blockedUserId });
        // remove from friend req
        await this.friendRequestRepository.deleteDocument({
            $or: [
                { senderId: userId, receiverId: blockedUserId },
                { senderId: blockedUserId, receiverId: userId }
            ]
        });
        // remove from friend list
        await this.friendListRepository.deleteDocument({
            $or: [
                { userId: userId, friendId: blockedUserId },
                { userId: blockedUserId, friendId: userId }
            ]
        });
        // remove from cache
        const key1 = `friends:${userId}`;
        const key2 = `friends:${blockedUserId}`;
        await this.cacheProvider.sRem(key1, blockedUserId);
        await this.cacheProvider.sRem(key2, userId);
    };
    unBlockUser = async (userId, blockedUserId) => {
        this.blockListRepository.deleteDocument({
            userId: userId, blockedUserId: blockedUserId
        });
    };
    async unfriend(userId, friendId) {
        const isFriend = await this.friendListRepository.findOneDocument({
            $or: [
                { userId: userId, friendId: friendId },
                { userId: friendId, friendId: userId }
            ]
        });
        if (!isFriend) {
            throw new error_1.AppError('you are not friend for this account already', 403);
        }
        await this.friendListRepository.deleteDocument({
            $or: [
                { userId: userId, friendId: friendId },
                { userId: friendId, friendId: userId }
            ]
        });
        // remove from cache
        await this.cacheProvider.sRem(`friends:${userId}`, friendId);
        await this.cacheProvider.sRem(`friends:${friendId}`, userId);
    }
    async createGroup(userId, createGroupDTO) {
        createGroupDTO.users?.push(userId);
        createGroupDTO;
        const createGroupData = await this.groupRepository.createDocument({
            name: createGroupDTO.name,
            users: createGroupDTO.users,
            roomId: crypto.randomUUID(),
            admins: [userId]
        });
        return createGroupData;
    }
    async getGroups(userId) {
        const userObjectId = new mongoose_1.Types.ObjectId(userId);
        return this.groupRepository.findDocuments({ users: userObjectId });
    }
    async getAllFreinds(userId) {
        const getAllFreinds = await this.friendListRepository.findDocuments({
            $or: [
                { userId: userId },
                { friendId: userId }
            ]
        }, {}, { lean: true,
            populate: [
                { path: "userId", select: "-password" },
                { path: "friendId", select: "-password" }
            ]
        });
        const result = getAllFreinds?.map(f => {
            if (f.userId._id?.toString() == userId) {
                const { userId, ...rest } = f;
                return { ...rest, friend: rest.friendId, friendId: undefined };
            }
            else {
                const { friendId, ...rest } = f;
                return { ...rest, friend: rest.userId, userId: undefined };
            }
        });
        return result;
    }
    /*
    private messageHistory(filter: QueryFilter<IMessage>) {
      return this.messageRepository.findDocuments(filter, {}, {
        sort: { createdAt: 1, _id: 1 },
        populate: [{ path: "from", select: "firstName lastName" }]
      });
    }
    
    async getPrivateMessges(userId: string, friendId: string) {
      return this.messageHistory({
        onModel: OnModel.User,
        $or: [{ from: userId, to: friendId }, { from: friendId, to: userId }]
      });
    }
    
    async requireGroupMember(userId: string, groupId: string) {
      if (!Types.ObjectId.isValid(groupId)) throw new AppError("Invalid group", 400);
      const group = await this.groupRepository.findOneDocument({ _id: groupId, users: userId });
      if (!group) throw new AppError("Group unavailable", 403);
      return group;
    }
    
    async getGroupMessges(userId: string, groupId: string) {
      await this.requireGroupMember(userId, groupId);
      return this.messageHistory({ to: groupId, onModel: OnModel.Group });
    }
    
    
       */
    async getPrivateMessges(userId, friendId) {
        const messages = await this.messageRepository.findDocuments({ $or: [
                { from: userId, to: friendId },
                { from: friendId, to: userId },
            ]
        }, {}, {
            populate: [
                { path: "from", select: "-password" },
                { path: "to", select: "-password" }
            ]
        });
        return messages;
    }
    async getGroupMessges(userId, groupId) {
        const messages = await this.messageRepository.findDocuments({ to: groupId }, {}, {
            populate: [
                { path: "from", select: "-password" },
            ]
        });
        return messages;
    }
    async saveMessage(userId, data) {
        const msg = await this.messageRepository.createDocument({
            from: userId,
            to: data.to,
            text: data.text,
            onModel: data.onModel
        });
        return msg;
    }
};
exports.UserService = UserService;
exports.UserService = UserService = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.UserRepository)),
    __param(1, (0, tsyringe_1.inject)(tokens_1.TOKENS.CloudProvider)),
    __param(2, (0, tsyringe_1.inject)(tokens_1.TOKENS.FirebaseProvider)),
    __param(3, (0, tsyringe_1.inject)(tokens_1.TOKENS.FriendRequestRepository)),
    __param(4, (0, tsyringe_1.inject)(tokens_1.TOKENS.FriendListRepository)),
    __param(5, (0, tsyringe_1.inject)(tokens_1.TOKENS.BlockListRepository)),
    __param(6, (0, tsyringe_1.inject)(tokens_1.TOKENS.CacheProvider)),
    __param(7, (0, tsyringe_1.inject)(tokens_1.TOKENS.GroupRepository)),
    __param(8, (0, tsyringe_1.inject)(tokens_1.TOKENS.MessageRepository)),
    __metadata("design:paramtypes", [user_repository_1.UserRepository, Object, Object, friend_request_repository_1.FriendRequestRepository, friend_list_repository_1.FriendListRepository, block_list_repository_1.BlockListRepository, Object, group_repository_1.GroupRepository, message_repository_1.MessageRepository])
], UserService);
