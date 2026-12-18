/**
 * ==============================================================================
 * SERVICIO DE MARGESÍ DE BIENES Y PATRIMONIO MUNICIPAL SIGA
 * ==============================================================================
 */

const hoja = require('../hojaCompleta');

class SigaPatrimonioService {
    _loadData() {
        return hoja.leer('patrimonio').map((a, idx) => {
            const cod = String(a.codigoMargesi || a.codigoActivo || `PAT-${idx + 1}`).trim();
            const nom = String(a.nombreActivo || a.descripcion || 'BIEN PATRIMONIAL').trim();
            const cust = String(a.custodio || a.empleadoResponsable || 'Sin custodio asignado').trim();
            const cc = String(a.centroCosto || '01.01').trim();
            const area = String(a.area || 'ADMINISTRACIÓN CENTRAL').trim();
            const mc = String(a.marca || 'S/M').trim();
            const mod = String(a.modelo || 'S/M').trim();
            const ser = String(a.serie || 'S/S').trim();
            const estC = String(a.estadoConservacion || 'Bueno').trim();
            const estA = String(a.estado || 'Activo Operativo').trim();
            const val = typeof a.valorInicial === 'number' ? a.valorInicial : (parseFloat(a.valorInicial) || 0);

            return {
                id: a.id || (idx + 1),
                codigoMargesi: cod,
                codigoActivo: cod,
                nombreActivo: nom,
                descripcion: nom,
                marca: mc,
                modelo: mod,
                serie: ser,
                estadoConservacion: estC,
                centroCosto: cc,
                area: area,
                custodio: cust,
                empleadoResponsable: cust,
                dniCustodio: String(a.dniCustodio || '').trim(),
                valorInicial: Math.round(val * 100) / 100,
                estado: estA
            };
        });
    }

