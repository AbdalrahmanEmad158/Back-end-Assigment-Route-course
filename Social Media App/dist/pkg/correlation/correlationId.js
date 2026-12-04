"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = correlationId;
const node_crypto_1 = require("node:crypto");
function correlationId(req, res, next) {
    const requestCorrelationId = req.get("X-Correlation-ID");
    const id = requestCorrelationId || (0, node_crypto_1.randomUUID)();
    req.correlationId = id;
    res.setHeader("X-Correlation-ID", id);
    next();
}
