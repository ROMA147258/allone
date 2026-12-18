/**
 * ==============================================================================
 * SERVICIO DE TESORERÍA & RECAUDACIÓN MUNICIPAL (INGRESOS / CAJA)
 * ==============================================================================
 * Gestiona el cobro por caja de tasas y servicios municipales:
 * - Levantamiento y disposición de desmonte
 * - Alquiler y uso de losas deportivas y complejos recreativos
 * - Trámites TUPA (licencias, ITSE, certificaciones)
 * - Arbitrios y servicios municipales
 */

const hoja = require('../hojaCompleta');

class SigaTesoreriaService {
    /** Vuelve a leer la pestaña ahora mismo */
    async syncFromGoogleSheets() {
        await hoja.cargar('tesoreria');
        return hoja.leer('tesoreria');
    }

    _loadData() {
        return hoja.leer('tesoreria');
    }

    getResumen(query = {}) {
        let list = this._loadData();
        const anio = (query.anio || '').trim();
        if (anio && anio !== 'TODOS' && anio !== 'ALL') {
            const anioNum = parseInt(anio, 10);
            list = list.filter(r => r.anio === anioNum);
        }

        const cobrados = list.filter(r => (r.estado || '').startsWith('Cobrado'));
        const totalRecaudado = cobrados.reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);

