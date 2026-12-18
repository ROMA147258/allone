/**
 * MANEJADOR CENTRALIZADO DE ERRORES (DATA MINIMIZATION)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV === "development";
  console.error("❌ [API ERROR]:", err.message || err);

  const statusCode = err.status || err.statusCode || 500;
  const message =
    statusCode === 500 && !isDev
      ? "Ocurrió un error interno en el servicio. Intente nuevamente."
      : err.message || "Error interno del servidor";

  res.status(statusCode).json({
    success: false,
    error: message,
    code: err.code || "INTERNAL_ERROR"
  });
}

module.exports = { errorHandler };

