/**
 * MIDDLEWARES DE SEGURIDAD Y RATE LIMITING
 * Blindaje contra ataques web comunes (XSS, Clickjacking, Fuerza bruta, DoS)
 */

// In-Memory Rate Limiter simple y eficaz
const requestCounts = new Map();

function rateLimiter({ windowMs = 60000, max = 100, message = "Demasiadas peticiones. Intente más tarde." }) {
  return (req, res, next) => {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
    const now = Date.now();
    const entry = requestCounts.get(ip) || { count: 0, resetTime: now + windowMs };

    if (now > entry.resetTime) {
      entry.count = 1;
      entry.resetTime = now + windowMs;
    } else {
      entry.count++;
    }

    requestCounts.set(ip, entry);

    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        error: message
      });
    }

    next();
  };
}

// Limpieza periódica de IPs expiradas
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of requestCounts.entries()) {
    if (now > data.resetTime) {
      requestCounts.delete(ip);
    }
  }
}, 300000);

// Cabeceras estrictas de seguridad (estilo Helmet)
function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // CSP permitiendo scripts de Izipay Sandbox y Supabase
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://sandbox-checkout.izipay.pe https://cdn.jsdelivr.net; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com data:; " +
    "img-src 'self' data: https: blob:; " +
    "connect-src 'self' https://sandbox-api-pw.izipay.pe https://*.supabase.co http://localhost:* http://127.0.0.1:*; " +
    "frame-src 'self' https://maps.google.com https://www.google.com https://sandbox-checkout.izipay.pe;"
  );
  next();
}

module.exports = {
  rateLimiter,
  securityHeaders
};

