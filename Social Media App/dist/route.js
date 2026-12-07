"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_route_1 = require("./app/auth/auth.route");
const user_route_1 = require("./app/user/user.route");
const appRouter = (0, express_1.Router)();
appRouter.use("/auth", auth_route_1.authRouter);
appRouter.use("/user", user_route_1.userRouter);
exports.default = appRouter;
