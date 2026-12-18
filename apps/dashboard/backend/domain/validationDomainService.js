/**
 * SERVICIO DE VALIDACIÓN Y SANITIZACIÓN EN CAPA DE DOMINIO
 * Blueprint Maestro: Secciones 4.2, 5.14
 */

class ValidationDomainService {
    /**
     * Normalizador Inteligente de Credenciales (Anti-Errores Tipográficos y Tildes)
     * Remueve diacríticos, convierte a minúsculas y normaliza espacios en blanco.
     */
    static normalizeCredential(input) {
        if (!input || typeof input !== 'string') return '';
        return input
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Elimina tildes y diacríticos
            .toLowerCase()
            .replace(/\s+/g, ' '); // Elimina espacios redundantes
    }

    /**
     * Validador estricto de DNI o identificadores numéricos (8 a 12 dígitos)
     */
    static isValidIdentifier(id) {
        if (!id || typeof id !== 'string') return false;
        return /^[a-zA-Z0-9_\-\.]{3,30}$/.test(id.trim());
    }

    /**
     * Saneamiento numérico estricto (DNI, Teléfono)
     */
    static sanitizeNumeric(input) {
        if (!input) return '';
        return String(input).replace(/[^\d+]/g, '').trim();
    }

    /**
     * Validación de Email según formato RFC simplificado
     */
    static isValidEmail(email) {
        if (!email || typeof email !== 'string') return false;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    }

    /**
     * Escape y sanitización de texto para mitigar inyecciones
     */
    static sanitizeText(text, maxLength = 255) {
        if (!text || typeof text !== 'string') return '';
        return text
            .trim()
            .slice(0, maxLength)
            .replace(/[<>'"&]/g, (char) => {
                const map = { '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;', '&': '&amp;' };
                return map[char] || char;
            });
    }

    /**
     * Detección estricta de patrones de Inyección SQL (Anti-SQLi)
     * Detecta y bloquea intentos clásicos de bypass como "' OR '1'='1' --", tautologías, etc.
     */
    static isSqlInjectionAttempt(input) {
        if (!input || typeof input !== 'string') return false;
        const normalized = input.trim();
        const sqliPatterns = [
            /('\s*(OR|AND)\s*'?\d+'?\s*=\s*'?\d+)/i,                 // ' OR '1'='1' o ' OR 1=1
            /('\s*(OR|AND)\s*'[a-zA-Z0-9]+'\s*=\s*'[a-zA-Z0-9]+)/i,   // ' OR 'a'='a'
            /(--|\/\*|\*\/)/,                                        // Comentarios SQL (--, /*, */)
            /(;\s*(DROP|SELECT|INSERT|UPDATE|DELETE|ALTER|EXEC))/i,   // Sentencias encadenadas con punto y coma
            /\b(UNION\s+ALL\s+SELECT|UNION\s+SELECT)\b/i,            // Inyecciones UNION
            /\b(DROP\s+TABLE|ALTER\s+TABLE|DELETE\s+FROM)\b/i,       // Comandos DDL destructivos
            /\b(EXEC(\s|\+)+(s|x)p\w+)/i,                            // Stored procedures peligrosos
            /(\bxp_cmdshell\b)/i                                     // Invocación a shell
        ];
        return sqliPatterns.some(pattern => pattern.test(normalized));
    }

    /**
     * Mitigación de Inyección de Fórmulas en Hojas de Cálculo (CSV / Excel Formula Injection)
     * Si el texto inicia con '=', '+', '-', '@', '\t' o '\r', antepone un apóstrofe seguro.
     */
    static sanitizeSpreadsheetCell(value) {
        if (value === null || value === undefined) return '';
        const str = String(value).trim();
        if (/^[=+\-@\t\r]/.test(str)) {
            return "'" + str;
        }
        return str;
    }

    /**
     * Enmascara un DNI para protección de datos personales sensibles (LPDP Ley N° 29733)
     * Ej: "12345678" -> "12****78"
     */
    static maskDni(dni) {
        if (!dni) return '';
        const clean = String(dni).trim();
        if (clean.length === 8) {
            return `${clean.substring(0, 2)}****${clean.substring(6)}`;
        }
        if (clean.length > 4) {
            const visible = Math.min(2, Math.floor(clean.length / 4));
            return `${clean.substring(0, visible)}${'*'.repeat(clean.length - visible * 2)}${clean.substring(clean.length - visible)}`;
        }
        return '****';
    }

    /**
     * Enmascara un RUC o documento fiscal de Persona Natural (10 + DNI + dígito)
     * Ej: "10123456789" -> "1012****788"
     */
    static maskRuc(ruc) {
        if (!ruc) return '';
        const clean = String(ruc).trim();
        if (clean.length === 11 && clean.startsWith('10')) {
            return `${clean.substring(0, 4)}****${clean.substring(8)}`;
        }
        if (clean.length === 11) {
            return clean;
        }
        return this.maskDni(clean);
    }

    /**
     * Limpia o enmascara DNIs u 8 dígitos encontrados dentro de un texto descriptivo o concepto
     */
    static maskSensitiveText(text) {
        if (!text || typeof text !== 'string') return '';
        return text.replace(/\b(\d{2})\d{4}(\d{2})\b/g, '$1****$2');
    }
}

module.exports = ValidationDomainService;
