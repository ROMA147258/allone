/**
 * SERVICIO CRIPTOGRÁFICO DE TOKENS JWT Y HASHING SEGURO PBKDF2
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const crypto = require("crypto");
const { env } = require("../config/env");

class JwtService {
  /**
   * Generación de hash PBKDF2 con sal individual
   */
  static hashPassword(password, salt) {
    if (!password || !salt) return "";
    return crypto.pbkdf2Sync(password, salt, 10000, 32, "sha256").toString("hex");
  }

  /**
   * Genera sal criptográfica aleatoria
   */
  static generateSalt() {
    return crypto.randomBytes(16).toString("hex");
  }

  /**
   * Comparación en tiempo constante para mitigar ataques de temporización (Timing Attacks)
   */
  static timingSafeCompare(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Emisión de token JWT firmado con HMAC-SHA256
   */
  static sign(payload, expiresInSeconds = 28800) {
    const header = {
      alg: "HS256",
      typ: "JWT"
    };

    const now = Math.floor(Date.now() / 1000);
    const fullPayload = {
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
      iss: "mcdl-taller-api"
    };

    const b64Header = Buffer.from(JSON.stringify(header))
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const b64Payload = Buffer.from(JSON.stringify(fullPayload))
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const signature = crypto
      .createHmac("sha256", env.JWT_SECRET)
      .update(`${b64Header}.${b64Payload}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    return `${b64Header}.${b64Payload}.${signature}`;
  }

  /**
   * Verificación de firma y expiración de token JWT
   */
  static verify(token) {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [b64Header, b64Payload, signature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", env.JWT_SECRET)
      .update(`${b64Header}.${b64Payload}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    if (!this.timingSafeCompare(signature, expectedSignature)) {
      return null;
    }

    try {
      const payloadJson = Buffer.from(b64Payload, "base64").toString("utf8");
      const payload = JSON.parse(payloadJson);

      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        return null; // Expirado
      }

      return payload;
    } catch {
      return null;
    }
  }
}

module.exports = { JwtService };

