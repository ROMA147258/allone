/**
 * SERVICIO DE DOMINIO: AUTENTICACIÓN Y GESTIÓN DE IDENTIDAD
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const fs = require("fs");
const path = require("path");
const { JwtService } = require("../../core/security/JwtService");
const { env } = require("../../core/config/env");

let ValidationRules;
try {
  ({ ValidationRules } = require("@mcdl/shared"));
} catch (e) {
  ({ ValidationRules } = require("../../../../packages/shared/src/index.js"));
}

const USERS_FILE = path.resolve(__dirname, "../../../data/users.json");

class AuthService {
  static getUsers() {
    try {
      if (!fs.existsSync(USERS_FILE)) return [];
      const data = fs.readFileSync(USERS_FILE, "utf8");
      return JSON.parse(data);
    } catch (err) {
      console.error("❌ Error leyendo users.json:", err.message);
      return [];
    }
  }

  static login(identifier, password) {
    if (!identifier || !password) {
      throw new Error("Identificador y contraseña son requeridos.");
    }

    // 1. Blindaje contra Anti-Type-Juggling & Parameter Tampering
    if (typeof identifier !== "string" || typeof password !== "string") {
      throw new Error("Formato de credenciales inválido. Se requieren cadenas de texto.");
    }

    // 2. Detección activa de inyecciones tipo SQLi (' OR '1'='1' --) o XSS (<script>)
    if (
      ValidationRules.isScriptInjection(identifier) ||
      ValidationRules.containsSqlInjection(identifier) ||
      ValidationRules.isScriptInjection(password) ||
      ValidationRules.containsSqlInjection(password)
    ) {
      throw new Error("Acceso denegado: Se detectaron caracteres o patrones no permitidos (intento de inyección).");
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const cleanPass = String(password);

    const users = this.getUsers();
    const user = users.find(
      (u) =>
        u.username.toLowerCase() === cleanId ||
        (u.email && u.email.toLowerCase() === cleanId)
    );

    if (!user || !user.active) {
      throw new Error("Credenciales inválidas.");
    }

    // Comprobación de hash PBKDF2 con sal individual
    const computedHash = JwtService.hashPassword(cleanPass, user.salt);
    const isValid = JwtService.timingSafeCompare(computedHash, user.passwordHash);

    // Fallback con ADMIN_MASTER_KEY para emergencias de administración
    const isMasterKey =
      user.role === "ADMIN" &&
      env.ADMIN_MASTER_KEY &&
      JwtService.timingSafeCompare(cleanPass, env.ADMIN_MASTER_KEY);

    if (!isValid && !isMasterKey) {
      throw new Error("Credenciales inválidas.");
    }

    // Emisión de token JWT firmado
    const token = JwtService.sign({
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    });

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    };
  }

  static verifyToken(token) {
    const payload = JwtService.verify(token);
    if (!payload) {
      throw new Error("Token inválido o expirado.");
    }
    return payload;
  }
}

module.exports = { AuthService };

