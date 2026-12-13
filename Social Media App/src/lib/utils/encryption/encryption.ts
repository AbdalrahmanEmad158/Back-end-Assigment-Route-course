import { createCipheriv, randomBytes } from "node:crypto";
import { env } from "../../config/env";



export function encrypt(plainText: string): string {
  const encryptionKey = Buffer.from(
    process.env.ENCRYPTION_KEY || env.security.encryption.encryptionKey,
    "hex",
  );

  if (encryptionKey.length !== env.security.encryption.encryptionKeyLength) {
    throw new Error("ENCRYPTION_KEY must be a hexadecimal value with the specified length.");
  }

  const iv = randomBytes(env.security.encryption.ivLength);
  const cipher = createCipheriv("aes-256-cbc", encryptionKey, iv);

  const encryptedText =
    cipher.update(plainText, "utf8", "hex") + cipher.final("hex");

  return `${iv.toString("hex")}:${encryptedText}`;
}












/*

import CryptoJS from "crypto-js";
import { ENCRYPTION_KEY } from "../../common/config/config.js";

export default function encryption(text) {
  return  CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
}
  
*/
