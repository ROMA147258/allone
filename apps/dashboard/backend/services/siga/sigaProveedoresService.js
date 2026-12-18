/**
 * ==============================================================================
 * SERVICIO DEL PADRÓN MAESTRO DE PROVEEDORES SIGA
 * ==============================================================================
 */

const hoja = require('../hojaCompleta');

class SigaProveedoresService {
    async getProveedores(query = {}) {
        const list = hoja.leer('proveedores');
        const search = (query.search || '').toLowerCase().trim();
        const giro = (query.giro || '').toLowerCase().trim();
        const tipoPersona = (query.tipoPersona || '').toLowerCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);

        let filtered = list;

        if (tipoPersona && tipoPersona !== 'todos' && tipoPersona !== 'all') {
            filtered = filtered.filter(p => p.tipoPersona.toLowerCase() === tipoPersona);
        }

        if (search) {
            filtered = filtered.filter(p =>
                p.ruc.toLowerCase().includes(search) ||
                p.razonSocial.toLowerCase().includes(search) ||
                p.direccion.toLowerCase().includes(search)
            );
        }

        if (giro) {
            filtered = filtered.filter(p => p.giro.toLowerCase().includes(giro));
        }

        const orden = (query.orden || 'alfa_asc').toLowerCase().trim();
        if (orden === 'alfa_asc') {
            filtered.sort((a, b) => a.razonSocial.localeCompare(b.razonSocial, 'es', { sensitivity: 'base' }));
        } else if (orden === 'alfa_desc') {
            filtered.sort((a, b) => b.razonSocial.localeCompare(a.razonSocial, 'es', { sensitivity: 'base' }));
        } else if (orden === 'ruc_asc') {
            filtered.sort((a, b) => a.ruc.localeCompare(b.ruc));
        }

        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        // Agregaciones dinámicas calculadas sobre el universo filtrado (para sincronización con diagramas)
        let totalJuridica = 0;
        let totalNatural = 0;
        const girosFiltradosMap = {};

        filtered.forEach(p => {
            const tp = (p.tipoPersona || '').toLowerCase();
            if (tp.includes('jur') || (p.ruc && p.ruc.startsWith('20'))) {
                totalJuridica++;
            } else {
                totalNatural++;
            }

            const g = (p.giro || 'Servicios Generales').trim();
            if (g && g !== '-') {
                girosFiltradosMap[g] = (girosFiltradosMap[g] || 0) + 1;
            }
        });

        const sortedGiros = Object.keys(girosFiltradosMap).sort((a, b) => girosFiltradosMap[b] - girosFiltradosMap[a]).slice(0, 6);
        const chartData = {
            totalJuridica,
            totalNatural,
            totalFiltrados: totalRecords,
            topGirosLabels: sortedGiros,
            topGirosValues: sortedGiros.map(k => girosFiltradosMap[k]),
            girosMap: girosFiltradosMap
        };

        // Extraer giros únicos para los filtros UI (del catálogo general)
        const girosDisponibles = [...new Set(list.map(p => p.giro).filter(Boolean))].slice(0, 25);

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            girosDisponibles,
            chartData,
            data: paginated
        };
    }
}

module.exports = new SigaProveedoresService();
