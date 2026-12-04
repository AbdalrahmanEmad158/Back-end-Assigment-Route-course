"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.comparePassword = comparePassword;
const argon2_1 = __importDefault(require("argon2"));
async function hashPassword(password) {
    return argon2_1.default.hash(password);
}
async function comparePassword(password, hashedPassword) {
    return argon2_1.default.verify(hashedPassword, password);
}
