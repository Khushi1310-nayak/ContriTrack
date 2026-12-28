import crypto from "crypto";

/**
 * Encryption format v2 (current): aes-256-gcm, authenticated.
 *   "v2:<ivHex>:<authTagHex>:<cipherHex>"
 * Legacy v1 ciphertexts (aes-256-cbc, "iv:cipher") still decrypt for
 * backward compatibility; all new writes use GCM. Rows are upgraded
 * opportunistically whenever the plaintext is re-encrypted on save
 * (e.g. GitHub token refresh/reconnect).
 */
const GCM_IV_LENGTH = 12;
const CBC_IV_LENGTH = 16; // legacy only

function getSecret(): string {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "ENCRYPTION_KEY environment variable is missing or too short (minimum 16 characters required)."
    );
  }
  return secret;
}

function getEncryptionKey(): Buffer {
  return crypto.createHash("sha256").update(getSecret()).digest();
}

/** Purpose-separated key for HMAC state signing (never the encryption key). */
function getSigningKey(): Buffer {
  return crypto.createHash("sha256").update(`state-signing:${getSecret()}`).digest();
}

/** Legacy signing key kept only to verify in-flight tokens during migration. */
function getLegacySigningKey(): Buffer {
  return getEncryptionKey();
}

export function encrypt(text: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(GCM_IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v2:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

function decryptLegacy(ciphertext: string): string {
  const key = getEncryptionKey();
  const [ivHex, ...rest] = ciphertext.split(":");
  const encryptedHex = rest.join(":");
  if (!ivHex || !encryptedHex) {
    throw new Error("Malformed encrypted payload.");
  }
  const iv = Buffer.from(ivHex, "hex");
  if (iv.length !== CBC_IV_LENGTH) {
    throw new Error("Malformed legacy IV.");
  }
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function decrypt(text: string): string {
  if (!text) {
    throw new Error("Invalid encrypted payload format.");
  }

  if (text.startsWith("v2:")) {
    const parts = text.split(":");
    if (parts.length !== 4) {
      throw new Error("Malformed v2 encrypted payload.");
    }
    const [, ivHex, tagHex, cipherHex] = parts;
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(cipherHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  }

  // Legacy CBC ciphertexts minted before the GCM migration.
  if (!text.includes(":")) {
    throw new Error("Invalid encrypted payload format.");
  }
  return decryptLegacy(text);
}

/**
 * Signs an arbitrary JSON payload with HMAC-SHA256.
 * Uses a purpose-separated signing key derived from ENCRYPTION_KEY.
 */
export function signStatePayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningKey()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 signed state string and returns the parsed payload or null.
 * Accepts signatures from the current signing key, then (briefly) the legacy
 * key so tokens minted just before this deploy finish their short TTL.
 */
export function verifyStatePayload<T>(token: string): T | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, providedSig] = token.split(".");
  if (!encoded || !providedSig) return null;

  const provided = Buffer.from(providedSig);
  const matches = (key: Buffer) => {
    const expected = Buffer.from(
      crypto.createHmac("sha256", key).update(encoded).digest("base64url")
    );
    return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  };

  if (!matches(getSigningKey()) && !matches(getLegacySigningKey())) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
