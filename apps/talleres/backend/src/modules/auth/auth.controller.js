/**
 * CONTROLADOR: AUTENTICACIÓN
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const { AuthService } = require("./auth.service");

class AuthController {
  static async login(req, res, next) {
    try {
      const { identifier, password } = req.body;

      if (!identifier || !password) {
        return res.status(400).json({
          success: false,
          error: "Debe ingresar usuario y contraseña."
        });
      }

      const result = AuthService.login(identifier, password);
      return res.json({
        success: true,
        data: result
      });
    } catch (err) {
      const isBadRequest = err.message.includes("Formato") || err.message.includes("Acceso denegado");
      return res.status(isBadRequest ? 400 : 401).json({
        success: false,
        error: err.message
      });
    }
  }

  static async verify(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          error: "Token no proporcionado."
        });
      }

      const token = authHeader.substring(7).trim();
      const payload = AuthService.verifyToken(token);

      return res.json({
        success: true,
        data: {
          valid: true,
          user: {
            id: payload.sub,
            username: payload.username,
            name: payload.name,
            role: payload.role
          }
        }
      });
    } catch (err) {
      const isBadRequest = err.message.includes("Formato") || err.message.includes("Acceso denegado");
      return res.status(isBadRequest ? 400 : 401).json({
        success: false,
        error: err.message
      });
    }
  }
}

module.exports = { AuthController };

