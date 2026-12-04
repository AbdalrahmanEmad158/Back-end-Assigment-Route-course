"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = globalErrorHandler;
exports.invalidRouteErrorHandler = invalidRouteErrorHandler;
const logger_1 = require("../../pkg/logger/logger");
function globalErrorHandler(err, req, res, next) {
    console.error("Error:", err);
    logger_1.logger.error(err.message, {
        stack: err.stack,
        correlationId: req.correlationId
    });
    if (err.isOperational) {
        return res.status(err.statusCode || 500).json({
            message: err.message,
            success: false,
            stack: err.stack
        });
    }
    else {
        return res.status(500).json({
            message: "something went wrong",
            success: false,
            stack: err.stack
        });
    }
}
function invalidRouteErrorHandler(req, res) {
    res.status(404).json({
        message: "URL or method is not correct"
    });
}
