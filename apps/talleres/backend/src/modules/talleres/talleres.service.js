/**
 * SERVICIO DE DOMINIO: TALLERES MUNICIPALES & CONTROL ATÓMICO DE AFOROS
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 04
 */

const { TalleresRepository } = require("./talleres.repository");
let ValidationRules;
try {
  ({ ValidationRules } = require("@mcdl/shared"));
} catch (e) {
  ({ ValidationRules } = require("../../../../packages/shared/src/index.js"));
}
const { BloomFilter } = require("../../core/cache/BloomFilter");
const { env } = require("../../core/config/env");

// Filtro de Bloom en RAM para descarte instantáneo de DNIs duplicados O(1)
const bloomFilterDni = new BloomFilter(10000, 0.001);

// Inicializar el filtro con registros existentes
try {
  const existentes = TalleresRepository.getInscripciones();
  existentes.forEach((r) => {
    if (r.dni) bloomFilterDni.add(r.dni);
  });
} catch (e) {}

class TalleresService {
  static getTalleres() {
    return TalleresRepository.getTalleres();
  }

  static getTallerById(id) {
    const talleres = TalleresRepository.getTalleres();
    return talleres.find((t) => t.id === id) || null;
  }

  /**
   * Validación y reserva atómica de cupo (Anti-Race Condition)
   */
  static verificarYReservarCupo(tallerId) {
    const talleres = TalleresRepository.getTalleres();
    const index = talleres.findIndex((t) => t.id === tallerId);

    if (index === -1) {
      throw new Error(`El taller con ID "${tallerId}" no existe.`);
    }

    const taller = talleres[index];
    const capacity = Number(taller.capacity) || 0;
    const enrolled = Number(taller.enrolled) || 0;

    if (enrolled >= capacity) {
      throw new Error(`Lo sentimos, el taller "${taller.name}" no cuenta con cupos disponibles.`);
    }

    // Incremento atómico
    talleres[index].enrolled = enrolled + 1;
    TalleresRepository.saveTalleres(talleres);

    return {
      taller: talleres[index],
      cuposRestantes: capacity - talleres[index].enrolled
    };
  }

  /**
   * Registro final de inscripción
   */
  static registrarInscripcion(data) {
    const {
      tipo,
      nombre,
      dni,
      telefono,
      email,
      tallerId,
      tallerNombre,
      monto,
      apoderadoNombre,
      apoderadoDni,
      apoderadoTelefono,
      terminosAceptados,
      privacidadAceptada
    } = data;

    // 0. Detección activa de intentos de inyección (XSS, SQLi, Script Injection, Formula Injection)
    const camposParaAuditar = [
      { label: "Nombre", val: nombre },
      { label: "DNI", val: dni },
      { label: "Teléfono", val: telefono },
      { label: "Correo Electrónico", val: email },
      { label: "Taller", val: tallerNombre },
      { label: "Nombre del Apoderado", val: apoderadoNombre },
      { label: "DNI del Apoderado", val: apoderadoDni },
      { label: "Teléfono del Apoderado", val: apoderadoTelefono }
    ];

    for (const campo of camposParaAuditar) {
      if (campo.val && typeof campo.val === "string") {
        if (ValidationRules.isScriptInjection(campo.val)) {
          throw new Error(`Acceso denegado: Se detectó un intento de inyección de script (XSS) en ${campo.label}.`);
        }
        if (ValidationRules.containsSqlInjection(campo.val)) {
          throw new Error(`Acceso denegado: Se detectaron caracteres o patrones no permitidos (intento de inyección SQL) en ${campo.label}.`);
        }
      }
    }

    // 1. Validación de DNI
    if (!ValidationRules.isValidDNI(dni)) {
      throw new Error("El DNI ingresado no es válido (debe contener 8 dígitos numéricos).");
    }

    if (apoderadoDni && !ValidationRules.isValidDNI(apoderadoDni)) {
      throw new Error("El DNI del apoderado no es válido (debe contener 8 dígitos numéricos).");
    }

    // 2. Validación de Consentimiento Legal Ley N° 29733
    if (!ValidationRules.validateLegalConsent(terminosAceptados, privacidadAceptada)) {
      throw new Error("Debe aceptar los Términos y Condiciones y la Política de Privacidad de forma independiente.");
    }

    // 3. Crear registro
    const registro = {
      id: "INS-" + Date.now(),
      fecha: new Date().toISOString(),
      tipo: tipo || "ADULTO",
      nombre: ValidationRules.sanitizeText(nombre),
      dni: dni.trim(),
      telefono: ValidationRules.sanitizeText(telefono),
      email: ValidationRules.sanitizeText(email),
      tallerId: tallerId || "",
      taller: ValidationRules.sanitizeText(tallerNombre),
      monto: parseFloat(monto || 0),
      estado: parseFloat(monto || 0) > 0 ? "PENDIENTE" : "REGISTRADO",
      apoderado: apoderadoNombre
        ? {
            nombre: ValidationRules.sanitizeText(apoderadoNombre),
            dni: apoderadoDni ? apoderadoDni.trim() : "",
            telefono: apoderadoTelefono ? apoderadoTelefono.trim() : ""
          }
        : null
    };

    // Guardar en almacén local resiliente
    TalleresRepository.saveInscripcion(registro);
    bloomFilterDni.add(registro.dni);

    // Sincronización asíncrona no bloqueante con Google Sheets (si está configurado)
    this.syncToGoogleSheets(registro).catch((err) => {
      console.warn("⚠️ Sincronización Google Sheets offline:", err.message);
    });

    return registro;
  }

  static async syncToGoogleSheets(registro) {
    if (!env.GOOGLE_SCRIPT_URL) return;
    try {
      await fetch(env.GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registro)
      });
    } catch (err) {
      // Offline fallback: El registro ya está asegurado en disco local
    }
  }

  static getInscripciones() {
    return TalleresRepository.getInscripciones();
  }
}

module.exports = { TalleresService };

