"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
require("reflect-metadata");
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const route_1 = __importDefault(require("./route"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const error_handler_1 = require("./lib/error/error.handler");
const correlationId_1 = __importDefault(require("./pkg/correlation/correlationId"));
function createApp() {
    const app = (0, express_1.default)();
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.use((0, cookie_parser_1.default)());
    app.use(correlationId_1.default);
    app.get('/health', (req, res) => {
        console.log(`Hit on port: ${process.env.PORT}`);
        res.status(200).json({ status: 'ok', port: process.env.PORT });
    });
    app.use('/api', route_1.default);
    app.use(error_handler_1.invalidRouteErrorHandler);
    app.use(error_handler_1.globalErrorHandler);
    return app;
}
