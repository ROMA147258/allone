/**
 * CAPA DE DATOS UNIFICADA (DATA SERVICE)
 * Comando C3 — Módulo Backend
 * Administra el origen de datos (Google Sheets / SQL), caché en memoria y agregaciones analíticas
 */

const config = require('../config/env');
const googleSheetsService = require('./googleSheetsService');
const hoja = require('./hojaCompleta');
const sqlService = require('./sqlService');
const IPersonalRepository = require('../ports/IPersonalRepository');

class DataService extends IPersonalRepository {
    constructor() {
        super();
        this.cache = {
            data: null,
            lastFetched: null,
            source: null
        };
        // Request Coalescing (Singleflight Pattern): evita Thundering Herd y colapsos concurrentes
        this.inFlightRequests = new Map();
    }

    /**
     * Implementación del contrato de puerto IPersonalRepository
     */
    async findAll(forceRefresh = false) {
        return this.getPersonal(forceRefresh);
    }

    /**
     * Obtiene el listado completo de personal (usando caché si está vigente y Request Coalescing concurrente)
     */
    async getPersonal(forceRefresh = false) {
        const now = Date.now();
        const isCacheValid = config.cache.enabled && 
                             this.cache.data && 
                             this.cache.lastFetched && 
                             (now - this.cache.lastFetched < config.cache.ttlMs);

        if (!forceRefresh && isCacheValid) {
            return {
                success: true,
                cached: true,
                source: this.cache.source,
                count: this.cache.data.length,
                data: this.cache.data,
                cachedAt: new Date(this.cache.lastFetched).toISOString()
            };
        }

        // --- REQUEST COALESCING (SINGLEFLIGHT) ---
        // Si ya hay una consulta en curso ejecutándose por otro usuario concurrente,
        // fusionar la petición para no saturar la base de datos ni Google Sheets.
        if (this.inFlightRequests.has('getPersonal')) {
            return await this.inFlightRequests.get('getPersonal');
        }

        const coalescedPromise = (async () => {
            let result;
            if (config.dataSource === 'sql') {
                try {
                    result = await sqlService.fetchPersonalData();
                    if (!result.data || result.data.length === 0) {
                        // Fallback a Google Sheets si SQL no retorna datos
                        result = await googleSheetsService.fetchPersonalData();
                    }
                } catch (sqlErr) {
                    console.warn('[DataService] Error en SQL, recurriendo a Google Sheets:', sqlErr.message);
                    result = await googleSheetsService.fetchPersonalData();
                }
            } else {
                result = await googleSheetsService.fetchPersonalData();
            }

            // Las bajas siguen en la hoja como INACTIVO, pero no forman parte del padrón vigente
            result.data = result.data.filter(p => (p.ESTADO || '').toString().trim().toUpperCase() !== 'INACTIVO');
            hoja.poner('personal', result.data);

            // Actualizar caché e indexar en Bloom Filter RAM O(1) (Silencioso e invisible en UI)
            const { globalDniBloomFilter } = require('../infrastructure/cache/bloomFilter');
            if (Array.isArray(result.data)) {
                result.data.forEach(p => {
                    if (p['DNI'] && p['DNI'] !== '-') {
                        globalDniBloomFilter.add(p['DNI']);
                    }
                });
            }

            this.cache = {
                data: result.data,
                lastFetched: now,
                source: result.source
            };

            return {
                success: true,
                cached: false,
                source: result.source,
                count: result.data.length,
                data: result.data,
                fetchedAt: new Date(now).toISOString()
            };
        })().finally(() => {
            this.inFlightRequests.delete('getPersonal');
        });

        this.inFlightRequests.set('getPersonal', coalescedPromise);
        try {
            return await coalescedPromise;
        } catch (error) {
            // Google falló: solo sirve lo último leído de la propia hoja, y nunca si se pidió actualizar
            if (forceRefresh || !this.cache.data) throw error;
            console.warn('[DataService] ' + error.message);
            return { success: true, cached: true, source: this.cache.source, count: this.cache.data.length, data: this.cache.data, cachedAt: new Date(this.cache.lastFetched).toISOString() };
        }
    }

