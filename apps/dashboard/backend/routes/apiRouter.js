/**
 * ENRUTADOR PRINCIPAL DE LA API REST
 * Comando C3 — Módulo Backend
 * Blueprint Maestro: Secciones 4.1, 4.3, 5.11, 5.12, 5.16, 5.18
 */

const personalController = require('../controllers/personalController');
const systemController = require('../controllers/systemController');
const authService = require('../services/authService');
const sigaController = require('../controllers/sigaController');
const aiVoiceService = require('../services/aiVoiceService');
const dataService = require('../services/dataService');
const hoja = require('../services/hojaCompleta');
const { applySecurityHeaders } = require('../middlewares/securityHeaders');
const { globalLimiter, authLimiter } = require('../middlewares/rateLimiter');
const { authMiddleware, requireRole } = require('../middlewares/authMiddleware');

class ApiRouter {
    /**
     * Espera a que las pestañas que necesita una ruta /api/siga/* estén leídas de Google Sheets
     */
    async _asegurarDatosSiga(pathname) {
        const [, , , modulo, accion] = pathname.split('/');
        if (accion === 'sync') return; // esa ruta ya lee Google por su cuenta
        if (modulo === 'locadores') {
            const personal = dataService.getPersonal();
            if (hoja.tiene('personal')) personal.catch(() => {}); else await personal;
            return hoja.asegurar('pagos');
        }
        const tabla = modulo === 'osce' && accion !== 'licitaciones' ? 'proveedores' : modulo;
        if (['logistica', 'proveedores', 'patrimonio', 'presupuesto', 'siaf', 'tesoreria', 'osce'].includes(tabla)) await hoja.asegurar(tabla);
    }

    /**
     * Helper para parsear JSON de forma segura con límite estricto de 10MB (Anti-DoS)
     */
    async _parseJsonBody(req, limitBytes = 10 * 1024 * 1024) {
        return new Promise((resolve, reject) => {
            let body = '';
            let receivedBytes = 0;

            req.on('data', chunk => {
                receivedBytes += chunk.length;
                if (receivedBytes > limitBytes) {
                    req.destroy();
                    reject(new Error('Payload demasiado grande. Límite máximo: 10MB.'));
                    return;
                }
                body += chunk.toString();
            });

            req.on('end', () => {
                if (!body.trim()) return resolve({});
                try {
                    resolve(JSON.parse(body));
                } catch {
                    reject(new Error('Formato JSON inválido.'));
                }
            });

            req.on('error', err => reject(err));
        });
    }

