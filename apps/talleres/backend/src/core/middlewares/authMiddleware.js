/**
 * MIDDLEWARE DE AUTORIZACIÓN BASADO EN JWT FIRMADO (HMAC-SHA256)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const { JwtService } = require("../security/JwtService");

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "Acceso no autorizado. Token no proporcionado."
    });
  }

  const token = authHeader.substring(7).trim();
  const decoded = JwtService.verify(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: "Sesión inválida o expirada. Vuelva a iniciar sesión."
    });
  }

  req.user = decoded;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      error: "Acceso denegado. Se requieren privilegios de Administrador."
    });
  }
  next();
}

module.exports = {
  authMiddleware,
  requireAdmin
};

