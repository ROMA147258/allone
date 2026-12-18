/**
 * CASO DE USO: GestionarPersonalUseCase (Arquitectura Hexagonal - Casos de Uso de Negocio)
 * Orquesta la lógica de negocio consumiendo el puerto de salida IPersonalRepository.
 */

const PersonalEntity = require('../entities/PersonalEntity');

class GestionarPersonalUseCase {
    /**
     * @param {IPersonalRepository} personalRepository - Adaptador que implementa el puerto
     */
    constructor(personalRepository) {
        if (!personalRepository) {
            throw new Error('GestionarPersonalUseCase requiere una instancia que implemente IPersonalRepository.');
        }
        this.repository = personalRepository;
    }

    async listarPersonal(filtros = {}, forceRefresh = false) {
        const rawResult = await this.repository.findAll(forceRefresh);
        const dataList = Array.isArray(rawResult.data) ? rawResult.data : rawResult;

        // Hidratar entidades de dominio para asegurar consistencia
        // (una fila incompleta en la hoja se omite, no tumba el padrón entero)
        const entities = dataList.flatMap(item => { try { return [new PersonalEntity({
            id: item.id || item.dni || item['DNI'],
            dni: item.dni || item['DNI'],
            nombres: item.nombres || item['NOMBRES'] || item['APELLIDOS Y NOMBRES'],
            cargo: item.cargo || item['CARGO'],
            area: item.area || item['AREA'] || item['GERENCIA'],
            sede: item.sede || item['SEDE'],
            estado: item.estado || item['ESTADO'] || 'ACTIVO',
            sueldo: item.sueldo || item['SUELDO'] || item['REMUNERACION'] || 0,
            fechaIngreso: item.fechaIngreso || item['FECHA_INGRESO'] || null
        })]; } catch (e) { console.warn(`[Personal] Fila omitida (${item.nombres || 'sin nombre'}): ${e.message}`); return []; } });

        let resultado = entities;

        if (filtros.sede) {
            const s = filtros.sede.toLowerCase();
            resultado = resultado.filter(p => p.sede && p.sede.toLowerCase().includes(s));
        }
        if (filtros.area) {
            const a = filtros.area.toLowerCase();
            resultado = resultado.filter(p => p.area && p.area.toLowerCase().includes(a));
        }
        if (filtros.cargo) {
            const c = filtros.cargo.toLowerCase();
            resultado = resultado.filter(p => p.cargo && p.cargo.toLowerCase().includes(c));
        }
        if (filtros.search) {
            const q = filtros.search.toLowerCase();
            resultado = resultado.filter(p => 
                (p.nombres && p.nombres.toLowerCase().includes(q)) ||
                (p.dni && p.dni.includes(q))
            );
        }

        return {
            total: resultado.length,
            totalGeneral: entities.length,
            source: rawResult.source || 'ADAPTER',
            cached: rawResult.cached || false,
            data: resultado.map(e => e.toJSON())
        };
    }
}

module.exports = GestionarPersonalUseCase;