    /**
     * Procesa peticiones que comienzan con /api
     * Retorna true si la petición fue manejada, false si no corresponde a /api
     */
    async handleRequest(req, res) {
        const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        const pathname = parsedUrl.pathname;
        const query = Object.fromEntries(parsedUrl.searchParams.entries());
        const method = req.method.toUpperCase();

        if (!pathname.startsWith('/api')) return false;

        // 1. Aplicar Cabeceras de Seguridad y CORS
        applySecurityHeaders(req, res);
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

        if (method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return true;
        }

        // 2. Control de Flujo Global (Rate Limiting: 300 req/min)
        if (!globalLimiter.checkLimit(req, res)) {
            return true;
        }

        // --- RUTA DE AUTENTICACIÓN UNIFICADA: POST /api/auth/login ---
        if (pathname === '/api/auth/login' && method === 'POST') {
            // Rate Limiting Estricto en Login: 15 req/min (Anti-Fuerza Bruta)
            if (!authLimiter.checkLimit(req, res)) {
                return true;
            }

            try {
                try {
                    delete require.cache[require.resolve('../services/authService')];
                } catch(e) {}
                const currentAuthService = require('../services/authService');

                const body = await this._parseJsonBody(req);
                const { identifier, password, consent } = body;
                const clientIp = globalLimiter.getClientIp(req);
                const result = await currentAuthService.authenticateUser(identifier, password, consent, clientIp);

                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify(result));
            } catch (authError) {
                res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, message: authError.message }));
            }
            return true;
        }

        // --- RUTA DE VERIFICACIÓN DE SESIÓN: GET /api/auth/verify ---
        if (pathname === '/api/auth/verify' && method === 'GET') {
            if (!authMiddleware(req, res)) return true;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: true, user: req.user }));
            return true;
        }

        // --- RUTAS DE GESTIÓN OPERATIVA & AUDITORÍA GOOGLE SHEETS (PROTEGIDAS) ---
        if (pathname.startsWith('/api/personal') || pathname === '/api/audit-history' || pathname === '/api/audit-logs' || pathname === '/api/stats') {
            if (!authMiddleware(req, res)) return true;
        }

        if (pathname === '/api/personal' && method === 'GET') {
            await personalController.getPersonal(req, res, query);
            return true;
        }

        if (pathname === '/api/personal' && method === 'POST') {
            if (!authMiddleware(req, res)) return true;
            // Blindaje BAC (OWASP Top 1): Solo ADMIN o SUPERVISOR pueden dar de alta personal
            if (!requireRole(['ADMIN', 'SUPERVISOR'])(req, res)) return true;
            const body = await this._parseJsonBody(req);
            await personalController.createPersonal(req, res, body);
            return true;
        }

        if (pathname.startsWith('/api/personal/') && method === 'GET') {
            const dni = pathname.replace('/api/personal/', '').trim();
            await personalController.getPersonalByDni(req, res, dni);
            return true;
        }

        if (pathname.startsWith('/api/personal/') && method === 'PUT') {
            if (!authMiddleware(req, res)) return true;
            // Blindaje BAC (OWASP Top 1): Solo ADMIN o SUPERVISOR pueden modificar registros de personal
            if (!requireRole(['ADMIN', 'SUPERVISOR'])(req, res)) return true;
            const dni = pathname.replace('/api/personal/', '').trim();
            const body = await this._parseJsonBody(req);
            await personalController.updatePersonal(req, res, dni, body);
            return true;
        }

        if (pathname.startsWith('/api/personal/') && method === 'DELETE') {
            if (!authMiddleware(req, res)) return true;
            // Blindaje BAC Estricto: Solo rol ADMIN puede eliminar personal de la nómina
            if (!requireRole(['ADMIN'])(req, res)) return true;
            const dni = pathname.replace('/api/personal/', '').trim();
            let body = {};
            try { body = await this._parseJsonBody(req); } catch {}
            await personalController.deletePersonal(req, res, dni, body);
            return true;
        }

        if ((pathname === '/api/audit-history' || pathname === '/api/audit-logs') && method === 'GET') {
            await personalController.getAuditHistory(req, res);
            return true;
        }

        if (pathname === '/api/stats' && method === 'GET') {
            await personalController.getStats(req, res, query);
            return true;
        }

        if (pathname === '/api/health' || pathname === '/api/system/health') {
            systemController.getHealth(req, res);
            return true;
        }

        if (pathname === '/api/config' || pathname === '/api/system/config') {
            systemController.getConfig(req, res);
            return true;
        }

        if (pathname === '/api/system/release-integrity' && method === 'GET') {
            systemController.getReleaseIntegrity(req, res);
            return true;
        }

        // --- PERSISTENCIA DE CONFIGURACIÓN DEL DASHBOARD ---
        if (pathname === '/api/user/dashboard-config' && method === 'GET') {
            systemController.getUserDashboardConfig(req, res);
            return true;
        }

        if (pathname === '/api/user/dashboard-config' && method === 'POST') {
            try {
                const body = await this._parseJsonBody(req);
                await systemController.saveUserDashboardConfig(req, res, body);
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, message: err.message }));
            }
            return true;
        }

        // --- ASISTENCIA POR VOZ & INTELIGENCIA ARTIFICIAL EXCLUSIVA (OPENJARVIS) ---
        if (pathname === '/api/ai/voice' && method === 'POST') {
            try {
                const body = await this._parseJsonBody(req);
                const result = await aiVoiceService.processQuery(body);
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify(result));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, reply: 'Ocurrió un error procesando la consulta con OpenJarvis.', error: err.message }));
            }
            return true;
        }

        if (pathname === '/api/ai/status' && method === 'GET') {
            const status = aiVoiceService.getConfigStatus();
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: true, ...status }));
            return true;
        }

        if (pathname === '/api/ai/save-key' && method === 'POST') {
            try {
                const body = await this._parseJsonBody(req);
                const { provider, key } = body;
                const result = await aiVoiceService.saveApiKey(provider || 'openjarvis', key);
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify(result));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, message: err.message }));
            }
            return true;
        }

        // --- RUTAS MODULARES SIGA-MEF (BLINDADAS CON TOKEN JWT) ---
        if (pathname.startsWith('/api/siga/')) {
            if (!authMiddleware(req, res)) return true;
            // Los datos salen solo de Google Sheets: se espera a tenerlos o se avisa con claridad
            try {
                await this._asegurarDatosSiga(pathname);
            } catch (err) {
                res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, message: err.message }));
                return true;
            }
        }

        if (pathname === '/api/siga/logistica/resumen' && method === 'GET') {
            sigaController.getLogisticaResumen(req, res);
            return true;
        }

        if (pathname === '/api/siga/logistica/ordenes' && method === 'GET') {
            sigaController.getLogisticaOrdenes(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/proveedores' && method === 'GET') {
            sigaController.getProveedores(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/locadores' && method === 'GET') {
            sigaController.getLocadores(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/locadores/areas' && method === 'GET') {
            sigaController.getLocadoresPorArea(req, res);
            return true;
        }

        if (pathname === '/api/siga/locadores/personas' && method === 'GET') {
            sigaController.getLocadoresPorPersona(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/patrimonio' && method === 'GET') {
            sigaController.getActivos(req, res, query);
            return true;
        }

        if (pathname.startsWith('/api/siga/patrimonio/personal/') && method === 'GET') {
            const nombre = decodeURIComponent(pathname.replace('/api/siga/patrimonio/personal/', '').trim());
            sigaController.getAssetsByPersonal(req, res, nombre);
            return true;
        }

        if (pathname === '/api/siga/presupuesto/resumen-areas' && method === 'GET') {
            await sigaController.getPresupuestoResumenAreas(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/presupuesto/ejecucion' && method === 'GET') {
            await sigaController.getPresupuestoEjecucion(req, res, query);
            return true;
        }

        if ((pathname === '/api/siga/presupuesto/cmn' || pathname === '/api/siga/presupuesto') && method === 'GET') {
            await sigaController.getNecesidades(req, res, query);
            return true;
        }

        if ((pathname === '/api/siga/siaf/trazabilidad' || pathname === '/api/siga/siaf') && method === 'GET') {
            sigaController.getSiafTrazabilidad(req, res);
            return true;
        }

        // --- TESORERÍA & RECAUDACIÓN (INGRESOS TUPA / DESMONTE / LOZAS) ---
        if (pathname === '/api/siga/tesoreria/resumen' && method === 'GET') {
            sigaController.getTesoreriaResumen(req, res, query);
            return true;
        }

        if ((pathname === '/api/siga/tesoreria/ingresos' || pathname === '/api/siga/tesoreria') && method === 'GET') {
            sigaController.getTesoreriaIngresos(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/tesoreria/sync' && (method === 'GET' || method === 'POST')) {
            sigaController.syncTesoreria(req, res);
            return true;
        }

        // --- OSCE / SEACE: LICITACIONES & SANCIONES DEL TRIBUNAL ---
        if (pathname === '/api/siga/osce/licitaciones' && method === 'GET') {
            sigaController.getOsceLicitaciones(req, res, query);
            return true;
        }

        if (pathname === '/api/siga/osce/sync' && (method === 'GET' || method === 'POST')) {
            sigaController.syncOsce(req, res);
            return true;
        }

        if (pathname === '/api/siga/osce/sanciones' && method === 'GET') {
            sigaController.getProveedoresSancionados(req, res, query);
            return true;
        }

        if (pathname.startsWith('/api/siga/osce/verificar/') && method === 'GET') {
            const ruc = decodeURIComponent(pathname.replace('/api/siga/osce/verificar/', '').trim());
            sigaController.verificarSancionOsce(req, res, ruc);
            return true;
        }

        // Endpoint no encontrado
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, message: `Endpoint no encontrado: ${pathname}` }));
        return true;
    }
}

module.exports = new ApiRouter();
