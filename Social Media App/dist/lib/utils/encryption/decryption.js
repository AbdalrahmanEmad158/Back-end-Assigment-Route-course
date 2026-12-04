"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decrypt = decrypt;
const node_crypto_1 = require("node:crypto");
const env_1 = require("../../confiq/env");
function isHex(value) {
    return value.length > 0 && value.length % 2 === 0 && /^[0-9a-f]+$/i.test(value);
}
function decrypt(ciphertext) {
    const [ivHex, encryptedText, ...extraParts] = ciphertext.split(":");
    if (!ivHex || !encryptedText || extraParts.length > 0 || !isHex(ivHex) || !isHex(encryptedText)) {
        throw new Error("Invalid encrypted value format.");
    }
    const encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY || env_1.env.security.encryption.encryptionKey, "hex");
    if (encryptionKey.length !== env_1.env.security.encryption.encryptionKeyLength) {
        throw new Error("ENCRYPTION_KEY must be a hexadecimal value with the specified length.");
    }
    const iv = Buffer.from(ivHex, "hex");
    const decipher = (0, node_crypto_1.createDecipheriv)("aes-256-cbc", encryptionKey, iv);
    return decipher.update(encryptedText, "hex", "utf8") + decipher.final("utf8");
}
