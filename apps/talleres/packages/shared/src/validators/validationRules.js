/**
 * REGLAS PURAS DE VALIDACIÓN, SANEAMIENTO Y BLINDAJE DEFENSIVO (LEY N° 29733 / GOBERNA)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 02, 06 y 08
 */

class ValidationRules {
  /**
   * Validador estricto de DNI peruano (exactamente 8 dígitos numéricos)
   */
  static isValidDNI(dni) {
    if (!dni || typeof dni !== "string") return false;
    const clean = dni.trim();
    return /^\d{8}$/.test(clean);
  }

  /**
   * Validador de teléfono celular peruano (9 dígitos, comenzando comúnmente con 9)
   */
  static isValidTelefono(telefono) {
    if (!telefono || typeof telefono !== "string") return false;
    const clean = telefono.trim().replace(/[\s\-]/g, "");
    return /^9\d{8}$/.test(clean);
  }

  /**
   * Validación de Email (RFC simplificado)
   */
  static isValidEmail(email) {
    if (!email || typeof email !== "string") return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  /**
   * Detección activa de intentos de inyección de scripts (Cross-Site Scripting / XSS)
   */
  static isScriptInjection(input) {
    if (!input || typeof input !== "string") return false;
    const xssPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /<\s*script\b/i,
      /javascript\s*:/i,
      /vbscript\s*:/i,
      /data\s*:\s*text\/html/i,
      /on(error|load|click|mouseover|focus|blur|submit|keydown|change)\s*=/i,
      /<\s*(iframe|embed|object|svg|img|link|style|meta|body|applet)\b/i,
      /(document\.(cookie|location|write)|window\.(location|open)|eval\s*\()/i
    ];
    return xssPatterns.some((pattern) => pattern.test(input));
  }

  /**
   * Detección preventiva de inyecciones SQL (' OR '1'='1' --, comentarios o comandos DDL)
   */
  static containsSqlInjection(input) {
    if (!input || typeof input !== "string") return false;
    const sqliPatterns = [
      /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
      /\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|EXEC|ALTER|CREATE|TRUNCATE)\b/i,
      /OR\s+[\'\"]?\d+[\'\"]?\s*=\s*[\'\"]?\d+/i,
      /UNION\s+ALL\s+SELECT/i,
      /\/\*[\s\S]*?\*\//i
    ];
    return sqliPatterns.some((pattern) => pattern.test(input));
  }

  /**
   * Eliminación completa de etiquetas HTML (Strip HTML)
   */
  static stripHtml(text) {
    if (!text || typeof text !== "string") return "";
    return text.replace(/<[^>]*>/g, "").trim();
  }

  /**
   * Sanitización de texto para mitigar Cross-Site Scripting (XSS) y Formula Injection
   */
  static sanitizeText(text, maxLength = 255) {
    if (!text || typeof text !== "string") return "";
    let clean = text.trim().slice(0, maxLength);

    // 1. Escape estricto de caracteres de riesgo XSS
    clean = clean.replace(/[<>'"&]/g, (char) => {
      const map = {
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        "\"": "&quot;",
        "&": "&amp;"
      };
      return map[char] || char;
    });

    // 2. Mitigación de Formula Injection ('=', '+', '-', '@')
    if (/^[=\+\-@]/.test(clean)) {
      clean = "'" + clean;
    }

    return clean;
  }

  /**
   * Sanitización de celdas para hojas de cálculo / CSV (OWASP CSV Injection Shield)
   */
  static sanitizeCSVCell(value) {
    if (value === null || value === undefined) return "";
    let clean = String(value).trim();
    if (/^[=\+\-@]/.test(clean)) {
      clean = "'" + clean;
    }
    return clean;
  }

  /**
   * Normalizador seguro de cadenas y credenciales (anti diacríticos y diéresis)
   */
  static normalizeString(input) {
    if (!input || typeof input !== "string") return "";
    return input
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }

  /**
   * Cálculo exacto de edad en meses a partir de fecha de nacimiento (YYYY-MM-DD)
   */
  static calculateAgeInMonths(birthDateStr) {
    if (!birthDateStr) return 0;
    const birth = new Date(birthDateStr);
    const today = new Date();
    if (isNaN(birth.getTime())) return 0;
    let months = (today.getFullYear() - birth.getFullYear()) * 12;
    months += today.getMonth() - birth.getMonth();
    if (today.getDate() < birth.getDate()) {
      months--;
    }
    return Math.max(0, months);
  }

  /**
   * Validador de consentimiento explícito e independiente (Ley N° 29733)
   * Prohíbe aceptar todo unificado: requiere términos Y política por separado.
   */
  static validateLegalConsent(terminosAceptados, privacidadAceptada) {
    return Boolean(terminosAceptados === true && privacidadAceptada === true);
  }
}

module.exports = {
  ValidationRules
};
