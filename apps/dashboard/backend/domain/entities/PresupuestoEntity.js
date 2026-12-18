/**
 * ENTIDAD DE DOMINIO: PresupuestoEntity (Arquitectura Hexagonal - Núcleo de Dominio)
 * Encapsula las reglas puras del negocio presupuestal público (PIA, PIM, Devengado, Girado, Saldo)
 * y sanea datos sensibles protegiendo la privacidad según Ley N° 29733.
 */

const ValidationDomainService = require('../validationDomainService');

class PresupuestoEntity {
    constructor({
        id,
        anio,
        tipo,
        nroPedido,
        nroOrden,
        fecha,
        descripcion,
        centroCosto,
        centroCostoOriginal,
        unidad,
        clasificador,
        estado,
        cantAnual = 1,
        precioUnit = 0,
        totalValor = 0,
        codigo,
        meta,
        rubro,
        fuenteFinanciamiento,
        pia = 0,
        pim = 0,
        devengado = 0,
        girado = 0
    } = {}) {
        this.id = id || codigo || null;
        this.anio = anio ? parseInt(anio, 10) : null;
        this.tipo = tipo ? String(tipo).toUpperCase() : null;
        this.nroPedido = nroPedido ? String(nroPedido).trim() : null;
        this.nroOrden = nroOrden || null;
        this.fecha = fecha || null;

        // Sanitizar y limpiar datos personales sensibles en la descripción
        const rawDesc = descripcion || meta || '';
        this.descripcion = ValidationDomainService.maskSensitiveText(
            ValidationDomainService.sanitizeText(rawDesc, 500)
        );

        this.centroCosto = centroCosto || null;
        this.centroCostoOriginal = centroCostoOriginal || null;
        this.unidad = unidad ? ValidationDomainService.sanitizeText(unidad, 200) : null;
        this.clasificador = clasificador || null;
        this.estado = estado || 'Aprobado';
        this.cantAnual = parseFloat(cantAnual) || 1;
        this.precioUnit = parseFloat(precioUnit) || 0;
        this.totalValor = parseFloat(totalValor) || (this.cantAnual * this.precioUnit) || 0;

        this.codigo = codigo || this.id;
        this.meta = meta || this.unidad || '';
        this.rubro = rubro || this.clasificador || '';
        this.fuenteFinanciamiento = fuenteFinanciamiento || '';
        this.pia = parseFloat(pia) || 0;
        this.pim = parseFloat(pim) || this.totalValor || 0;
        this.devengado = parseFloat(devengado) || 0;
        this.girado = parseFloat(girado) || 0;
    }

    /**
     * Calcula el Saldo Presupuestal disponible (PIM - Devengado)
     */
    get saldo() {
        return Math.max(0, this.pim - this.devengado);
    }

    /**
     * Calcula el Porcentaje de Avance Presupuestal
     */
    get porcentajeAvance() {
        if (this.pim <= 0) return 0;
        const avance = (this.devengado / this.pim) * 100;
        return parseFloat(avance.toFixed(2));
    }

    /**
     * Determina si la partida presupuestal tiene riesgo de subejecución
     * @param {number} umbralPorcentaje - Porcentaje mínimo esperado a la fecha
     */
    tieneRiesgoSubejecucion(umbralPorcentaje = 60) {
        return this.porcentajeAvance < umbralPorcentaje;
    }

    toJSON() {
        return {
            id: this.id,
            anio: this.anio,
            tipo: this.tipo,
            nroPedido: this.nroPedido,
            nroOrden: this.nroOrden,
            fecha: this.fecha,
            descripcion: this.descripcion,
            centroCosto: this.centroCosto,
            centroCostoOriginal: this.centroCostoOriginal,
            unidad: this.unidad,
            clasificador: this.clasificador,
            estado: this.estado,
            cantAnual: this.cantAnual,
            precioUnit: this.precioUnit,
            totalValor: this.totalValor,
            codigo: this.codigo,
            meta: this.meta,
            rubro: this.rubro,
            fuenteFinanciamiento: this.fuenteFinanciamiento,
            pia: this.pia,
            pim: this.pim,
            devengado: this.devengado,
            girado: this.girado,
            saldo: this.saldo,
            porcentajeAvance: this.porcentajeAvance,
            alertaSubejecucion: this.tieneRiesgoSubejecucion()
        };
    }
}

module.exports = PresupuestoEntity;
