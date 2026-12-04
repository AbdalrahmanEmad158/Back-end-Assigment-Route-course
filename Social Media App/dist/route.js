"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_route_1 = require("./app/auth/auth.route");
const appRouter = (0, express_1.Router)();
appRouter.use("/auth", auth_route_1.authRouter);
exports.default = appRouter;
