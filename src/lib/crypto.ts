import crypto from "crypto";

const IV_LENGTH = 16; // AES-256-CBC IV length in bytes

function getDerivedKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "ENCRYPTION_KEY environment variable is missing or too short (minimum 16 characters required)."
    );
  }
  return crypto.createHash("sha256").update(secret).digest();
}

export function encrypt(text: string): string {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(text, "utf8");
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decrypt(text: string): string {
  if (!text || !text.includes(":")) {
    throw new Error("Invalid encrypted payload format.");
  }
  const key = getDerivedKey();
  const [ivHex, ...rest] = text.split(":");
  const encryptedHex = rest.join(":");
  if (!ivHex || !encryptedHex) {
    throw new Error("Malformed encrypted payload.");
  }
  const iv = Buffer.from(ivHex, "hex");
  const encryptedText = Buffer.from(encryptedHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Signs an arbitrary JSON payload with HMAC-SHA256 using ENCRYPTION_KEY.
 */
export function signStatePayload(payload: object): string {
  const key = getDerivedKey();
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 signed state string and returns the parsed payload or null.
 */
export function verifyStatePayload<T>(token: string): T | null {
  if (!token || !token.includes(".")) return null;
  const key = getDerivedKey();
  const [encoded, providedSig] = token.split(".");
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
