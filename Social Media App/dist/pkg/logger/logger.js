"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
class Logger {
    static instance;
    constructor() {
        if (!Logger.instance) {
            Logger.instance = this;
        }
        return Logger.instance;
    }
    log(level, message, metadata = {}) {
        const messageObject = {
            level,
            message,
            timestamp: new Date().toISOString(),
            ...metadata,
        };
        console.log(JSON.stringify(messageObject));
    }
    error(message, metadata = {}) {
        this.log("error", message, metadata);
    }
    debug(message, metadata = {}) {
        this.log("debug", message, metadata);
    }
    info(message, metadata = {}) {
        this.log("info", message, metadata);
    }
}
exports.logger = new Logger();
