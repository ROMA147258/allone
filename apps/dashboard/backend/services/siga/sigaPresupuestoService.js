/**
 * ==============================================================================
 * SERVICIO DE CUADRO MULTIANUAL DE NECESIDADES & PRESUPUESTO SIGA
 * ==============================================================================
 */

const hoja = require('../hojaCompleta');
const IPresupuestoRepository = require('../../ports/IPresupuestoRepository');
const PresupuestoEntity = require('../../domain/entities/PresupuestoEntity');

function getOrgClassification(rawUnidad) {
    const u = (rawUnidad || '').toUpperCase();
    let areaKey = 'ALCALDIA_SECRETARIA';
    let areaName = 'Alcaldía, Secretaría General y Asesoría';

    if (u.includes('SEGURIDAD CIUDADANA') || u.includes('SERENAZGO') || u.includes('RIESGO DE DESASTRES') || u.includes('SEGURIDAD CIUDANA')) {
        areaKey = 'SEGURIDAD';
        areaName = 'Gerencia de Seguridad Ciudadana';
    } else if (u.includes('DESARROLLO URBANO') || u.includes('OBRAS') || u.includes('CATASTRO')) {
        areaKey = 'URBANO';
        areaName = 'Gerencia de Desarrollo Urbano';
    } else if (u.includes('SALUD') || u.includes('PROGRAMAS ALIMENTAR') || u.includes('EDUCACION') || u.includes('EDUCACIÓN') || u.includes('PARTICIPACI') || (u.includes('DESARROLLO HUMANO') && !u.includes('URBANO')) || u.includes('DESARROLLO ECON')) {
        areaKey = 'HUMANO';
        areaName = 'Gerencia de Desarrollo Humano';
    } else if (u.includes('DESARROLLO AMBIENTAL') || u.includes('LIMPIEZA') || u.includes('SANIDAD') || u.includes('ÁREAS VERDES') || u.includes('AREAS VERDES')) {
        areaKey = 'AMBIENTAL';
        areaName = 'Gerencia de Desarrollo Ambiental y Servicios';
    } else if (u.includes('TRIBUTARIA') || u.includes('RENTAS') || u.includes('RECAUDACION') || u.includes('RECAUDACIÓN') || u.includes('COACTIVA')) {
        areaKey = 'TRIBUTARIA';
        areaName = 'Gerencia de Administración Tributaria';
    } else if (u.includes('LOGISTICA') || u.includes('LOGÍSTICA') || u.includes('PATRIMONIAL') || u.includes('RECURSOS HUMANOS') || u.includes('RRHH') || u.includes('TESORER') || u.includes('CONTABILIDAD') || u.includes('ADMINISTRACIÓN Y FINANZAS') || u.includes('ADMINISTRACION Y FINANZAS') || u.includes('TECNOLOGÍA DE LA INFORMACIÓN') || u.includes('TECNOLOGIA DE LA INFORMACION')) {
        areaKey = 'ADMINISTRACION';
        areaName = 'Gerencia de Administración y Finanzas';
    } else if (u.includes('PLANEAMIENTO') || u.includes('PRESUPUESTO')) {
        areaKey = 'PLANEAMIENTO';
        areaName = 'Gerencia de Planeamiento y Presupuesto';
    } else if (u.includes('FISCALIZACIÓN') || u.includes('FISCALIZACION')) {
        areaKey = 'FISCALIZACION';
        areaName = 'Fiscalización y Control';
    } else if (u.includes('SECRETARIA') || u.includes('IMAGEN') || u.includes('DOCUMENTARIA') || u.includes('TECNOLOGIA') || u.includes('PROCURADUR') || u.includes('GERENCIA MUNICIPAL') || u.includes('ALCALD')) {
        areaKey = 'ALCALDIA_SECRETARIA';
        areaName = 'Alcaldía, Secretaría General y Asesoría';
    }
    return { areaKey, areaName };
}

