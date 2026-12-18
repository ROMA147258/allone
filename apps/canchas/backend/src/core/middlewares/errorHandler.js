/**
 * MANEJADOR CENTRALIZADO DE ERRORES (Zero Tech-Exposure)
 */

function errorHandler(err, req, res, next) {
  // Log detallado seguro en consola de servidor
  console.error("❌ [API ERROR]:", {
    message: err.message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Mensaje amigable al cliente sin exponer datos del sistema
  const status = err.statusCode || 500;
  const clientMessage =
    status === 500
      ? "Ocurrió un inconveniente temporal al procesar su solicitud. Por favor intente nuevamente."
      : err.message;

  res.status(status).json({
    success: false,
    error: clientMessage
  });
}

module.exports = { errorHandler };