    /**
     * Filtra personal por sede, área o término de búsqueda
     */
    filterPersonal(records, filters = {}) {
        let filtered = [...records];

        if (filters.sede) {
            const sedeNorm = filters.sede.toString().trim().toUpperCase();
            filtered = filtered.filter(p => (p['SEDE'] || '').toString().trim().toUpperCase() === sedeNorm);
        }

        if (filters.area) {
            const areaNorm = filters.area.toString().trim().toUpperCase();
            filtered = filtered.filter(p => (p['AREA'] || '').toString().trim().toUpperCase() === areaNorm);
        }

        if (filters.cargo) {
            const cargoNorm = filters.cargo.toString().trim().toUpperCase();
            filtered = filtered.filter(p => (p['CARGO'] || '').toString().trim().toUpperCase() === cargoNorm);
        }

        if (filters.search) {
            const searchNorm = filters.search.toString().trim().toUpperCase();
            filtered = filtered.filter(p => {
                const nombres = (p['NOMBRES Y APELLIDOS'] || '').toString().toUpperCase();
                const dni = (p['DNI'] || '').toString().toUpperCase();
                const cargo = (p['CARGO'] || '').toString().toUpperCase();
                const area = (p['AREA'] || '').toString().toUpperCase();
                const sede = (p['SEDE'] || '').toString().toUpperCase();
                return nombres.includes(searchNorm) || 
                       dni.includes(searchNorm) || 
                       cargo.includes(searchNorm) || 
                       area.includes(searchNorm) || 
                       sede.includes(searchNorm);
            });
        }

        return filtered;
    }

    /**
     * Calcula métricas agregadas del personal para el Dashboard
     */
    computeStats(records) {
        const total = records.length;
        const sedesCounts = {};
        const areasCounts = {};
        const cargosCounts = {};
        const matrix = {};

        records.forEach(p => {
            const sede = (p['SEDE'] || 'SIN ASIGNAR').toString().trim();
            const area = (p['AREA'] || 'GENERAL').toString().trim();
            const cargo = (p['CARGO'] || 'OPERATIVO').toString().trim();

            sedesCounts[sede] = (sedesCounts[sede] || 0) + 1;
            areasCounts[area] = (areasCounts[area] || 0) + 1;
            cargosCounts[cargo] = (cargosCounts[cargo] || 0) + 1;

            if (!matrix[sede]) matrix[sede] = {};
            matrix[sede][area] = (matrix[sede][area] || 0) + 1;
        });

        // Top 5 Áreas
        const topAreas = Object.entries(areasCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([name, count]) => ({ name, count, percentage: total > 0 ? ((count / total) * 100).toFixed(1) : 0 }));

        return {
            totalPersonal: total,
            totalSedes: Object.keys(sedesCounts).length,
            totalAreas: Object.keys(areasCounts).length,
            totalCargos: Object.keys(cargosCounts).length,
            distribucionSedes: sedesCounts,
            distribucionAreas: areasCounts,
            distribucionCargos: cargosCounts,
            topAreas,
            matrizDensidad: matrix
        };
    }

    /**
     * Invalida la caché de personal para forzar actualización inmediata
     */
    invalidateCache() {
        this.cache.data = null;
        this.cache.lastFetched = null;
    }

    /**
     * Agrega un nuevo colaborador y registra en auditoría
     */
    async createPersonal(data, usuario) {
        const result = await googleSheetsService.createPersonal(data, usuario);
        this.invalidateCache();
        return result;
    }

    /**
     * Actualiza un colaborador existente y registra en auditoría
     */
    async updatePersonal(dni, data, usuario) {
        const result = await googleSheetsService.updatePersonal(dni, data, usuario);
        this.invalidateCache();
        return result;
    }

    /**
     * Elimina un colaborador y registra en auditoría
     */
    async deletePersonal(dni, usuario, motivo) {
        const result = await googleSheetsService.deletePersonal(dni, usuario, motivo);
        this.invalidateCache();
        return result;
    }

    /**
     * Obtiene el historial de auditoría de cambios
     */
    async getAuditHistory() {
        return googleSheetsService.fetchAuditHistory();
    }
}

module.exports = new DataService();
