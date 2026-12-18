/**
 * CASO DE USO: GestionarPresupuestoUseCase (Arquitectura Hexagonal - Casos de Uso de Negocio)
 * Orquesta la lógica de negocio presupuestal consumiendo el puerto de salida IPresupuestoRepository.
 */

const PresupuestoEntity = require('../entities/PresupuestoEntity');
const IPresupuestoRepository = require('../../ports/IPresupuestoRepository');

class GestionarPresupuestoUseCase {
    /**
     * @param {IPresupuestoRepository} presupuestoRepository - Adaptador que implementa el puerto
     */
    constructor(presupuestoRepository) {
        if (!presupuestoRepository) {
            throw new Error('GestionarPresupuestoUseCase requiere una instancia que implemente IPresupuestoRepository.');
        }
        this.repository = presupuestoRepository;
    }

    /**
     * Obtiene y pagina las necesidades presupuestales hidratando entidades de dominio
     */
    async obtenerNecesidades(query = {}) {
        const rawResult = await this.repository.getNecesidades(query);
        if (rawResult && Array.isArray(rawResult.data)) {
            // Hidratar entidades de dominio sobre los ítems para garantizar consistencia y saneamiento de datos
            rawResult.data = rawResult.data.map(item => new PresupuestoEntity(item).toJSON());
        }
        return rawResult;
    }

    /**
     * Obtiene el consolidado presupuestal por gerencias y subgerencias
     */
    async obtenerResumenAreas(query = {}) {
        return await this.repository.getResumenAreas(query);
    }

    /**
     * Retorna la ejecución presupuestal agregada para un año fiscal
     */
    async obtenerEjecucionPresupuestal(anio = '2026', options = {}) {
        const entity = await this.repository.getEjecucionPresupuestal(anio, options);
        return entity instanceof PresupuestoEntity ? entity.toJSON() : new PresupuestoEntity(entity).toJSON();
    }

    /**
     * Retorna el detalle analítico por meta o centro de costo
     */
    async obtenerDetallePorMeta(metaId) {
        const list = await this.repository.getDetallePorMeta(metaId);
        return list.map(item => item instanceof PresupuestoEntity ? item.toJSON() : new PresupuestoEntity(item).toJSON());
    }
}

module.exports = GestionarPresupuestoUseCase;

