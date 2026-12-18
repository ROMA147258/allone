/**
 * ============================================================================
 * CASO DE USO: AUTENTICACIÓN UNIFICADA (Clean Architecture)
 * Regla de Oro 2: Detección automática de rol en Backend sin tabs ni demos.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

const ValidationDomainService = require('../../domain/ValidationDomainService');
const JwtService = require('../../infrastructure/services/JwtService');

class LoginUseCase {
    static execute({ username, password }) {
        const normUser = ValidationDomainService.normalizeString(username);
        const adminUser = ValidationDomainService.normalizeString(process.env.ADMIN_USERNAME || 'admin');
        const adminPass = (process.env.ADMIN_PASSWORD || 'admin123').trim();

        if (normUser === adminUser && password === adminPass) {
            const token = JwtService.sign({
                sub: normUser,
                role: 'ADMIN',
                entity: 'MCLR-GDA',
                name: 'Gerencia de Desarrollo Ambiental'
            });

            return {
                ok: true,
                token: token,
                user: {
                    username: normUser,
                    role: 'ADMIN',
                    name: 'Administrador GDA EcoMCLR'
                }
            };
        }

        // Respuesta genérica anti-enumeración de usuarios
        return {
            ok: false,
            error: 'Credenciales de acceso no válidas'
        };
    }
}

module.exports = LoginUseCase;
