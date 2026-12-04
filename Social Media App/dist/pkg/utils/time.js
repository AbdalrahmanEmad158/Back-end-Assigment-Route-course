"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toMs = toMs;
exports.toSecounds = toSecounds;
function toMs(time, unit) {
    switch (unit) {
        case 's':
            return time * 1000;
        case 'm':
            return time * 60 * 1000;
        case 'h':
            return time * 60 * 60 * 1000;
        case 'd':
            return time * 24 * 60 * 60 * 1000;
        default:
            return time;
    }
}
function toSecounds(time, unit) {
    switch (unit) {
        case 'ms':
            return time / 1000;
        case 'm':
            return time * 60;
        case 'h':
            return time * 60 * 60;
        case 'd':
            return time * 60 * 60 * 24;
        default:
            return time;
    }
}
