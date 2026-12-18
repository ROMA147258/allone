/**
 * ==============================================================================
 * SERVICIO DE LOGÍSTICA & ADQUISICIONES SIGA (OC y OS)
 * ==============================================================================
 * Procesa Órdenes de Compra y Servicio con soporte avanzado de filtros:
 * - Filtro por Año fiscal
 * - Filtro por Tipo (Compra / Servicio)
 * - Filtro por Rango de Montos
 * - Búsqueda de texto en vivo
 */

const hoja = require('../hojaCompleta');

class SigaLogisticaService {
    _loadData() {
        return hoja.leer('logistica');
    }

    getResumen() {
        const { ordenesCompra, ordenesServicio } = this._loadData();

        const totalMontoOC = ordenesCompra.reduce((sum, r) => sum + (r.totalSoles || 0), 0);
        const totalMontoOS = ordenesServicio.reduce((sum, r) => sum + (r.totalSoles || 0), 0);

        return {
            totalOC: ordenesCompra.length,
            totalOS: ordenesServicio.length,
            montoTotalOC: Number(totalMontoOC.toFixed(2)),
            montoTotalOS: Number(totalMontoOS.toFixed(2)),
            montoGlobal: Number((totalMontoOC + totalMontoOS).toFixed(2))
        };
    }

    getOrdenes(query = {}) {
        const { ordenesCompra, ordenesServicio } = this._loadData();
        const tipo = (query.tipo || 'TODOS').toUpperCase();
        const anio = (query.anio || '').trim();
        const rangoMonto = (query.rangoMonto || '').trim();
        const search = (query.search || '').toLowerCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);

        let list = [];
        if (tipo === 'COMPRA') {
            list = ordenesCompra;
        } else if (tipo === 'SERVICIO') {
            list = ordenesServicio;
        } else {
            list = [...ordenesCompra, ...ordenesServicio];
        }

        // Filtro por año
        if (anio && anio !== 'TODOS' && anio !== 'ALL') {
            list = list.filter(r => r.anio === anio);
        }

        // Filtro por rango de monto
        if (rangoMonto === 'MENOR_5K') {
            list = list.filter(r => (r.totalSoles || 0) < 5000);
        } else if (rangoMonto === '5K_30K') {
            list = list.filter(r => (r.totalSoles || 0) >= 5000 && (r.totalSoles || 0) <= 30000);
        } else if (rangoMonto === 'MAYOR_30K') {
            list = list.filter(r => (r.totalSoles || 0) > 30000);
        }

        // Búsqueda textual
        if (search) {
            list = list.filter(r =>
                (r.proveedor && r.proveedor.toLowerCase().includes(search)) ||
                (r.item && r.item.toLowerCase().includes(search)) ||
                (r.dependencia && r.dependencia.toLowerCase().includes(search)) ||
                String(r.nroOrden).includes(search)
            );
        }
        // Ordenamiento
        const orden = (query.orden || 'monto_desc').toLowerCase().trim();
        if (orden === 'alfa_asc') {
            list.sort((a, b) => (a.proveedor || '').localeCompare(b.proveedor || '', 'es', { sensitivity: 'base' }));
        } else if (orden === 'alfa_desc') {
            list.sort((a, b) => (b.proveedor || '').localeCompare(a.proveedor || '', 'es', { sensitivity: 'base' }));
        } else if (orden === 'monto_asc') {
            list.sort((a, b) => (a.totalSoles || 0) - (b.totalSoles || 0));
        } else if (orden === 'monto_desc') {
            list.sort((a, b) => (b.totalSoles || 0) - (a.totalSoles || 0));
        } else if (orden === 'fecha_desc') {
            list.sort((a, b) => (b.nroOrden || 0) - (a.nroOrden || 0));
        }

        const totalRecords = list.length;
        const startIndex = (page - 1) * limit;
        const paginated = list.slice(startIndex, startIndex + limit);

        // Años disponibles en el catálogo
        const allList = [...ordenesCompra, ...ordenesServicio];
        const aniosDisponibles = [...new Set(allList.map(r => r.anio).filter(Boolean))].sort().reverse();

        // Métricas y agregaciones dinámicas para sincronizar KPIs y diagramas al filtrar
        const ocFiltered = list.filter(r => r.tipo === 'COMPRA');
        const osFiltered = list.filter(r => r.tipo === 'SERVICIO');
        const montoOC = ocFiltered.reduce((sum, r) => sum + (r.totalSoles || 0), 0);
        const montoOS = osFiltered.reduce((sum, r) => sum + (r.totalSoles || 0), 0);
        const montoGlobal = montoOC + montoOS;

        const areaMap = {};
        list.forEach(r => {
            const ar = (r.dependencia || r.area || 'Gerencia Municipal').trim();
            if (ar && ar !== '-') {
                areaMap[ar] = (areaMap[ar] || 0) + (r.totalSoles || 0);
            }
        });
        const topAreas = Object.entries(areaMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([area, monto]) => ({ area, monto: Math.round(monto * 100) / 100 }));

        const resumenFiltrado = {
            totalOC: ocFiltered.length,
            totalOS: osFiltered.length,
            montoTotalOC: Number(montoOC.toFixed(2)),
            montoTotalOS: Number(montoOS.toFixed(2)),
            montoGlobal: Number(montoGlobal.toFixed(2)),
            topAreas
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            aniosDisponibles,
            resumenFiltrado,
            chartData: resumenFiltrado,
            data: paginated
        };
    }
}

module.exports = new SigaLogisticaService();
