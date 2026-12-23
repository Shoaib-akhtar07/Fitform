import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export async function verifyAdminPassword(password, encodedHash) {
  const [algorithm, encodedSalt, encodedKey] = encodedHash?.split("$") ?? [];
  if (algorithm !== "scrypt" || !encodedSalt || !encodedKey) return false;

  const salt = Buffer.from(encodedSalt, "base64url");
  const expectedKey = Buffer.from(encodedKey, "base64url");
  if (salt.length < 16 || expectedKey.length !== 64) return false;

  const actualKey = await scrypt(password, salt, expectedKey.length);
  return timingSafeEqual(actualKey, expectedKey);
}

export async function hashAdminPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export function isAdminAuthConfigured(config) {
  return Boolean(
    config.ADMIN_USERNAME && config.ADMIN_PASSWORD_HASH && config.ADMIN_SESSION_SECRET,
  );
}