        // Agrupación por categoría
        const desmonteTotal = cobrados.filter(r => r.categoria === 'Desmonte').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const lozasTotal = cobrados.filter(r => r.categoria === 'Lozas Deportivas').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const tupaTotal = cobrados.filter(r => r.categoria === 'TUPA & Trámites').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const arbitriosTotal = cobrados.filter(r => r.categoria === 'Arbitrios & Servicios').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);

        return {
            totalRecibos: list.length,
            totalCobrados: cobrados.length,
            totalRecaudadoSoles: Number(totalRecaudado.toFixed(2)),
            desmonteSoles: Number(desmonteTotal.toFixed(2)),
            lozasSoles: Number(lozasTotal.toFixed(2)),
            tupaSoles: Number(tupaTotal.toFixed(2)),
            arbitriosSoles: Number(arbitriosTotal.toFixed(2))
        };
    }

    getIngresos(query = {}) {
        const list = this._loadData();
        const search = (query.search || '').toLowerCase().trim();
        const anio = (query.anio || '').trim();
        const categoria = (query.categoria || query.concepto || 'TODOS').toUpperCase().trim();
        const medioPago = (query.medioPago || 'TODOS').toUpperCase().trim();
        const caja = (query.caja || 'TODOS').trim();
        const fechaInicio = (query.fechaInicio || '').trim();
        const fechaFin = (query.fechaFin || '').trim();
        const orden = (query.orden || 'fecha_desc').toLowerCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);

        let filtered = list;

        if (anio && anio !== 'TODOS' && anio !== 'ALL') {
            const anioNum = parseInt(anio, 10);
            filtered = filtered.filter(r => r.anio === anioNum);
        }

        if (categoria && categoria !== 'TODOS' && categoria !== 'ALL') {
            const catUpper = categoria.toUpperCase();
            filtered = filtered.filter(r => 
                (r.categoria || '').toUpperCase().includes(catUpper) ||
                (r.concepto || '').toUpperCase().includes(catUpper)
            );
        }

        if (medioPago && medioPago !== 'TODOS' && medioPago !== 'ALL') {
            const medioUpper = medioPago.toUpperCase();
            filtered = filtered.filter(r => (r.medioPago || '').toUpperCase().includes(medioUpper));
        }

        if (caja && caja !== 'TODOS' && caja !== 'ALL') {
            filtered = filtered.filter(r => (r.caja || '').includes(caja));
        }

        if (fechaInicio) {
            filtered = filtered.filter(r => r.fecha >= fechaInicio);
        }
        if (fechaFin) {
            filtered = filtered.filter(r => r.fecha <= fechaFin);
        }

        if (search) {
            filtered = filtered.filter(r =>
                (r.nroRecibo && r.nroRecibo.toLowerCase().includes(search)) ||
                (r.contribuyente && r.contribuyente.toLowerCase().includes(search)) ||
                (r.documento && r.documento.toLowerCase().includes(search)) ||
                (r.concepto && r.concepto.toLowerCase().includes(search))
            );
        }

        // Ordenamiento
        if (orden === 'monto_desc') {
            filtered.sort((a, b) => (b.montoTotal || b.totalMonto || 0) - (a.montoTotal || a.totalMonto || 0));
        } else if (orden === 'monto_asc') {
            filtered.sort((a, b) => (a.montoTotal || a.totalMonto || 0) - (b.montoTotal || b.totalMonto || 0));
        } else if (orden === 'fecha_asc') {
            filtered.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
        } else {
            filtered.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
        }

        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        // Agregaciones dinámicas sobre el universo filtrado
        const cobradosFiltrados = filtered.filter(r => (r.estado || '').startsWith('Cobrado'));
        const totalFiltradoSoles = cobradosFiltrados.reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);

        const desmonteFiltrado = cobradosFiltrados.filter(r => r.categoria === 'Desmonte').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const lozasFiltrado = cobradosFiltrados.filter(r => r.categoria === 'Lozas Deportivas').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const tupaFiltrado = cobradosFiltrados.filter(r => r.categoria === 'TUPA & Trámites').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);
        const arbitriosFiltrado = cobradosFiltrados.filter(r => r.categoria === 'Arbitrios & Servicios').reduce((sum, r) => sum + (r.montoTotal || r.totalMonto || 0), 0);

        // Conteo por categoría
        const desmonteCant = cobradosFiltrados.filter(r => r.categoria === 'Desmonte').length;
        const lozasCant = cobradosFiltrados.filter(r => r.categoria === 'Lozas Deportivas').length;
        const tupaCant = cobradosFiltrados.filter(r => r.categoria === 'TUPA & Trámites').length;
        const arbitriosCant = cobradosFiltrados.filter(r => r.categoria === 'Arbitrios & Servicios').length;

        // Agrupación mensual
        const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
        const montosPorMes = new Array(12).fill(0);
        cobradosFiltrados.forEach(r => {
            let mesIdx = 0;
            if (r.fecha) {
                const parts = r.fecha.split('-');
                if (parts.length >= 2) mesIdx = parseInt(parts[1], 10) - 1;
            }
            if (mesIdx >= 0 && mesIdx < 12) {
                montosPorMes[mesIdx] += (r.montoTotal || r.totalMonto || 0);
            }
        });

        // Agrupación por medios de pago
        const mediosMap = {};
        cobradosFiltrados.forEach(r => {
            const m = r.medioPago || 'Efectivo';
            mediosMap[m] = (mediosMap[m] || 0) + (r.montoTotal || r.totalMonto || 0);
        });

        const chartData = {
            categorias: {
                desmonte: Number(desmonteFiltrado.toFixed(2)),
                lozas: Number(lozasFiltrado.toFixed(2)),
                tupa: Number(tupaFiltrado.toFixed(2)),
                arbitrios: Number(arbitriosFiltrado.toFixed(2))
            },
            mesesLabels: mesesNombres,
            mesesMontos: montosPorMes.map(m => Math.round(m * 100) / 100),
            mediosLabels: Object.keys(mediosMap),
            mediosMontos: Object.values(mediosMap).map(m => Math.round(m * 100) / 100),
            totalFiltrados: totalRecords,
            totalFiltradoSoles: Number(totalFiltradoSoles.toFixed(2))
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            kpis: {
                totalRecaudado: Number(totalFiltradoSoles.toFixed(2)),
                totalRecibos: totalRecords,
                desmonteSoles: Number(desmonteFiltrado.toFixed(2)),
                desmonteCant,
                lozasSoles: Number(lozasFiltrado.toFixed(2)),
                lozasCant,
                tupaSoles: Number(tupaFiltrado.toFixed(2)),
                tupaCant,
                arbitriosSoles: Number(arbitriosFiltrado.toFixed(2)),
                arbitriosCant
            },
            chartData,
            data: paginated
        };
    }
}

module.exports = new SigaTesoreriaService();
