/**
 * BLINDAJE DEFENSIVO DE CABECERAS HTTP & ANTI-FINGERPRINTING
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 07
 */

function securityHeaders(req, res, next) {
  // Purgar cabeceras que delatan tecnologías internas
  res.removeHeader("X-Powered-By");
  res.removeHeader("Server");
  res.removeHeader("x-nextjs-cache");

  // Inyectar escudos defensivos HTTP
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  next();
}

module.exports = { securityHeaders };

