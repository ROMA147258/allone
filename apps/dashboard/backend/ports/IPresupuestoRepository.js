/**
 * PUERTO DE SALIDA (Driven Port): IPresupuestoRepository
 * Arquitectura Hexagonal — Define el contrato para la consulta y consolidación presupuestal
 * independiente de si proviene del SIGA, SIAF o archivos locales.
 */

class IPresupuestoRepository {
    async getEjecucionPresupuestal(anio, options = {}) {
        throw new Error('Método getEjecucionPresupuestal() no implementado.');
    }

    async getDetallePorMeta(metaId) {
        throw new Error('Método getDetallePorMeta() no implementado.');
    }

    async getNecesidades(query = {}) {
        throw new Error('Método getNecesidades() no implementado.');
    }

    async getResumenAreas(query = {}) {
        throw new Error('Método getResumenAreas() no implementado.');
    }
}

module.exports = IPresupuestoRepository;
