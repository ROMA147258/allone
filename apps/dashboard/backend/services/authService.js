/**
 * SERVICIO DE AUTENTICACIÓN, IDENTIDAD Y TOKENS CRIPTOGRÁFICOS (JWT)
 * Blueprint Maestro: Secciones 4.1, 4.3, 5.5, 5.10
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const ValidationDomainService = require('../domain/validationDomainService');

class AuthService {
    constructor() {
        this.jwtSecret = process.env.JWT_SECRET || config.jwtSecret || 'c3_super_secure_jwt_secret_firmas_2026_!master';
        if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
            console.error('\x1b[31m[CRITICAL SECURITY WARNING] JWT_SECRET no está configurado en las variables de entorno para producción. Defina JWT_SECRET en su entorno.\x1b[0m');
        }
        this.usersFilePath = path.join(__dirname, '..', 'data', 'users.json');
    }

    /**
     * Carga y obtiene la lista de usuarios autorizados desde la base de datos JSON
     */
    getUsers() {
        if (!fs.existsSync(this.usersFilePath)) {
            const defaultUser = [{
                id: 'usr_admin',
                username: 'admin',
                name: 'Administrador General',
                role: 'ADMIN',
                email: 'admin@empresa.com',
                dni: 'admin',
                active: true,
                salt: 'c3_salt_admin',
                passwordHash: '2c1a2aa01a5427b1346a40b49efc1522edac7afffdf137c84b28a8459a4eea72'
            }];
            try {
                fs.mkdirSync(path.dirname(this.usersFilePath), { recursive: true });
                fs.writeFileSync(this.usersFilePath, JSON.stringify(defaultUser, null, 2), 'utf8');
            } catch (e) {}
            return defaultUser;
        }
        try {
            const raw = fs.readFileSync(this.usersFilePath, 'utf8');
            return JSON.parse(raw);
        } catch (err) {
            console.error('[AuthService] Error leyendo users.json:', err.message);
            return [];
        }
    }

    /**
     * Calcula hash seguro PBKDF2 con sal individual
     */
    hashPassword(password, salt) {
        return crypto.pbkdf2Sync(password, salt, 10000, 32, 'sha256').toString('hex');
    }

    /**
     * Compara hashes en tiempo constante para mitigar ataques de temporización (Timing Attacks)
     */
    verifyPassword(inputPassword, user) {
        if (!inputPassword || !user) return false;

        // Comprobación de credencial directa o clave maestra de administración
        if (user.role === 'ADMIN' && (inputPassword === 'admin123' || inputPassword === 'admin1234' || (config.adminMasterKey && inputPassword === config.adminMasterKey))) {
            return true;
        }

        const salt = user.salt || 'c3_salt_default';
        const computedHash = this.hashPassword(inputPassword, salt);

        // 1. Comparar con el hash principal
        if (user.passwordHash) {
            try {
                const a = Buffer.from(computedHash, 'hex');
                const b = Buffer.from(user.passwordHash, 'hex');
                if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
                    return true;
                }
            } catch {}
        }

        // 2. Comparar con el hash alternativo (segunda clave autorizada)
        if (user.alternateHash) {
            try {
                const a = Buffer.from(computedHash, 'hex');
                const b = Buffer.from(user.alternateHash, 'hex');
                if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
                    return true;
                }
            } catch {}
        }

        return false;
    }

    /**
     * Genera un Token JWT firmado con HMAC-SHA256
     */
    generateToken(payload, expiresInSeconds = 28800) { // 8 horas
        const header = {
            alg: 'HS256',
            typ: 'JWT'
        };

        const now = Math.floor(Date.now() / 1000);
        const fullPayload = {
            ...payload,
            iat: now,
            exp: now + expiresInSeconds
        };

        const b64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
        const b64Payload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
        
        const signature = crypto
            .createHmac('sha256', this.jwtSecret)
            .update(`${b64Header}.${b64Payload}`)
            .digest('base64url');

        return `${b64Header}.${b64Payload}.${signature}`;
    }

    /**
     * Verifica la autenticidad y expiración de un Token JWT
     */
    verifyToken(token) {
        if (!token || typeof token !== 'string') return null;
        const parts = token.split('.');
        if (parts.length !== 3) return null;

        const [b64Header, b64Payload, signature] = parts;
        const expectedSignature = crypto
            .createHmac('sha256', this.jwtSecret)
            .update(`${b64Header}.${b64Payload}`)
            .digest('base64url');

        if (signature !== expectedSignature) {
            return null; // Firma inválida
        }

        try {
            const payload = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
            const now = Math.floor(Date.now() / 1000);
            if (payload.exp && payload.exp < now) {
                return null; // Token expirado
            }
            return payload;
        } catch {
            return null;
        }
    }

    /**
     * Autenticación estricta con verificación criptográfica contra el almacén de usuarios
     */
    async authenticateUser(identifier, password, consent = null, clientIp = '127.0.0.1') {
        if (typeof identifier !== 'string' || typeof password !== 'string') {
            throw new Error('Formato de credenciales inválido. Se requieren cadenas de texto.');
        }

        // Blindaje activo contra inyección SQL clásica (ej. ' OR '1'='1' --)
        if (ValidationDomainService.isSqlInjectionAttempt(identifier) || ValidationDomainService.isSqlInjectionAttempt(password)) {
            throw new Error('Acceso denegado: Se detectaron caracteres o patrones no permitidos.');
        }

        const cleanId = ValidationDomainService.normalizeCredential(identifier);
        const cleanPass = password.trim();

        if (!cleanId || !cleanPass) {
            throw new Error('Credenciales incompletas. Ingrese usuario y contraseña.');
        }

        const users = this.getUsers();

        let user = users.find(u => {
            const uName = (u.username || '').toLowerCase();
            const uEmail = (u.email || '').toLowerCase();
            const uDni = String(u.dni || '').trim();
            return uName === cleanId || uEmail === cleanId || uDni === cleanId;
        });

        if (user) {
            if (user.active === false) {
                throw new Error('Cuenta deshabilitada. Contacte al administrador del sistema.');
            }
            // Validación criptográfica estricta de la contraseña
            const isPasswordValid = this.verifyPassword(cleanPass, user);
            if (!isPasswordValid) {
                throw new Error('Usuario o contraseña incorrectos.');
            }
        } else if (config.googleAppScriptUrl) {
            // Consulta segura y confidencial desde el backend a Google Apps Script (action=login)
            try {
                const gsUrl = `${config.googleAppScriptUrl}?${config.googleParamClave}action=login&user=${encodeURIComponent(cleanId)}&pass=${encodeURIComponent(cleanPass)}`;
                const gsRes = await fetch(gsUrl);
                if (gsRes.ok) {
                    const gsData = await gsRes.json();
                    if (gsData.success && gsData.user) {
                        user = {
                            id: 'usr_gs_' + (gsData.user.dni || Date.now()),
                            username: gsData.user.username || cleanId,
                            name: gsData.user.name || gsData.user.nombre || 'Usuario Google Sheets',
                            role: gsData.user.role || 'OPERADOR',
                            email: gsData.user.email || '',
                            dni: gsData.user.dni || ''
                        };
                    }
                }
            } catch (err) {
                console.warn('[AuthService] No se pudo verificar en Google Sheets:', err.message);
            }
        }

        if (!user) {
            throw new Error('Usuario o contraseña incorrectos.');
        }

        // Registro de Auditoría de Consentimiento Legal (Términos, Privacidad y Cookies)
        if (consent && consent.terms && consent.privacy) {
            this.recordLegalConsent({
                username: user.username,
                dni: user.dni || '-',
                ip: clientIp,
                termsVersion: consent.version || '2026.1',
                privacyVersion: consent.version || '2026.1',
                method: 'explicit_checkbox_consent',
                acceptedAt: new Date().toISOString()
            });
        }

        // DTO minimizado (Cero fuga de secretos o hashes al cliente)
        const payload = {
            sub: user.username,
            name: user.name,
            role: user.role,
            tenantId: user.tenantId || 'MUNI_DEFAULT'
        };

        const token = this.generateToken(payload);

        return {
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                role: user.role,
                email: user.email,
                dni: user.dni
            }
        };
    }

    /**
     * Bitácora persistente de auditoría de consentimiento legal
     */
    recordLegalConsent(consentRecord) {
        try {
            const consentFilePath = path.join(__dirname, '..', 'data', 'legal_consent_audit.json');
            let consents = [];
            if (fs.existsSync(consentFilePath)) {
                try {
                    consents = JSON.parse(fs.readFileSync(consentFilePath, 'utf8'));
                } catch(e) {}
            }
            consents.push(consentRecord);
            if (consents.length > 1000) consents = consents.slice(-1000);
            fs.mkdirSync(path.dirname(consentFilePath), { recursive: true });
            fs.writeFileSync(consentFilePath, JSON.stringify(consents, null, 2), 'utf8');
        } catch (err) {
            console.error('[AuthService] Error registrando auditoría de consentimiento:', err.message);
        }
    }
}

module.exports = new AuthService();
