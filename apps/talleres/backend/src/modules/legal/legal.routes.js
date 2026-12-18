/**
 * ENRUTADOR: CONSENTIMIENTO LEGAL (LEY N° 29733)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 08
 */

const { Router } = require("express");
const { LegalController } = require("./legal.controller");
const { authMiddleware, requireAdmin } = require("../../core/middlewares/authMiddleware");

const legalRoutes = Router();

legalRoutes.post("/consent", LegalController.registrarConsentimiento);
legalRoutes.get("/audit", authMiddleware, requireAdmin, LegalController.getAuditoria);

module.exports = { legalRoutes };

