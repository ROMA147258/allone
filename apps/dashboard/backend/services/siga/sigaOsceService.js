/**
 * ==============================================================================
 * SERVICIO DE CONTRATACIONES DEL ESTADO (SEACE / OSCE) & SANCIONES DEL TRIBUNAL
 * ==============================================================================
 * Provee:
 * 1. Buscador de convocatorias y licitaciones públicas de Obras y Servicios del SEACE
 * 2. Consulta de inhabilitaciones y antecedentes de sanción del Tribunal de Contrataciones (OSCE)
 */

const hoja = require('../hojaCompleta');

class SigaOsceService {
    /** Vuelve a leer la pestaña ahora mismo */
    async syncFromGoogleSheets() {
        await hoja.cargar('osce');
        return hoja.leer('osce');
    }

    _loadLicitaciones() {
        return hoja.leer('osce');
    }

    _loadProveedores() {
        return hoja.leer('proveedores');
    }

    getLicitaciones(query = {}) {
        const list = this._loadLicitaciones();
        const search = (query.search || '').toLowerCase().trim();
        const anio = (query.anio || '').trim();
        const objeto = (query.objeto || 'TODOS').toUpperCase().trim();
        const tipoProceso = (query.tipoProceso || 'TODOS').trim();
        const estado = (query.estado || 'TODOS').toUpperCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 20, 10);

        let filtered = list;

        if (anio && anio !== 'TODOS' && anio !== 'ALL') {
            const anioNum = parseInt(anio, 10);
            filtered = filtered.filter(l => l.anio === anioNum);
        }

        if (objeto && objeto !== 'TODOS' && objeto !== 'ALL') {
            filtered = filtered.filter(l => (l.objeto || '').toUpperCase().includes(objeto));
        }

        if (tipoProceso && tipoProceso !== 'TODOS' && tipoProceso !== 'ALL') {
            filtered = filtered.filter(l => (l.tipoProceso || '').includes(tipoProceso));
        }

        if (estado && estado !== 'TODOS' && estado !== 'ALL') {
            filtered = filtered.filter(l => (l.estado || '').toUpperCase().includes(estado));
        }

        if (search) {
            filtered = filtered.filter(l =>
                (l.nroConvocatoria && l.nroConvocatoria.toLowerCase().includes(search)) ||
                (l.descripcion && l.descripcion.toLowerCase().includes(search)) ||
                (l.ganadorRazonSocial && l.ganadorRazonSocial.toLowerCase().includes(search)) ||
                (l.ganadorRuc && l.ganadorRuc.includes(search))
            );
        }

        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        // Agregaciones para métricas y gráficos
        const totalMontoEstimado = filtered.reduce((sum, l) => sum + (l.valorEstimado || 0), 0);
        const obrasCount = filtered.filter(l => l.objeto === 'Obra').length;
        const serviciosCount = filtered.filter(l => l.objeto === 'Servicio').length;
        const bienesCount = filtered.filter(l => l.objeto === 'Bien').length;
        const consultoriaCount = filtered.filter(l => (l.objeto || '').includes('Consultoría')).length;

        // Montos por Objeto
        const montoObras = filtered.filter(l => l.objeto === 'Obra').reduce((sum, l) => sum + (l.valorEstimado || 0), 0);
        const montoServicios = filtered.filter(l => l.objeto === 'Servicio').reduce((sum, l) => sum + (l.valorEstimado || 0), 0);
        const montoBienes = filtered.filter(l => l.objeto === 'Bien').reduce((sum, l) => sum + (l.valorEstimado || 0), 0);
        const montoConsultoria = filtered.filter(l => (l.objeto || '').includes('Consultoría')).reduce((sum, l) => sum + (l.valorEstimado || 0), 0);

        // Conteo por Estado
        const estadosMap = {};
        filtered.forEach(l => {
            const st = l.estado.split('/')[0].trim();
            estadosMap[st] = (estadosMap[st] || 0) + 1;
        });

