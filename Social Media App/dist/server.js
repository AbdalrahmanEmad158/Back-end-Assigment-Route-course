"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const node_http_1 = __importDefault(require("node:http"));
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const logger_1 = require("./pkg/logger/logger");
const connection_1 = require("./lib/db/connection");
const env_1 = require("./lib/confiq/env");
const redisClient_1 = require("./lib/cacheRedis/redisClient");
const init_1 = require("./lib/notification/init");
const socket_1 = require("./lib/socket-io/socket");
const app = (0, app_1.createApp)();
const server = node_http_1.default.createServer(app);
async function startServer() {
    try {
        await (0, connection_1.connectDB)();
        (0, socket_1.initSocket)(server);
        server.listen(process.env.PORT || env_1.env.port, () => {
            logger_1.logger.info(`Server is running on port ${process.env.PORT || env_1.env.port}`);
        });
        await (0, redisClient_1.redisConnection)();
        await init_1.initnodemailer.nodeMailerConnection();
    }
    catch (error) {
        logger_1.logger.error("Error starting server:", {
            error: error instanceof Error ? error.message : String(error),
        });
        process.exit(1);
    }
}
async function shutDown() {
    try {
        logger_1.logger.info("Shutting down server...");
        await mongoose_1.default.disconnect();
        server.close(() => { process.exit(0); });
    }
    catch (error) {
        logger_1.logger.error("Error shutting down server:", {
            error: error instanceof Error ? error.message : String(error),
        });
        process.exit(1);
    }
}
process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
startServer();
