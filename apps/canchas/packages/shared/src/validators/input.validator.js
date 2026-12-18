/**
 * VALIDADORES DE ENTRADA Y SEGURIDAD
 * Previene XSS, inyecciones de fórmulas CSV y valida datos peruanos (DNI, Celular)
 */

function sanitizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[<>'"&]/g, (char) => {
      const map = {
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
        "&": "&amp;"
      };
      return map[char] || char;
    })
    .trim();
}

function validarDni(dni) {
  if (!dni) return { valid: false, error: "El DNI es obligatorio." };
  const str = String(dni).trim();
  const esValido = /^\d{8}$/.test(str);
  return {
    valid: esValido,
    error: esValido ? null : "El DNI debe tener exactamente 8 dígitos numéricos."
  };
}

function validarCelular(celular) {
  if (!celular) return { valid: false, error: "El teléfono o celular es obligatorio." };
  const str = String(celular).trim();
  const esValido = /^9\d{8}$/.test(str);
  return {
    valid: esValido,
    error: esValido ? null : "El celular debe comenzar con 9 y contener exactamente 9 dígitos."
  };
}

function validarEmail(email) {
  if (!email) return { valid: false, error: "El correo electrónico es obligatorio." };
  const str = String(email).trim().toLowerCase();
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const esValido = regex.test(str);
  return {
    valid: esValido,
    error: esValido ? null : "El correo electrónico no tiene un formato válido."
  };
}

function sanitizeCsvFormula(value) {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  // Mitigación de Inyección de Fórmulas en CSV / Excel
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

module.exports = {
  sanitizeText,
  validarDni,
  validarCelular,
  validarEmail,
  sanitizeCsvFormula
};