class SigaPresupuestoService extends IPresupuestoRepository {
    _loadData() {
        return hoja.leer('presupuesto');
    }

    getNecesidades(query = {}) {
        const list = this._loadData();
        const search = (query.search || '').toLowerCase().trim();
        const clasificador = (query.clasificador || '').toLowerCase().trim();
        const tipoGasto = (query.tipoGasto || '').trim();
        const unidad = (query.unidad || query.centroCosto || '').toUpperCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);

        let filtered = list;

        if (tipoGasto && tipoGasto !== 'TODOS' && tipoGasto !== 'ALL') {
            const tg = tipoGasto.toUpperCase();
            filtered = filtered.filter(i => {
                const c = (i.clasificador || '').toUpperCase();
                const t = (i.tipo || '').toUpperCase();
                if (tg === 'BIEN' || tg === '2.3.1') return t === 'BIEN' || c.includes('2.3.1');
                if (tg === 'SERVICIO' || tg === '2.3.2') return t === 'SERVICIO' || c.includes('2.3.2');
                if (tg === '2.6') return c.includes('2.6');
                if (tg === '2.3') return c.includes('2.3');
                return c.includes(tg) || t.includes(tg);
            });
        }

        if (unidad && unidad !== 'TODOS' && unidad !== 'ALL') {
            filtered = filtered.filter(i => {
                const u = (i.unidad || '').toUpperCase();
                const cc = (i.centroCosto || '').toUpperCase();
                return u.includes(unidad) || cc.includes(unidad);
            });
        }

        if (search) {
            filtered = filtered.filter(i =>
                (i.descripcion && i.descripcion.toLowerCase().includes(search)) ||
                (i.centroCosto && i.centroCosto.toLowerCase().includes(search)) ||
                (i.unidad && i.unidad.toLowerCase().includes(search)) ||
                (i.clasificador && i.clasificador.toLowerCase().includes(search)) ||
                (i.nroPedido && i.nroPedido.toLowerCase().includes(search))
            );
        }

        if (clasificador) {
            filtered = filtered.filter(i => i.clasificador && i.clasificador.toLowerCase().includes(clasificador));
        }

        const orden = (query.orden || 'monto_desc').toLowerCase().trim();
        if (orden === 'alfa_asc') {
            filtered.sort((a, b) => a.descripcion.localeCompare(b.descripcion, 'es', { sensitivity: 'base' }));
        } else if (orden === 'alfa_desc') {
            filtered.sort((a, b) => b.descripcion.localeCompare(a.descripcion, 'es', { sensitivity: 'base' }));
        } else if (orden === 'monto_asc') {
            filtered.sort((a, b) => (a.totalValor || 0) - (b.totalValor || 0));
        } else if (orden === 'monto_desc') {
            filtered.sort((a, b) => (b.totalValor || 0) - (a.totalValor || 0));
        }

        const totalMonto = filtered.reduce((sum, i) => sum + (i.totalValor || 0), 0);
        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        // Agrupación analítica dinámica sobre el universo filtrado
        let montoBienes = 0, montoServicios = 0, montoActivos = 0;
        const desgloseClasificador = {};
        const centrosCountMap = {};
        const centrosMontoMap = {};

        filtered.forEach(it => {
            const val = Number(it.totalValor || it.precioUnit || 0);
            const clasif = String(it.clasificador || '');
            const tipo = String(it.tipo || '').toUpperCase();

            if (clasif.includes('2.6')) {
                montoActivos += val;
            } else if (tipo === 'SERVICIO' || clasif.includes('2.3.2')) {
                montoServicios += val;
            } else {
                montoBienes += val;
            }

            const prefix = clasif.substring(0, 5) || '2.3.1';
            desgloseClasificador[prefix] = (desgloseClasificador[prefix] || 0) + val;

            const cName = (it.unidad || 'Sin Centro').toUpperCase().trim();
            centrosCountMap[cName] = (centrosCountMap[cName] || 0) + 1;
            centrosMontoMap[cName] = (centrosMontoMap[cName] || 0) + val;
        });

