/**
 * CONTROLADOR DE RESERVAS Y AUDITORIA
 */

const { reservasService } = require("./reservas.service");

async function registrarConsentimiento(req, res) {
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
  const { dni, nombre, versionTerminos, versionPrivacidad } = req.body;
  const registro = reservasService.registrarConsentimientoLegal({
    dni,
    nombre,
    ip,
    versionTerminos,
    versionPrivacidad
  });
  return res.json({ success: true, registro });
}

async function healthCheck(req, res) {
  return res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "Reserva de Canchas y Lozas Deportivas"
  });
}

module.exports = {
  registrarConsentimiento,
  healthCheck
};

