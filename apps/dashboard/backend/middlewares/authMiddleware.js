/**
 * MIDDLEWARE DE AUTENTICACIÓN Y CONTROL RBAC JERÁRQUICO
 * Blueprint Maestro: Secciones 4.5, 5.6, 5.7, 5.8
 */

const authService = require('../services/authService');

function authMiddleware(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, message: 'Acceso no autorizado: Token ausente.' }));
        return false;
    }

    const token = authHeader.substring(7).trim();
    const decoded = authService.verifyToken(token);

    if (!decoded) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, message: 'Sesión no válida o expirada.' }));
        return false;
    }

    // Inyección forzosa desde la firma criptográfica (Anti-Mass Assignment)
    req.user = decoded;
    return true;
}

function requireRole(allowedRoles = []) {
    return (req, res) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                message: 'Acceso denegado: Privilegios insuficientes para realizar esta operación.'
            }));
            return false;
        }
        return true;
    };
}

module.exports = {
    authMiddleware,
    requireRole
};
