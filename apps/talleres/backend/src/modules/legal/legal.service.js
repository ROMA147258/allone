/**
 * SERVICIO DE DOMINIO: CONSENTIMIENTO Y AUDITORÍA INMUTABLE (LEY N° 29733)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 08
 */

const fs = require("fs");
const path = require("path");

const AUDIT_FILE = path.resolve(__dirname, "../../../data/legal_consent_audit.json");

class LegalService {
  static getAuditRecords() {
    try {
      if (!fs.existsSync(AUDIT_FILE)) return [];
      const content = fs.readFileSync(AUDIT_FILE, "utf8");
      return JSON.parse(content);
    } catch {
      return [];
    }
  }

  static registrarConsentimiento({ dni, nombre, tipo, ip, terminosVersion = "1.0", privacidadVersion = "1.0" }) {
    if (!dni) throw new Error("DNI es requerido para registrar trazabilidad de consentimiento.");

    const records = this.getAuditRecords();
    const entry = {
      id: "CONSENT-" + Date.now(),
      acceptedAt: new Date().toISOString(),
      dni: String(dni).trim(),
      nombre: String(nombre || "").trim(),
      tipo: tipo || "GENERAL",
      ip: ip || "127.0.0.1",
      terminosVersion,
      privacidadVersion,
      metodo: "explicit_checkbox_consent",
      normativa: "Ley N° 29733 (Protección de Datos Personales - Perú)"
    };

    records.push(entry);

    // Escritura atómica
    const tempFile = `${AUDIT_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), "utf8");
    fs.renameSync(tempFile, AUDIT_FILE);

    return entry;
  }
}

module.exports = { LegalService };

