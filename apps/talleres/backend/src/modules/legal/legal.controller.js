/**
 * CONTROLADOR: CONSENTIMIENTO LEGAL
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 08
 */

const { LegalService } = require("./legal.service");

class LegalController {
  static async registrarConsentimiento(req, res, next) {
    try {
      const ip = req.ip || req.connection.remoteAddress || "127.0.0.1";
      const record = LegalService.registrarConsentimiento({
        ...req.body,
        ip
      });
      res.status(201).json({ success: true, data: record });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getAuditoria(req, res, next) {
    try {
      const records = LegalService.getAuditRecords();
      res.json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { LegalController };

