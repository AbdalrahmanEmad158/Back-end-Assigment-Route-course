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
exports.CommentController = void 0;
const tsyringe_1 = require("tsyringe");
const tokens_1 = require("../../../lib/di/tokens");
const validation_1 = __importDefault(require("../../../lib/validation/validation"));
const errors_1 = require("../../auth/errors");
const dto_zod_1 = require("../dto/dto.zod");
let CommentController = class CommentController {
    service;
    constructor(service) {
        this.service = service;
    }
    createComment = async (req, res) => {
        if (!req.user?._id)
            throw errors_1.noTokenProvided;
        const { postId } = (0, validation_1.default)(dto_zod_1.postParamsSchema, req.params);
        const dto = (0, validation_1.default)(dto_zod_1.createCommentSchema, req.body ?? {});
        const data = await this.service.createComment(postId, req.user._id, dto);
        res.status(201).json({ success: true, message: "Comment created", data });
    };
    getComments = async (req, res) => {
        const { postId } = (0, validation_1.default)(dto_zod_1.postParamsSchema, req.params);
        const query = (0, validation_1.default)(dto_zod_1.getCommentsQuerySchema, req.query);
        const result = await this.service.getComments(postId, query);
        res.json({ success: true, message: "Comments retrieved", ...result });
    };
    getCommentById = async (req, res) => {
        const params = (0, validation_1.default)(dto_zod_1.commentParamsSchema, req.params);
        const data = await this.service.getCommentById(params);
        res.json({ success: true, message: "Comment retrieved", data });
    };
    getReplies = async (req, res) => {
        const params = (0, validation_1.default)(dto_zod_1.commentParamsSchema, req.params);
        const query = (0, validation_1.default)(dto_zod_1.getCommentsQuerySchema, req.query);
        const result = await this.service.getReplies(params, query);
        res.json({ success: true, message: "Replies retrieved", ...result });
    };
    updateComment = async (req, res) => {
        if (!req.user?._id)
            throw errors_1.noTokenProvided;
        const params = (0, validation_1.default)(dto_zod_1.commentParamsSchema, req.params);
        const dto = (0, validation_1.default)(dto_zod_1.updateCommentSchema, req.body ?? {});
        const data = await this.service.updateComment(params, req.user._id, dto);
        res.json({ success: true, message: "Comment updated", data });
    };
    deleteComment = async (req, res) => {
        if (!req.user?._id)
            throw errors_1.noTokenProvided;
        const params = (0, validation_1.default)(dto_zod_1.commentParamsSchema, req.params);
        const data = await this.service.deleteComment(params, req.user._id);
        res.json({ success: true, message: "Comment deleted", data });
    };
};
exports.CommentController = CommentController;
exports.CommentController = CommentController = __decorate([
    (0, tsyringe_1.injectable)(),
    __param(0, (0, tsyringe_1.inject)(tokens_1.TOKENS.CommentService)),
    __metadata("design:paramtypes", [Function])
], CommentController);