    getActivos(query = {}) {
        const list = this._loadData();
        const search = (query.search || '').toLowerCase().trim();
        const centroCosto = (query.centroCosto || '').toLowerCase().trim();
        const categoria = (query.categoria || '').toUpperCase().trim();
        const page = Math.max(1, parseInt(query.page || 1, 10));
        const limit = Math.max(1, parseInt(query.limit || 20, 10));

        let filtered = list;

        // Filtro por categoría
        if (categoria === 'COMPUTO') {
            const keys = ['COMPUTADORA', 'MONITOR', 'TECLADO', 'IMPRESORA', 'SCANNER', 'LAPTOP', 'SWITCH', 'ROUTER', 'SERVIDOR', 'ESTABILIZADOR', 'UPS', 'DISCO', 'TABLET', 'PARLANTES'];
            filtered = filtered.filter(a => keys.some(k => a.nombreActivo.toUpperCase().includes(k)));
        } else if (categoria === 'MOBILIARIO') {
            const keys = ['ESCRITORIO', 'SILLA', 'MESA', 'ESTANTE', 'ARMARIO', 'GABINETE', 'SILLON', 'PIZARRA', 'ARCHIVADOR', 'CARPETA', 'BANCA', 'TABURETE'];
            filtered = filtered.filter(a => keys.some(k => a.nombreActivo.toUpperCase().includes(k)));
        } else if (categoria === 'MAQUINARIA') {
            const keys = ['MOTOGUADAÑA', 'MAQUINA', 'BOMBA', 'COMPACTADORA', 'GRUPO', 'BALANZA', 'CORTADORA', 'FUMIGADORA', 'GENERADOR', 'TALADRO', 'SOLDADORA'];
            filtered = filtered.filter(a => keys.some(k => a.nombreActivo.toUpperCase().includes(k)));
        } else if (categoria === 'VEHICULOS') {
            const keys = ['CAMIONETA', 'AUTOMOVIL', 'MOTO', 'AMBULANCIA', 'CAMION', 'BICICLETA', 'CISTERNA', 'VOLQUETE', 'VEHICULO'];
            filtered = filtered.filter(a => keys.some(k => a.nombreActivo.toUpperCase().includes(k)));
        }

        // Búsqueda de texto libre
        if (search) {
            filtered = filtered.filter(a => {
                const cod = (a.codigoMargesi || '').toLowerCase();
                const nom = (a.nombreActivo || '').toLowerCase();
                const cust = (a.custodio || '').toLowerCase();
                const cc = (a.centroCosto || '').toLowerCase();
                const ar = (a.area || '').toLowerCase();
                const mc = (a.marca || '').toLowerCase();
                const mod = (a.modelo || '').toLowerCase();
                const ser = (a.serie || '').toLowerCase();
                const dni = (a.dniCustodio || '').toLowerCase();
                return cod.includes(search) || nom.includes(search) || cust.includes(search) || cc.includes(search) || ar.includes(search) || mc.includes(search) || mod.includes(search) || ser.includes(search) || dni.includes(search);
            });
        }

        // Filtro por centro de costo
        if (centroCosto && centroCosto !== 'todos') {
            filtered = filtered.filter(a => a.centroCosto.toLowerCase().includes(centroCosto) || a.area.toLowerCase().includes(centroCosto));
        }

        // Ordenamiento
        const orden = (query.orden || 'alfa_asc').toLowerCase().trim();
        if (orden === 'alfa_asc') {
            filtered.sort((a, b) => (a.nombreActivo || '').localeCompare(b.nombreActivo || '', 'es', { sensitivity: 'base' }));
        } else if (orden === 'alfa_desc') {
            filtered.sort((a, b) => (b.nombreActivo || '').localeCompare(a.nombreActivo || '', 'es', { sensitivity: 'base' }));
        } else if (orden === 'custodio_asc') {
            filtered.sort((a, b) => (a.custodio || '').localeCompare(b.custodio || '', 'es', { sensitivity: 'base' }));
        } else if (orden === 'codigo_asc') {
            filtered.sort((a, b) => (a.codigoMargesi || '').localeCompare(b.codigoMargesi || ''));
        } else if (orden === 'valor_desc') {
            filtered.sort((a, b) => (b.valorInicial || 0) - (a.valorInicial || 0));
        }

        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        // Lista enriquecida de centros de costo con código y nombre de área
        const ccMap = new Map();
        list.forEach(a => {
            if (a.centroCosto && !ccMap.has(a.centroCosto)) {
                ccMap.set(a.centroCosto, a.area ? `${a.centroCosto} - ${a.area}` : a.centroCosto);
            }
        });
        const centrosCostoDisponibles = Array.from(ccMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([code, label]) => ({ code, label }));

        // Totales KPI calculados sobre el universo filtrado
        const totalBueno = filtered.filter(a => a.estadoConservacion === 'Bueno' || a.estadoConservacion === 'Muy Bueno').length;
        const totalRegular = filtered.filter(a => a.estadoConservacion === 'Regular').length;
        const totalMalo = filtered.filter(a => a.estadoConservacion === 'Malo').length;
        const totalValorInventario = Math.round(filtered.reduce((sum, a) => sum + (a.valorInicial || 0), 0) * 100) / 100;

        // Distribución para diagramas sobre el universo filtrado
        let computo = 0, mobiliario = 0, maquinaria = 0, vehiculos = 0;
        const areasFiltradasMap = {};

        filtered.forEach(a => {
            const nom = (a.nombreActivo || '').toUpperCase();
            if (/COMPUTADORA|MONITOR|TECLADO|IMPRESORA|LAPTOP|SERVIDOR|SWITCH|ESTABILIZADOR|UPS|DISCO|ROUTER/.test(nom)) {
                computo++;
            } else if (/CAMIONETA|AUTOMOVIL|MOTO|AMBULANCIA|CAMION|BICICLETA|CISTERNA|VOLQUETE|VEHICULO/.test(nom)) {
                vehiculos++;
            } else if (/MOTOGUADAÑA|MAQUINA|BOMBA|COMPACTADORA|TALADRO|GENERADOR|SOLDADORA/.test(nom)) {
                maquinaria++;
            } else {
                mobiliario++;
            }

            const ccLabel = (a.area || a.centroCosto || 'Sede Central').replace(/^\d+(\.\d+)*\s*-\s*/, '').trim();
            if (ccLabel && ccLabel !== '-') {
                areasFiltradasMap[ccLabel] = (areasFiltradasMap[ccLabel] || 0) + 1;
            }
        });

        const topAreas = Object.entries(areasFiltradasMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([area, total]) => ({ area, total }));

        const chartData = {
            computo,
            mobiliario,
            maquinaria,
            vehiculos,
            topAreasLabels: topAreas.map(t => t.area),
            topAreasValues: topAreas.map(t => t.total),
            totalFiltrados: totalRecords
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            kpis: {
                totalActivos: totalRecords,
                totalGlobal: list.length,
                totalBueno,
                totalRegular,
                totalMalo,
                totalValorInventario
            },
            chartData,
            centrosCostoDisponibles,
            data: paginated
        };
    }

    /**
     * Busca los bienes asignados a un colaborador específico mediante nombre o palabras clave
     */
    getAssetsByPersonal(nombre) {
        if (!nombre || typeof nombre !== 'string') return [];
        const list = this._loadData();
        const cleanName = nombre.toLowerCase().trim();
        const words = cleanName.split(/\s+/).filter(w => w.length > 2);

        return list.filter(a => {
            const cust = (a.custodio || '').toLowerCase();
            const dni = (a.dniCustodio || '').toLowerCase();
            if (dni && dni === cleanName) return true;
            return words.every(w => cust.includes(w));
        });
    }
}

module.exports = new SigaPatrimonioService();
