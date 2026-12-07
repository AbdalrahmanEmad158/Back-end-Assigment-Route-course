"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_service_1 = __importDefault(require("../service/user.service"));
class UserController {
    userService = user_service_1.default;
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
        }
    };
}
exports.default = new UserController();
