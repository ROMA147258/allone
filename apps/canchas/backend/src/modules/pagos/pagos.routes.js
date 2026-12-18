/**
 * ENRUTADOR DE PAGOS
 */

const { Router } = require("express");
const { holdYCrearPago, cancelarHold, reintentarPago, getConfig } = require("./pagos.controller");
const { rateLimiter } = require("../../core/middlewares/security.middleware");

const router = Router();

// Rate limiting específico para pagos (máximo 25 intentos por minuto por IP)
const pagoRateLimit = rateLimiter({
  windowMs: 60000,
  max: 25,
  message: "Ha alcanzado el límite de intentos de pago por minuto. Por favor espere un momento."
});

// Rutas originales preservadas exactamente
router.post("/hold-y-crear-pago", pagoRateLimit, holdYCrearPago);
router.post("/cancelar-hold", cancelarHold);
router.post("/reintentar-pago", pagoRateLimit, reintentarPago);
router.get("/config", getConfig);
router.get("/api/config", getConfig);

module.exports = { pagosRoutes: router };

