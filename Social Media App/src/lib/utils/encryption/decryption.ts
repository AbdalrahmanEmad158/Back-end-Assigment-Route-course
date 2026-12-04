import { createDecipheriv } from "node:crypto";
import { env } from "../../confiq/env";



function isHex(value: string): boolean {
  return value.length > 0 && value.length % 2 === 0 && /^[0-9a-f]+$/i.test(value);
}

export function decrypt(ciphertext: string): string {
  const [ivHex, encryptedText, ...extraParts] = ciphertext.split(":");

  if (!ivHex || !encryptedText || extraParts.length > 0 || !isHex(ivHex) || !isHex(encryptedText)) {
    throw new Error("Invalid encrypted value format.");
  }

  const encryptionKey = Buffer.from(
    process.env.ENCRYPTION_KEY || env.security.encryption.encryptionKey,
    "hex",
  );

  if (encryptionKey.length !== env.security.encryption.encryptionKeyLength) {
    throw new Error("ENCRYPTION_KEY must be a hexadecimal value with the specified length.");
  }

  const iv = Buffer.from(ivHex, "hex");
  const decipher = createDecipheriv("aes-256-cbc", encryptionKey, iv);

  return decipher.update(encryptedText, "hex", "utf8") + decipher.final("utf8");
}
