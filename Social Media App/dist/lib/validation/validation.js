"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = validateBody;
const zod_1 = require("zod");
const error_1 = require("../error/error");
function validateBody(dto, body) {
    const result = zod_1.z.safeParse(dto, body);
    if (result.success == false) {
        const errMessages = result.error.issues.map(issue => `${String(issue.path[0])} : ${issue.message}`);
        throw new error_1.AppError(errMessages.join(' , '), 400);
    }
    return result.data;
}
