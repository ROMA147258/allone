/**
 * REPOSITORIO DE DATOS DE TALLERES & PERSISTENCIA ATÓMICA
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 04
 */

const fs = require("fs");
const path = require("path");

const STORE_PATH = path.resolve(__dirname, "../../../data/talleres_store.json");
const INSCRIPCIONES_PATH = path.resolve(__dirname, "../../../data/inscripciones.json");

class TalleresRepository {
  static getTalleres() {
    try {
      if (!fs.existsSync(STORE_PATH)) return [];
      const content = fs.readFileSync(STORE_PATH, "utf8");
      return JSON.parse(content);
    } catch (err) {
      console.error("❌ Error leyendo talleres_store.json:", err.message);
      return [];
    }
  }

  static saveTalleres(talleres) {
    // Escritura atómica mediante archivo temporal para prevenir corrupción
    const tempPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(talleres, null, 2), "utf8");
    fs.renameSync(tempPath, STORE_PATH);
  }

  static getInscripciones() {
    try {
      if (!fs.existsSync(INSCRIPCIONES_PATH)) return [];
      const content = fs.readFileSync(INSCRIPCIONES_PATH, "utf8");
      return JSON.parse(content);
    } catch (err) {
      console.error("❌ Error leyendo inscripciones.json:", err.message);
      return [];
    }
  }

  static saveInscripcion(inscripcion) {
    const inscripciones = this.getInscripciones();
    inscripciones.push(inscripcion);
    const tempPath = `${INSCRIPCIONES_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(inscripciones, null, 2), "utf8");
    fs.renameSync(tempPath, INSCRIPCIONES_PATH);
    return inscripcion;
  }
}

module.exports = { TalleresRepository };

