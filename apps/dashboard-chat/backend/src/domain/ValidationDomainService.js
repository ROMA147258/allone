/**
 * ============================================================================
 * SERVICIO DE VALIDACIÓN Y DOMINIO (Clean Architecture)
 * Gerencia de Desarrollo Ambiental - EcoMCLR
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

class ValidationDomainService {
    /**
     * Normaliza un texto eliminando tildes, diacríticos y dobles espacios
     */
    static normalizeString(str) {
        if (!str || typeof str !== 'string') return '';
        return str
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ');
    }

    /**
     * Valida formato numérico de DNI / Documento de Identidad (8 a 12 dígitos)
     */
    static isValidDocument(doc) {
        if (!doc) return false;
        const clean = String(doc).trim();
        return /^\d{8,12}$/.test(clean);
    }

    /**
     * Valida formato RFC de correo electrónico
     */
    static isValidEmail(email) {
        if (!email) return false;
        const clean = String(email).trim().toLowerCase();
        const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
        return regex.test(clean) && clean.length <= 254;
    }

    /**
     * Sanea y valida números telefónicos peruanos (móvil 9 dígitos o fijo con prefijo)
     */
    static sanitizePhoneNumber(phone) {
        if (!phone) return '';
        const digits = String(phone).replace(/\D/g, '');
        if (digits.length >= 7 && digits.length <= 11) {
            return digits;
        }
        return '';
    }

    /**
     * Enmascara y anonimiza datos personales sensibles (DNI, tarjetas, CVV, cuentas, comprobantes de pago)
     */
    static maskSensitiveData(str) {
        if (!str || typeof str !== 'string') return str;
        return str
            // Tarjetas de crédito / débito (13 a 19 dígitos)
            .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[TARJETA PROTEGIDA]')
            // Códigos de cuenta interbancaria (CCI de 20 dígitos)
            .replace(/\b\d{20}\b/g, '[CUENTA PROTEGIDA]')
            // Códigos de seguridad CVV / CVC (3-4 dígitos con etiqueta previa)
            .replace(/\b(cvv|cvc|clave|seguridad|token)[:\s]*\d{3,4}\b/gi, '$1: [PROTEGIDO]')
            // Códigos de comprobante / operación / voucher de pago
            .replace(/\b(voucher|operaci[oó]n|transacci[oó]n|comprobante|recibo)[:\s]*\d{4,}\b/gi, '$1: [PROTEGIDO]')
            // DNI peruano (8 dígitos numéricos aislados) -> 12****78
            .replace(/\b(\d{2})\d{4}(\d{2})\b/g, '$1****$2')
            // Celular peruano (9 dígitos iniciando con 9) -> 98****21
            .replace(/\b(9\d{2})\d{4}(\d{2})\b/g, '$1****$2');
    }

    /**
     * Escapa caracteres peligrosos contra inyecciones XSS
     */
    static sanitizeText(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Normaliza los estados operativos oficiales
     */
    static normalizeStatus(statusVal) {
        if (!statusVal) return 'Pendiente';
        const s = String(statusVal).toUpperCase().trim();
        if (s.includes('PENDIENTE')) return 'Pendiente';
        if (s.includes('PROCESO') || s.includes('RUTA') || s.includes('CUADRILLA')) return 'En Proceso';
        if (s.includes('ATENDID') || s.includes('COMPLETAD') || s.includes('RESUELT')) return 'Completado';
        return 'Pendiente';
    }

    /**
     * Clasifica automáticamente la subgerencia responsable
     */
    static classifySubgerencia(servicio, area, subarea) {
        const s = `${servicio || ''} ${area || ''} ${subarea || ''}`.toLowerCase();
        
        if (s.includes('poda') || s.includes('árbol') || s.includes('arbol') || s.includes('grass') || 
            s.includes('jardin') || s.includes('jardín') || s.includes('siembra') || s.includes('herbácea') || 
            s.includes('planta') || s.includes('vivero') || s.includes('tronco') || s.includes('rama') || s.includes('ornato')) {
            return 'AREAS_VERDES';
        }
        if (s.includes('sos') || s.includes('serenazgo') || s.includes('emergencia') || s.includes('auxilio') || s.includes('alerta carmen')) {
            return 'SERENAZGO';
        }
        if (s.includes('recicla') || s.includes('reciclable') || s.includes('organico') || s.includes('orgánico') || 
            s.includes('compost') || s.includes('ecoparque') || s.includes('yachay') || s.includes('educacion') || 
            s.includes('educación') || s.includes('denuncia') || s.includes('ruido') || s.includes('fiscaliza') || 
            s.includes('sancion') || s.includes('sanción') || s.includes('clandestino')) {
            return 'GESTION_AMBIENTAL';
        }
        return 'LIMPIEZA';
    }
}

module.exports = ValidationDomainService;
