/**
 * ============================================================================
 * SERVICIO DE TOKENS JWT NATIVO (HMAC-SHA256 con Node crypto)
 * Sección II.3 del Blueprint Maestro - Cero dependencias externas
 * Autor Oficial: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'ecomclr_secure_key_mclr_2026_dev_secret_9988';

class JwtService {
    /**
     * Codifica un objeto o cadena en Base64Url
     */
    static base64UrlEncode(str) {
        return Buffer.from(typeof str === 'string' ? str : JSON.stringify(str))
            .toString('base64')
            .replace(/=/g, '')
            .replace(/\+/g, '-')
            .replace(/\//g, '_');
    }

    /**
     * Decodifica una cadena Base64Url
     */
    static base64UrlDecode(str) {
        let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4) {
            base64 += '=';
        }
        return Buffer.from(base64, 'base64').toString('utf8');
    }

    /**
     * Genera un token firmado con HMAC-SHA256
     * @param {Object} payload Datos a incluir en el token
     * @param {number} expiresInSeconds Tiempo de vida en segundos (default 8 horas = 28800s)
     */
    static sign(payload, expiresInSeconds = 28800) {
        const header = {
            alg: 'HS256',
            typ: 'JWT'
        };

        const now = Math.floor(Date.now() / 1000);
        const fullPayload = {
            ...payload,
            iat: now,
            exp: now + expiresInSeconds,
            iss: 'MCLR-GDA-EcoMCLR',
            author: 'Ricardo Alonso Rodriguez Malaver'
        };

        const encodedHeader = this.base64UrlEncode(header);
        const encodedPayload = this.base64UrlEncode(fullPayload);

        const signature = crypto
            .createHmac('sha256', JWT_SECRET)
            .update(`${encodedHeader}.${encodedPayload}`)
            .digest('base64')
            .replace(/=/g, '')
            .replace(/\+/g, '-')
            .replace(/\//g, '_');

        return `${encodedHeader}.${encodedPayload}.${signature}`;
    }

    /**
     * Verifica la validez y firma de un token JWT
     * @param {string} token 
     * @returns {Object|null} Payload decodificado si es válido, null si falló o expiró
     */
    static verify(token) {
        if (!token || typeof token !== 'string') return null;

        const parts = token.split('.');
        if (parts.length !== 3) return null;

        const [headerB64, payloadB64, signatureB64] = parts;

        const expectedSignature = crypto
            .createHmac('sha256', JWT_SECRET)
            .update(`${headerB64}.${payloadB64}`)
            .digest('base64')
            .replace(/=/g, '')
            .replace(/\+/g, '-')
            .replace(/\//g, '_');

        if (signatureB64 !== expectedSignature) {
            return null; // Firma inválida
        }

        try {
            const payload = JSON.parse(this.base64UrlDecode(payloadB64));
            const now = Math.floor(Date.now() / 1000);

            if (payload.exp && payload.exp < now) {
                return null; // Token expirado
            }

            return payload;
        } catch (e) {
            return null;
        }
    }
}

module.exports = JwtService;
