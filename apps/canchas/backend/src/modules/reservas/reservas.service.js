/**
 * SERVICIO DE RESERVAS Y AUDITORIA LEGAL
 */

const fs = require("fs");
const path = require("path");

const AUDIT_FILE = path.join(__dirname, "../../data/legal_consent_audit.json");

class ReservasService {
  registrarConsentimientoLegal({ dni, nombre, ip, versionTerminos = "1.0", versionPrivacidad = "1.0" }) {
    try {
      let registros = [];
      if (fs.existsSync(AUDIT_FILE)) {
        const contenido = fs.readFileSync(AUDIT_FILE, "utf-8");
        registros = contenido ? JSON.parse(contenido) : [];
      }

      const nuevoRegistro = {
        id: "AUDIT-" + Date.now(),
        dni: dni || "ANONIMO",
        nombre: nombre || "CIUDADANO",
        ip: ip || "127.0.0.1",
        versionTerminos,
        versionPrivacidad,
        metodo: "explicit_checkbox_consent",
        ley: "Ley N° 29733 - Perú",
        acceptedAt: new Date().toISOString()
      };

      registros.push(nuevoRegistro);
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(registros, null, 2), "utf-8");
      return nuevoRegistro;
    } catch (err) {
      console.error("Error al registrar auditoría legal:", err);
      return null;
    }
  }
}

const reservasService = new ReservasService();
module.exports = { reservasService };

