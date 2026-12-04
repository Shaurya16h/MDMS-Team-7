import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 32).toString("hex");
}

export function matchesPassword(password, stored) {
  if (typeof password !== "string" || password.length > 256 || !stored)
    return false;
  const [salt, digest] = stored.split(":");
  return timingSafeEqual(
    scryptSync(password, salt, 32),
    Buffer.from(digest, "hex"),
  );
}