        const sortedCentros = Object.keys(centrosCountMap).sort((a, b) => centrosMontoMap[b] - centrosMontoMap[a]).slice(0, 6);
        const friendlyName = (name) => {
            return name
                .replace(/^SUBGERENCIA DE\s+/i, 'SG. ')
                .replace(/^GERENCIA DE\s+/i, 'G. ')
                .replace(/^UNIDAD DE\s+/i, 'U. ')
                .replace(/^OFICINA DE\s+/i, 'Of. ')
                .replace(/^PROCURADURÍA\s+/i, 'Procuraduría ')
                .trim();
        };

        const chartData = {
            tiposLabels: ['2.3.1 Bienes y Suministros', '2.3.2 Servicios y Locación', '2.6 Activos / Maquinarias'],
            tiposMontos: [
                Math.round(montoBienes * 100) / 100,
                Math.round(montoServicios * 100) / 100,
                Math.round(montoActivos * 100) / 100
            ],
            monto23: Math.round((montoBienes + montoServicios) * 100) / 100,
            monto26: Math.round(montoActivos * 100) / 100,
            montoBienes: Math.round(montoBienes * 100) / 100,
            montoServicios: Math.round(montoServicios * 100) / 100,
            topUnidadesLabels: sortedCentros.map(friendlyName),
            topUnidadesFullLabels: sortedCentros,
            topUnidadesValues: sortedCentros.map(k => centrosCountMap[k]),
            topUnidadesMontos: sortedCentros.map(k => Math.round(centrosMontoMap[k] * 100) / 100),
            desgloseClasificador,
            totalFiltrados: totalRecords
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            totalProgramadoSoles: Number(totalMonto.toFixed(2)),
            desgloseClasificador,
            chartData,
            data: paginated
        };
    }

    getResumenAreas(query = {}) {
        const list = this._loadData();
        const anioFiltro = (query.anio || 'TODOS').toString().trim();

        const areaMap = {};
        const subMap = {};
        const mensualGlobal = {};
        let totalGeneral = 0;
        let total2024 = 0, total2025 = 0, total2026 = 0;
        let globalMinNum = 99999999, globalMaxNum = 0;
        let globalFechaInicio = '', globalFechaFin = '';

        list.forEach(item => {
            const val = parseFloat(item.totalValor) || 0;
            const itemAnio = String(item.anio || '2024');
            const unidadStr = (item.unidad || item.centroCosto || 'OTRO').trim();
            const org = getOrgClassification(unidadStr);
            const areaName = org.areaName;

            totalGeneral += val;
            if (itemAnio === '2024') total2024 += val;
            if (itemAnio === '2025') total2025 += val;
            if (itemAnio === '2026') total2026 += val;

            let itemDateNum = 0;
            if (item.fecha) {
                const parts = item.fecha.split('/');
                if (parts.length === 3) {
                    const d = parseInt(parts[0], 10);
                    const m = parseInt(parts[1], 10);
                    const y = parseInt(parts[2], 10);
                    itemDateNum = y * 10000 + m * 100 + d;
                    if (itemDateNum < globalMinNum) {
                        globalMinNum = itemDateNum;
                        globalFechaInicio = item.fecha;
                    }
                    if (itemDateNum > globalMaxNum) {
                        globalMaxNum = itemDateNum;
                        globalFechaFin = item.fecha;
                    }
                    const ym = String(m).padStart(2, '0') + '/' + y;
                    mensualGlobal[ym] = (mensualGlobal[ym] || 0) + val;
                }
            }

            // Agrupación por Gerencia / Área
            if (!areaMap[areaName]) {
                areaMap[areaName] = {
                    area: areaName,
                    areaKey: org.areaKey,
                    total: 0,
                    monto2024: 0,
                    monto2025: 0,
                    monto2026: 0,
                    pedidos: 0,
                    fechaInicio: item.fecha || '',
                    fechaFin: item.fecha || '',
                    _minNum: itemDateNum || 99999999,
                    _maxNum: itemDateNum || 0,
                    meses: {},
                    subgerencias: new Set()
                };
            }
            areaMap[areaName].total += val;
            areaMap[areaName].pedidos += 1;
            areaMap[areaName].subgerencias.add(unidadStr);
            if (itemAnio === '2024') areaMap[areaName].monto2024 += val;
            if (itemAnio === '2025') areaMap[areaName].monto2025 += val;
            if (itemAnio === '2026') areaMap[areaName].monto2026 += val;

            if (itemDateNum > 0) {
                if (itemDateNum < areaMap[areaName]._minNum) {
                    areaMap[areaName]._minNum = itemDateNum;
                    areaMap[areaName].fechaInicio = item.fecha;
                }
                if (itemDateNum > areaMap[areaName]._maxNum) {
                    areaMap[areaName]._maxNum = itemDateNum;
                    areaMap[areaName].fechaFin = item.fecha;
                }
                const parts = item.fecha.split('/');
                const ym = String(parts[1]).padStart(2, '0') + '/' + parts[2];
                areaMap[areaName].meses[ym] = (areaMap[areaName].meses[ym] || 0) + val;
            }

            // Agrupación por Subgerencia
            if (!subMap[unidadStr]) {
                subMap[unidadStr] = {
                    subgerencia: unidadStr,
                    areaPadre: areaName,
                    areaKey: org.areaKey,
                    total: 0,
                    monto2024: 0,
                    monto2025: 0,
                    monto2026: 0,
                    pedidos: 0,
                    fechaInicio: item.fecha || '',
                    fechaFin: item.fecha || '',
                    _minNum: itemDateNum || 99999999,
                    _maxNum: itemDateNum || 0,
                    meses: {}
                };
            }
            subMap[unidadStr].total += val;
            subMap[unidadStr].pedidos += 1;
            if (itemAnio === '2024') subMap[unidadStr].monto2024 += val;
            if (itemAnio === '2025') subMap[unidadStr].monto2025 += val;
            if (itemAnio === '2026') subMap[unidadStr].monto2026 += val;

            if (itemDateNum > 0) {
                if (itemDateNum < subMap[unidadStr]._minNum) {
                    subMap[unidadStr]._minNum = itemDateNum;
                    subMap[unidadStr].fechaInicio = item.fecha;
                }
                if (itemDateNum > subMap[unidadStr]._maxNum) {
                    subMap[unidadStr]._maxNum = itemDateNum;
                    subMap[unidadStr].fechaFin = item.fecha;
                }
                const parts = item.fecha.split('/');
                const ym = String(parts[1]).padStart(2, '0') + '/' + parts[2];
                subMap[unidadStr].meses[ym] = (subMap[unidadStr].meses[ym] || 0) + val;
            }
        });

        const baseTotal = (anioFiltro === '2024') ? total2024 :
                          (anioFiltro === '2025') ? total2025 :
                          (anioFiltro === '2026') ? total2026 : totalGeneral;

        const gerencias = Object.values(areaMap).map(g => {
            const montoActivo = (anioFiltro === '2024') ? g.monto2024 :
                                (anioFiltro === '2025') ? g.monto2025 :
                                (anioFiltro === '2026') ? g.monto2026 : g.total;
            return {
                area: g.area,
                areaKey: g.areaKey,
                total: Number(g.total.toFixed(2)),
                montoActivo: Number(montoActivo.toFixed(2)),
                monto2024: Number(g.monto2024.toFixed(2)),
                monto2025: Number(g.monto2025.toFixed(2)),
                monto2026: Number(g.monto2026.toFixed(2)),
                pedidos: g.pedidos,
                porcentaje: baseTotal > 0 ? Number(((montoActivo / baseTotal) * 100).toFixed(1)) : 0,
                fechaInicio: g.fechaInicio || '-',
                fechaFin: g.fechaFin || '-',
                subgerenciasCount: g.subgerencias.size,
                meses: g.meses
            };
        }).sort((a, b) => b.montoActivo - a.montoActivo);

        const subgerencias = Object.values(subMap).map(s => {
            const montoActivo = (anioFiltro === '2024') ? s.monto2024 :
                                (anioFiltro === '2025') ? s.monto2025 :
                                (anioFiltro === '2026') ? s.monto2026 : s.total;
            return {
                subgerencia: s.subgerencia,
                areaPadre: s.areaPadre,
                areaKey: s.areaKey,
                total: Number(s.total.toFixed(2)),
                montoActivo: Number(montoActivo.toFixed(2)),
                monto2024: Number(s.monto2024.toFixed(2)),
                monto2025: Number(s.monto2025.toFixed(2)),
                monto2026: Number(s.monto2026.toFixed(2)),
                pedidos: s.pedidos,
                porcentaje: baseTotal > 0 ? Number(((montoActivo / baseTotal) * 100).toFixed(1)) : 0,
                fechaInicio: s.fechaInicio || '-',
                fechaFin: s.fechaFin || '-',
                meses: s.meses
            };
        }).sort((a, b) => b.montoActivo - a.montoActivo);

        return {
            anioFiltro,
            totales: {
                totalGeneral: Number(totalGeneral.toFixed(2)),
                total2024: Number(total2024.toFixed(2)),
                total2025: Number(total2025.toFixed(2)),
                total2026: Number(total2026.toFixed(2)),
                pedidosTotal: list.length,
                subgerenciasCount: subgerencias.length,
                fechaInicio: globalFechaInicio,
                fechaFin: globalFechaFin
            },
            gerencias,
            subgerencias,
            mensualGlobal
        };
    }

    /**
     * Implementación del puerto IPresupuestoRepository: Consolidado Anual
     */
    async getEjecucionPresupuestal(anio = '2026', options = {}) {
        const list = this._loadData();
        const strAnio = String(anio || '2026').trim();
        const filtered = (strAnio === 'TODOS' || strAnio === 'ALL')
            ? list
            : list.filter(i => String(i.anio) === strAnio);

        let totalPim = 0;
        let totalDevengado = 0;
        let totalGirado = 0;

        filtered.forEach(i => {
            const val = parseFloat(i.totalValor) || 0;
            totalPim += val;
            if ((i.estado || '').includes('Atendido') || (i.estado || '').includes('Aprobado')) {
                totalDevengado += val;
                totalGirado += val * 0.95; // Girado real estimado
            }
        });

        return new PresupuestoEntity({
            codigo: `EJECUCION_${strAnio}`,
            meta: `Ejecución Presupuestal Consolidada ${strAnio}`,
            rubro: 'Recursos Ordinarios / Canon',
            fuenteFinanciamiento: 'Rubro Municipal',
            pia: Number((totalPim * 0.85).toFixed(2)),
            pim: Number(totalPim.toFixed(2)),
            devengado: Number(totalDevengado.toFixed(2)),
            girado: Number(totalGirado.toFixed(2))
        });
    }

    /**
     * Implementación del puerto IPresupuestoRepository: Detalle por Meta / Centro de Costo
     */
    async getDetallePorMeta(metaId) {
        const list = this._loadData();
        const cleanMeta = String(metaId || '').toLowerCase().trim();
        const matched = list.filter(i =>
            (i.centroCosto && i.centroCosto.toLowerCase().includes(cleanMeta)) ||
            (i.unidad && i.unidad.toLowerCase().includes(cleanMeta)) ||
            (i.nroPedido && i.nroPedido.toLowerCase().includes(cleanMeta))
        );
        return matched.map(i => new PresupuestoEntity(i));
    }
}

module.exports = new SigaPresupuestoService();
