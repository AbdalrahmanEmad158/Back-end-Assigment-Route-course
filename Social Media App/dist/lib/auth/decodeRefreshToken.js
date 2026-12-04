"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeRefreshMiddleWare = decodeRefreshMiddleWare;
const errors_js_1 = require("../../app/auth/errors.js");
const token_1 = require("../../app/auth/utils/token");
const tokenTypes_Enums_1 = require("../enums/tokenTypes.Enums");
async function decodeRefreshMiddleWare(req, res, next) {
    try {
        const refreshToken = req.cookies?.refresh_token || req.headers?.reftoken;
        if (!refreshToken) {
            throw errors_js_1.noTokenProvided;
        }
        const { data, JwtSecretKeyUse } = await (0, token_1.decodeToken)(refreshToken, tokenTypes_Enums_1.tokenTypesEnums.REFRESH_TOKEN);
        req.refreshTokenDecodedData = data;
        next();
    }
    catch (error) {
        next(error);
    }
}
