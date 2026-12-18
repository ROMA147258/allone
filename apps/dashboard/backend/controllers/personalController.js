/**
 * CONTROLADOR DE PERSONAL & ANALÍTICAS (Adaptador Primario HTTP - Arquitectura Hexagonal)
 * Comando C3 — Módulo Backend
 */

const dataService = require('../services/dataService');
const GestionarPersonalUseCase = require('../domain/usecases/GestionarPersonalUseCase');

class PersonalController {
    constructor() {
        // Inyección de dependencias a través del puerto de persistencia
        this.gestionarPersonalUseCase = new GestionarPersonalUseCase(dataService);
    }

    /**
     * GET /api/personal
     * Query params opcionales: ?sede=... &area=... &cargo=... &search=... &refresh=true
     */
    async getPersonal(req, res, query) {
        try {
            const forceRefresh = query.refresh === 'true' || query.refresh === '1';
            const result = await this.gestionarPersonalUseCase.listarPersonal(query, forceRefresh);

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                count: result.total,
                totalAvailable: result.totalGeneral,
                cached: result.cached,
                source: result.source,
                datos: result.data
            }));
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                error: error.message
            }));
        }
    }

    /**
     * GET /api/stats
     * Retorna métricas computadas de sedes, áreas, cargos y matriz de densidad
     */
    async getStats(req, res, query) {
        try {
            const forceRefresh = query.refresh === 'true';
            const result = await dataService.getPersonal(forceRefresh);
            const stats = dataService.computeStats(result.data);

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                cached: result.cached,
                source: result.source,
                stats
            }));
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                error: error.message
            }));
        }
    }

    /**
     * GET /api/personal/:dni (Búsqueda instantánea silenciosa en RAM O(1))
     */
    async getPersonalByDni(req, res, dni) {
        try {
            const cleanDni = (dni || '').toString().trim();
            // Asegurar que el padrón y el Bloom filter estén inicializados en memoria RAM
            const result = await dataService.getPersonal(false);
            const { globalDniBloomFilter } = require('../infrastructure/cache/bloomFilter');

            // Comprobación instantánea con HASH en RAM O(1)
            if (!globalDniBloomFilter.mightContain(cleanDni)) {
                res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, message: `Colaborador no encontrado.` }));
            }

            const persona = result.data.find(p => (p['DNI'] || '').toString().trim() === cleanDni);

            if (!persona) {
                res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
                return res.end(JSON.stringify({ success: false, message: `Colaborador no encontrado.` }));
            }

            // DTO Minimizado (Data Minimization)
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                datos: {
                    'N°': persona['N°'],
                    'SEDE': persona['SEDE'],
                    'AREA': persona['AREA'],
                    'NOMBRES Y APELLIDOS': persona['NOMBRES Y APELLIDOS'],
                    'DNI': persona['DNI'],
                    'CARGO': persona['CARGO']
                }
            }));
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: error.message }));
        }
    }

    /**
     * POST /api/personal
     * Registra un nuevo colaborador en Google Sheets y en el padrón
     */
    async createPersonal(req, res, body = {}) {
        try {
            const usuario = body.usuario || req.headers['x-user-name'] || 'Mando Central C3';
            const result = await dataService.createPersonal(body, usuario);
            res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                message: 'Colaborador registrado exitosamente.',
                record: result.record,
                audit: result.audit,
                googleSheetSynced: result.googleSheetSynced
            }));
        } catch (error) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: error.message }));
        }
    }

    /**
     * PUT /api/personal/:dni
     * Modifica los datos de un colaborador existente en Google Sheets
     */
    async updatePersonal(req, res, dni, body = {}) {
        try {
            const cleanDni = (dni || '').toString().trim();
            if (!cleanDni) throw new Error('El DNI es obligatorio.');
            const usuario = body.usuario || req.headers['x-user-name'] || 'Mando Central C3';
            const result = await dataService.updatePersonal(cleanDni, body, usuario);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                message: 'Datos de colaborador actualizados exitosamente.',
                record: result.record,
                audit: result.audit,
                googleSheetSynced: result.googleSheetSynced
            }));
        } catch (error) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: error.message }));
        }
    }

    /**
     * DELETE /api/personal/:dni
     * Elimina un colaborador del padrón y registra la baja en Google Sheets
     */
    async deletePersonal(req, res, dni, body = {}) {
        try {
            const cleanDni = (dni || '').toString().trim();
            if (!cleanDni) throw new Error('El DNI es obligatorio.');
            const usuario = body.usuario || req.headers['x-user-name'] || 'Mando Central C3';
            const motivo = body.motivo || 'Baja operativa del padrón municipal';
            const result = await dataService.deletePersonal(cleanDni, usuario, motivo);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                message: `Colaborador con DNI ${cleanDni} eliminado exitosamente.`,
                deletedRecord: result.deletedRecord,
                audit: result.audit,
                googleSheetSynced: result.googleSheetSynced
            }));
        } catch (error) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: error.message }));
        }
    }

    /**
     * GET /api/audit-history
     * Retorna el historial de cambios y auditoría de Google Sheets
     */
    async getAuditHistory(req, res) {
        try {
            const history = await dataService.getAuditHistory();
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                count: history.length,
                history
            }));
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: error.message }));
        }
    }
}

module.exports = new PersonalController();
