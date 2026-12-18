/**
 * ENRUTADOR DE RESERVAS
 */

const { Router } = require("express");
const { registrarConsentimiento, healthCheck } = require("./reservas.controller");

const router = Router();

router.get("/health", healthCheck);
router.post("/legal/consentimiento", registrarConsentimiento);

module.exports = { reservasRoutes: router };

