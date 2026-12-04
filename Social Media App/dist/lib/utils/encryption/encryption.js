"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encrypt = encrypt;
const node_crypto_1 = require("node:crypto");
const env_1 = require("../../confiq/env");
function encrypt(plainText) {
    const encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY || env_1.env.security.encryption.encryptionKey, "hex");
    if (encryptionKey.length !== env_1.env.security.encryption.encryptionKeyLength) {
        throw new Error("ENCRYPTION_KEY must be a hexadecimal value with the specified length.");
    }
    const iv = (0, node_crypto_1.randomBytes)(env_1.env.security.encryption.ivLength);
    const cipher = (0, node_crypto_1.createCipheriv)("aes-256-cbc", encryptionKey, iv);
    const encryptedText = cipher.update(plainText, "utf8", "hex") + cipher.final("hex");
    return `${iv.toString("hex")}:${encryptedText}`;
}
/*

import CryptoJS from "crypto-js";
import { ENCRYPTION_KEY } from "../../common/config/config.js";

export default function encryption(text) {
  return  CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
}
  
*/ 
