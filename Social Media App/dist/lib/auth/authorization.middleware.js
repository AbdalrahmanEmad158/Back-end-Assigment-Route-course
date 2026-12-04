"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizationMiddleWare = void 0;
const error_js_1 = require("../error/error.js");
const authorizationMiddleWare = (allowedRoles) => {
    return (req, res, next) => {
        const role = req?.user?.role;
        if (!allowedRoles.includes(role)) {
            throw new error_js_1.AppError("you donot have permission to access this resourse", 403);
        }
        next();
    };
};
exports.authorizationMiddleWare = authorizationMiddleWare;
