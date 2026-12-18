/**
 * DOBLE RATE LIMITING DEFENSIVO (ANTI-FUERZA BRUTA & ANTI-DOS)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const ipRequests = new Map();
const loginRequests = new Map();

function cleanOldEntries(map, windowMs) {
  const now = Date.now();
  for (const [ip, data] of map.entries()) {
    if (now - data.resetTime > windowMs) {
      map.delete(ip);
    }
  }
}

// Limpieza periódica cada 5 minutos (con unref para permitir terminación limpia)
const cleanupTimer = setInterval(() => {
  cleanOldEntries(ipRequests, 60000);
  cleanOldEntries(loginRequests, 60000);
}, 300000);
if (cleanupTimer.unref) {
  cleanupTimer.unref();
}

function rateLimitMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || "127.0.0.1";
  const now = Date.now();

  // 1. Rate Limit Estricto para Login (15 req/min)
  if (req.path.includes("/auth/login") && req.method === "POST") {
    let loginData = loginRequests.get(ip);
    if (!loginData || now - loginData.resetTime > 60000) {
      loginData = { count: 1, resetTime: now };
    } else {
      loginData.count++;
    }
    loginRequests.set(ip, loginData);

    if (loginData.count > 15) {
      return res.status(429).json({
        success: false,
        error: "Demasiados intentos de acceso. Espere un minuto antes de reintentar."
      });
    }
  }

  // 2. Rate Limit Global (300 req/min)
  let globalData = ipRequests.get(ip);
  if (!globalData || now - globalData.resetTime > 60000) {
    globalData = { count: 1, resetTime: now };
  } else {
    globalData.count++;
  }
  ipRequests.set(ip, globalData);

  if (globalData.count > 300) {
    return res.status(429).json({
      success: false,
      error: "Límite de solicitudes superado. Intente nuevamente en unos instantes."
    });
  }

  next();
}

module.exports = { rateLimitMiddleware };
