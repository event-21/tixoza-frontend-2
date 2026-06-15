import crypto from "crypto";

/**
 * Hashes a plaintext password string using SHA-256 for simple, secure validation.
 */
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}
export default hashPassword;