        // Monto por Año
        const aniosMap = { '2023': 0, '2024': 0, '2025': 0, '2026': 0 };
        filtered.forEach(l => {
            const y = String(l.anio || '2026');
            if (aniosMap[y] !== undefined) {
                aniosMap[y] += (l.valorEstimado || 0);
            } else {
                aniosMap[y] = (l.valorEstimado || 0);
            }
        });

        const chartData = {
            objetosLabels: ['Obras Públicas', 'Servicios', 'Bienes', 'Consultorías'],
            objetosMontos: [
                Math.round(montoObras),
                Math.round(montoServicios),
                Math.round(montoBienes),
                Math.round(montoConsultoria)
            ],
            estadosLabels: Object.keys(estadosMap),
            estadosCounts: Object.values(estadosMap),
            aniosLabels: Object.keys(aniosMap),
            aniosMontos: Object.values(aniosMap).map(v => Math.round(v))
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            kpis: {
                totalProcesos: totalRecords,
                totalMontoEstimado: Number(totalMontoEstimado.toFixed(2)),
                obrasCount,
                serviciosCount,
                bienesCount,
                consultoriaCount
            },
            chartData,
            data: paginated
        };
    }

    verificarSancion(identificador) {
        if (!identificador) return { encontrado: false, message: 'Identificador RUC o Razón Social requerido' };
        const idClean = String(identificador).toLowerCase().trim();
        const proveedores = this._loadProveedores();

        const match = proveedores.find(p => 
            p.ruc === idClean || 
            (p.razonSocial && p.razonSocial.toLowerCase().includes(idClean))
        );

        if (!match) {
            return {
                encontrado: false,
                ruc: identificador,
                razonSocial: 'Proveedor no registrado en el padrón',
                sancion: {
                    tieneSancion: false,
                    estado: 'Sin Registro de Sanciones Conocido',
                    badgeColor: 'badge-neutral',
                    nroResolucion: null,
                    tipoInhabilitacion: 'No registra sanciones en el histórico',
                    infraccion: 'Sin antecedentes en el padrón',
                    periodo: 'N/A'
                }
            };
        }

        return {
            encontrado: true,
            id: match.id,
            ruc: match.ruc,
            razonSocial: match.razonSocial,
            tipoPersona: match.tipoPersona,
            giro: match.giro,
            direccion: match.direccion,
            estadoRnp: match.estado,
            sancion: match.sancionOsce || {
                tieneSancion: false,
                estado: 'Sin Sanciones RNP',
                badgeColor: 'badge-success',
                nroResolucion: null,
                tipoInhabilitacion: 'Habilitado para Contratar con el Estado',
                infraccion: 'Ninguna infracción administrativa registrada',
                periodo: 'Vigente'
            }
        };
    }

    getProveedoresSancionados(query = {}) {
        const proveedores = this._loadProveedores();
        const search = (query.search || '').toLowerCase().trim();
        const soloVigentes = query.soloVigentes === 'true' || query.soloVigentes === true;
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 20, 10);

        let sancionados = proveedores.filter(p => p.sancionOsce && p.sancionOsce.tieneSancion);

        if (soloVigentes) {
            sancionados = sancionados.filter(p => p.sancionOsce.estado.includes('Vigente'));
        }

        if (search) {
            sancionados = sancionados.filter(p =>
                p.ruc.includes(search) ||
                p.razonSocial.toLowerCase().includes(search) ||
                (p.sancionOsce.nroResolucion && p.sancionOsce.nroResolucion.toLowerCase().includes(search)) ||
                (p.sancionOsce.infraccion && p.sancionOsce.infraccion.toLowerCase().includes(search))
            );
        }

        const totalRecords = sancionados.length;
        const startIndex = (page - 1) * limit;
        const paginated = sancionados.slice(startIndex, startIndex + limit);

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            data: paginated
        };
    }
}

module.exports = new SigaOsceService();
