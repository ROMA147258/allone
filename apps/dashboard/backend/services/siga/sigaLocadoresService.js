/**
 * ==============================================================================
 * SERVICIO DE GESTIÓN Y PAGO A LOCADORES DE SERVICIOS (TERCEROS) SIGA
 * ==============================================================================
 * Procesa la nómina nominal de pagos por persona y la distribución presupuestal
 * asignada a cada área / gerencia municipal.
 */

const hoja = require('../hojaCompleta');
const ValidationDomainService = require('../../domain/validationDomainService');

class SigaLocadoresService {
    /**
     * Carga el padrón nominal con área asignada (pestaña de personal + detalle de pagos, ambas de Google Sheets)
     */
    _loadNominaConArea() {
        const pagos = hoja.leer('pagos');
        return hoja.leer('personal').map((persona, idx) => {
            const detalle = pagos.get(String(persona.ruc)) || {};
            const l = { ...persona, ...detalle, pagosMes: detalle.historialPorAnio?.[detalle.anoReciente]?.pagos || [] };
            const montoTotal = parseFloat(l.totalPagado || l['MONTO TOTAL CONTRATADO (S/.)'] || l.montoTotal || l.montoSoles || l.totalHistorico) || 0;
            const cantOrdenes = parseInt(l['TOTAL ÓRDENES'] || l.cantOrdenes || l['TOTAL ÓRDENES SIGA'] || l.numOrdenes) || (l.pagosMes ? l.pagosMes.length : 1);
            const anoRec = parseInt(l['AÑO RECIENTE'] || l.anoReciente || l.anio) || 2026;
            const rawPagos = l.pagosMes || l['PAGOS_MES'] || [];
            const aniosDisponibles = Array.isArray(l.aniosDisponibles) && l.aniosDisponibles.length > 0 
                ? l.aniosDisponibles 
                : [anoRec];
            const historialPorAnio = l.historialPorAnio || {};

            // Intervalo y Frecuencia canónica certificada
            const intervaloFrecuencia = l.intervaloFrecuencia || (rawPagos.length > 1 ? 'Cada mes (30 días)' : 'Pago único puntual');
            const intervaloPeriodoTexto = l.intervaloPeriodoTexto || `${rawPagos.length || 1} periodos contratados`;
            const intervaloMeses = l.intervaloMeses || (rawPagos.length || 1);
            const desgloseStr = l.desgloseMensual || l['DESGLOSE_MENSUAL'] || '';
            const promMensual = parseFloat(l.pagoMensualPromedio || l['PAGO_MENSUAL_PROMEDIO']) || (rawPagos.length > 0 ? Number((montoTotal / rawPagos.length).toFixed(2)) : montoTotal);

            return {
                id: l['N°'] || l.id || idx + 1,
                nroOrden: cantOrdenes,
                fechaOrden: `Año ${anoRec}`,
                ruc: l['RUC'] || l.ruc || '',
                dni: l['DNI'] || l.dni || '',
                nombre: (l['NOMBRES Y APELLIDOS'] || l.nombre || l.nombres || 'Locador No Identificado').trim(),
                area: (l['AREA'] || l.area || l['ÁREA / CENTRO DE COSTO'] || 'Gerencia Municipal').trim(),
                sede: l['SEDE'] || l.sede || 'PALACIO MUNICIPAL',
                cargo: l['CARGO'] || l.cargo || 'Locación de Servicios',
                tipoPersonal: l['REGIMEN'] || l['TIPO_PERSONAL'] || 'LOCADOR DE SERVICIOS',
                centroCosto: l.centroCosto || '01.01',
                montoSoles: montoTotal,
                totalPagado: montoTotal,
                totalHistorico: parseFloat(l.totalHistorico || montoTotal) || montoTotal,
                pagoMensualPromedio: promMensual,
                desgloseMensual: desgloseStr,
                pagosMes: rawPagos,
                intervaloMeses: intervaloMeses,
                intervaloPeriodoTexto,
                intervaloFrecuencia,
                variacionTexto: l.variacionTexto || l['VARIACION_TEXTO'] || 'Sin variación',
                variacionPorcentaje: l.variacionPorcentaje || l['VARIACION_PORCENTAJE'] || 0,
                estadoVariacion: l.estadoVariacion || l['ESTADO_VARIACION'] || 'Constante',
                anoReciente: anoRec,
                fechaContratacion: `Año ${anoRec}`,
                estado: l['ESTADO'] || l.estado || 'ACTIVO',
                tipoPedido: l['REGIMEN'] || l['TIPO_PERSONAL'] || 'Servicio por Locación',
                aniosDisponibles,
                historialPorAnio
            };
        });
    }

    _loadData() {
        return this._loadNominaConArea().map(l => ({
            id: l.id,
            nroOrden: l.nroOrden,
            fechaOrden: l.fechaOrden,
            nombre: l.nombre,
            ruc: l.ruc,
            area: l.area,
            concepto: `Servicio para ${l.area}`,
            montoSoles: l.montoSoles,
            expSiaf: 'S/E',
            estadoSiaf: 'Aprobado',
            flagRecepcion: 'Conforme',
            mes: '2022'
        }));
    }

    getLocadores(query = {}) {
        const list = this._loadData();
        const search = (query.search || '').toLowerCase().trim();
        const area = (query.area || '').toLowerCase().trim();
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);

        let filtered = list;

        if (search) {
            filtered = filtered.filter(l =>
                l.nombre.toLowerCase().includes(search) ||
                (l.area && l.area.toLowerCase().includes(search)) ||
                (l.ruc && l.ruc.toLowerCase().includes(search)) ||
                (l.concepto && l.concepto.toLowerCase().includes(search)) ||
                String(l.nroOrden).includes(search)
            );
        }

        if (area) {
            filtered = filtered.filter(l => l.area && l.area.toLowerCase().includes(area));
        }

        const totalMonto = filtered.reduce((sum, l) => sum + (l.montoSoles || 0), 0);
        const totalRecords = filtered.length;
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit).map(l => ({
            ...l,
            dni: ValidationDomainService.maskDni(l.dni),
            ruc: ValidationDomainService.maskRuc(l.ruc),
            concepto: ValidationDomainService.maskSensitiveText(l.concepto)
        }));

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit),
            totalMontoSoles: Number(totalMonto.toFixed(2)),
            data: paginated
        };
    }

    _getOrganigramaCategoria(areaName) {
        const a = (areaName || '').toUpperCase();
        if (a.includes('CONCEJO') || a.includes('REGIDOR')) return { grupo: 'Órganos de Gobierno', orden: 1 };
        if (a.includes('ALCALDÍA') || a.includes('ALCALDIA')) return { grupo: 'Alta Dirección', orden: 2 };
        if (a.includes('CONTROL INSTITUCIONAL') || a.includes('OCI')) return { grupo: 'Órgano de Control', orden: 3 };
        if (a.includes('PROCURADUR')) return { grupo: 'Órgano de Defensa Jurídica', orden: 4 };
        if (a.includes('SECRETARÍA GENERAL') || a.includes('SECRETARIA GENERAL') || a.includes('DOCUMENTARIA') || a.includes('REGISTROS CIVILES')) return { grupo: 'Secretaría General', orden: 5 };
        if (a.includes('IMAGEN INSTITUCIONAL')) return { grupo: 'Órgano de Asesoramiento', orden: 6 };
        if (a.includes('GERENCIA MUNICIPAL')) return { grupo: 'Órgano de Dirección', orden: 7 };
        if (a.includes('ASESORÍA JURÍDICA') || a.includes('ASESORIA JURIDICA')) return { grupo: 'Órganos de Asesoramiento', orden: 8 };
        if (a.includes('PLANEAMIENTO') || a.includes('PRESUPUESTO')) return { grupo: 'Órganos de Asesoramiento', orden: 9 };
        if (a.includes('ADMINISTRACIÓN Y FINANZAS') || a.includes('RECURSOS HUMANOS') || a.includes('CONTABILIDAD') || a.includes('TECNOLOGÍA') || a.includes('LOGÍSTICA') || a.includes('TESORERÍA')) return { grupo: 'Gerencia de Administración y Finanzas (Apoyo)', orden: 10 };
        if (a.includes('RENTAS') || a.includes('RECAUDACIÓN') || a.includes('TRIBUTARIA') || a.includes('DESARROLLO ECONÓMICO')) return { grupo: 'Gerencia de Rentas (Línea)', orden: 11 };
        if (a.includes('URBANO') || a.includes('OBRAS') || a.includes('CATASTRO') || a.includes('RIESGO DE DESASTRES')) return { grupo: 'Gerencia de Desarrollo Urbano (Línea)', orden: 12 };
        if (a.includes('AMBIENTAL') || a.includes('LIMPIEZA') || a.includes('ÁREAS VERDES') || a.includes('SANIDAD')) return { grupo: 'Gerencia de Desarrollo Ambiental (Línea)', orden: 13 };
        if (a.includes('SEGURIDAD') || a.includes('SERENAZGO') || a.includes('SANCIONES')) return { grupo: 'Gerencia de Seguridad Ciudadana (Línea)', orden: 14 };
        if (a.includes('DESARROLLO HUMANO') || a.includes('PARTICIPACIÓN') || a.includes('SALUD') || a.includes('EDUCACIÓN') || a.includes('CULTURA') || a.includes('DEPORTE')) return { grupo: 'Gerencia de Desarrollo Humano (Línea)', orden: 15 };
        return { grupo: 'Otras Unidades Municipales', orden: 16 };
    }

    /**
     * Agrupa y calcula cuánto se le asigna/paga a cada Área / Gerencia municipal con jerarquía de Organigrama
     */
    getDistribucionPorArea() {
        const list = this._loadNominaConArea();
        const areasMap = {};
        let totalGlobal = 0;

        for (const item of list) {
            const area = item.area || 'Gerencia Municipal';
            const monto = item.montoSoles || 0;
            totalGlobal += monto;

            if (!areasMap[area]) {
                const orgInfo = this._getOrganigramaCategoria(area);
                areasMap[area] = {
                    area,
                    grupoOrganigrama: orgInfo.grupo,
                    ordenOrganigrama: orgInfo.orden,
                    centroCosto: item.centroCosto,
                    totalSoles: 0,
                    numOrdenes: 0,
                    personasSet: new Set()
                };
            }

            areasMap[area].totalSoles += monto;
            areasMap[area].numOrdenes++;
            areasMap[area].personasSet.add(item.nombre);
        }

        const rankingAreas = Object.values(areasMap).map(a => {
            const numPersonas = a.personasSet.size;
            const porcentaje = totalGlobal > 0 ? (a.totalSoles / totalGlobal) * 100 : 0;
            return {
                area: a.area,
                grupoOrganigrama: a.grupoOrganigrama,
                ordenOrganigrama: a.ordenOrganigrama,
                centroCosto: a.centroCosto,
                totalSoles: Number(a.totalSoles.toFixed(2)),
                numPersonas,
                numOrdenes: a.numOrdenes,
                promedioPorPersona: numPersonas > 0 ? Number((a.totalSoles / numPersonas).toFixed(2)) : 0,
                porcentajeTotal: Number(porcentaje.toFixed(2))
            };
        }).sort((a, b) => (a.ordenOrganigrama - b.ordenOrganigrama) || (b.totalSoles - a.totalSoles));

        return {
            totalGlobalSoles: Number(totalGlobal.toFixed(2)),
            totalAreas: rankingAreas.length,
            areas: rankingAreas
        };
    }

    /**
     * Agrupa y calcula cuánto se le paga a cada persona en total con desglose mensual, intervalos y filtros completos
     */
    getPagosPorPersona(query = {}) {
        const list = this._loadNominaConArea();
        let totalGlobal = 0;

        let ranking = list.map(item => {
            const monto = item.montoSoles || 0;
            totalGlobal += monto;
            return {
                id: item.id,
                nombre: item.nombre,
                ruc: item.ruc,
                dni: item.dni,
                area: item.area,
                sede: item.sede,
                cargo: item.cargo,
                tipoPersonal: item.tipoPersonal,
                totalPagado: Number(monto.toFixed(2)),
                totalHistorico: Number((item.totalHistorico || monto).toFixed(2)),
                montoAnioReciente: (item.historialPorAnio && item.historialPorAnio[item.anoReciente || 2026])
                    ? Number((item.historialPorAnio[item.anoReciente || 2026].totalSoles || 0).toFixed(2))
                    : ((item.pagosMes && item.pagosMes.length > 0)
                        ? Number((item.pagosMes.reduce((s, x) => s + (x.monto || 0), 0)).toFixed(2))
                        : Number(monto.toFixed(2))),
                numOrdenes: item.nroOrden || 1,
                pagoMensualPromedio: item.pagoMensualPromedio || 0,
                desgloseMensual: item.desgloseMensual || '',
                pagosMes: item.pagosMes || [],
                intervaloMeses: item.intervaloMeses || (item.pagosMes ? item.pagosMes.length : 1),
                intervaloPeriodoTexto: item.intervaloPeriodoTexto || 'Pago único',
                intervaloFrecuencia: item.intervaloFrecuencia || 'Pago puntual',
                variacionTexto: item.variacionTexto || 'Sin variación',
                variacionPorcentaje: item.variacionPorcentaje || 0,
                estadoVariacion: item.estadoVariacion || 'Constante',
                anoReciente: item.anoReciente || 2026,
                fechaContratacion: item.fechaContratacion || `Año ${item.anoReciente || 2026}`,
                estado: item.estado || 'Pagado / Conforme',
                aniosDisponibles: item.aniosDisponibles || [item.anoReciente || 2026],
                historialPorAnio: item.historialPorAnio || {}
            };
        });

        const search = (query.search || '').toLowerCase().trim();
        const area = (query.area || '').toLowerCase().trim();
        const sede = (query.sede || '').toLowerCase().trim();
        const tipoPersonal = (query.tipoPersonal || '').toUpperCase().trim();
        const ano = (query.ano || '').trim();
        const variacion = (query.variacion || '').toUpperCase().trim();
        const rangoMonto = (query.rangoMonto || '').trim();
        const rangoPagoMes = (query.rangoPagoMes || 'TODOS').toUpperCase().trim();
        const intervalo = (query.intervalo || 'TODOS').toUpperCase().trim();
        const orden = (query.orden || 'monto_desc').toLowerCase().trim();

        if (area && area !== 'todas' && area !== 'todos') {
            ranking = ranking.filter(p => p.area.toLowerCase().includes(area));
        }

        if (sede && sede !== 'todas' && sede !== 'todos') {
            ranking = ranking.filter(p => p.sede.toLowerCase().includes(sede));
        }

        if (tipoPersonal && tipoPersonal !== 'TODOS') {
            if (tipoPersonal === 'FUNCIONARIO') {
                ranking = ranking.filter(p => p.tipoPersonal.includes('FUNCIONARIO') || p.tipoPersonal.includes('DIRECTIVO') || p.tipoPersonal.includes('ALTA DIRECCIÓN'));
            } else if (tipoPersonal === 'LOCADOR') {
                ranking = ranking.filter(p => p.tipoPersonal.includes('LOCADOR'));
            } else if (tipoPersonal === 'PRACTICANTE') {
                ranking = ranking.filter(p => p.tipoPersonal.includes('PRACTICANTE'));
            } else if (tipoPersonal === 'CAS') {
                ranking = ranking.filter(p => p.tipoPersonal.includes('CAS'));
            } else if (tipoPersonal === 'NOMBRADO') {
                ranking = ranking.filter(p => p.tipoPersonal.includes('NOMBRADO'));
            }
        }

        // Filtro por año de contratación - evalúa si laboró en ese año y adapta datos exactos de ese año
        if (ano && ano !== 'TODOS') {
            const anoNum = parseInt(ano, 10);
            ranking = ranking.filter(p => p.anoReciente === anoNum || (p.aniosDisponibles && p.aniosDisponibles.includes(anoNum)));
            ranking = ranking.map(p => {
                const yrData = p.historialPorAnio && p.historialPorAnio[anoNum];
                if (yrData && yrData.pagos && yrData.pagos.length > 0) {
                    const totalYr = yrData.totalSoles || yrData.pagos.reduce((s, x) => s + (x.monto || 0), 0);
                    const avgYr = yrData.pagos.length > 0 ? (totalYr / yrData.pagos.length) : totalYr;
                    return {
                        ...p,
                        anoReciente: anoNum,
                        totalPagado: Number(totalYr.toFixed(2)),
                        montoSoles: Number(totalYr.toFixed(2)),
                        montoAnioReciente: Number(totalYr.toFixed(2)),
                        numOrdenes: yrData.cantOrdenes || yrData.pagos.length,
                        pagoMensualPromedio: Number(avgYr.toFixed(2)),
                        pagosMes: yrData.pagos,
                        intervaloFrecuencia: yrData.intervaloFrecuencia || p.intervaloFrecuencia,
                        intervaloPeriodoTexto: yrData.intervaloPeriodoTexto || `${yrData.pagos.length} pagos devengados en ${anoNum}`
                    };
                }
                return p;
            });
        }

        if (variacion && variacion !== 'TODOS') {
            if (variacion === 'INCREMENTO') {
                ranking = ranking.filter(p => p.estadoVariacion === 'Incremento');
            } else if (variacion === 'DISMINUCION') {
                ranking = ranking.filter(p => p.estadoVariacion === 'Disminución');
            } else if (variacion === 'CONSTANTE') {
                ranking = ranking.filter(p => p.estadoVariacion === 'Constante');
            }
        }

        // Filtro por rango de monto total
        if (rangoMonto === 'MENOR_2K') {
            ranking = ranking.filter(p => p.totalPagado < 2000);
        } else if (rangoMonto === '2K_5K') {
            ranking = ranking.filter(p => p.totalPagado >= 2000 && p.totalPagado <= 5000);
        } else if (rangoMonto === 'MAYOR_5K') {
            ranking = ranking.filter(p => p.totalPagado > 5000);
        }

        // Filtro por rango de pago mensual
        if (rangoPagoMes === 'MENOR_1500') {
            ranking = ranking.filter(p => (p.pagoMensualPromedio || 0) < 1500);
        } else if (rangoPagoMes === '1500_3000') {
            ranking = ranking.filter(p => (p.pagoMensualPromedio || 0) >= 1500 && (p.pagoMensualPromedio || 0) <= 3000);
        } else if (rangoPagoMes === '3000_5000') {
            ranking = ranking.filter(p => (p.pagoMensualPromedio || 0) > 3000 && (p.pagoMensualPromedio || 0) <= 5000);
        } else if (rangoPagoMes === 'MAYOR_5000') {
            ranking = ranking.filter(p => (p.pagoMensualPromedio || 0) > 5000);
        }

        // Filtro por frecuencia e intervalo de contratación real
        if (intervalo === 'CADA_3_MESES' || intervalo === '3') {
            ranking = ranking.filter(p => (p.intervaloFrecuencia || '').includes('Cada 3 meses'));
        } else if (intervalo === 'CADA_2_MESES' || intervalo === '2') {
            ranking = ranking.filter(p => (p.intervaloFrecuencia || '').includes('Cada 2 meses'));
        } else if (intervalo === 'CADA_MES' || intervalo === 'MENSUAL') {
            ranking = ranking.filter(p => (p.intervaloFrecuencia || '').includes('Cada mes') || (p.intervaloFrecuencia || '').includes('30 días'));
        } else if (intervalo === '1' || intervalo === 'UNICO' || intervalo === 'PAGO_UNICO') {
            ranking = ranking.filter(p => (p.intervaloFrecuencia || '').includes('Pago único') || p.intervaloMeses === 1);
        } else if (intervalo === '2_3' || intervalo === 'CORTO') {
            ranking = ranking.filter(p => p.intervaloMeses >= 2 && p.intervaloMeses <= 3);
        } else if (intervalo === '4_6' || intervalo === 'MEDIO') {
            ranking = ranking.filter(p => p.intervaloMeses >= 4 && p.intervaloMeses <= 6);
        } else if (intervalo === '7_12' || intervalo === 'LARGO') {
            ranking = ranking.filter(p => p.intervaloMeses >= 7);
        }

        if (search) {
            ranking = ranking.filter(p =>
                p.nombre.toLowerCase().includes(search) ||
                (p.ruc && p.ruc.toLowerCase().includes(search)) ||
                (p.dni && p.dni.toLowerCase().includes(search)) ||
                (p.cargo && p.cargo.toLowerCase().includes(search)) ||
                (p.area && p.area.toLowerCase().includes(search)) ||
                (p.sede && p.sede.toLowerCase().includes(search))
            );
        }

        // Ordenamiento avanzado
        if (orden === 'alfa_asc') {
            ranking.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
        } else if (orden === 'alfa_desc') {
            ranking.sort((a, b) => b.nombre.localeCompare(a.nombre, 'es', { sensitivity: 'base' }));
        } else if (orden === 'monto_asc') {
            ranking.sort((a, b) => a.totalPagado - b.totalPagado);
        } else if (orden === 'monto_desc') {
            ranking.sort((a, b) => b.totalPagado - a.totalPagado);
        } else if (orden === 'pago_mes_desc') {
            ranking.sort((a, b) => (b.pagoMensualPromedio || 0) - (a.pagoMensualPromedio || 0));
        } else if (orden === 'pago_mes_asc') {
            ranking.sort((a, b) => (a.pagoMensualPromedio || 0) - (b.pagoMensualPromedio || 0));
        } else if (orden === 'ano_desc') {
            ranking.sort((a, b) => (b.anoReciente || 0) - (a.anoReciente || 0) || a.nombre.localeCompare(b.nombre, 'es'));
        } else if (orden === 'ano_asc') {
            ranking.sort((a, b) => (a.anoReciente || 0) - (b.anoReciente || 0) || a.nombre.localeCompare(b.nombre, 'es'));
        } else if (orden === 'intervalo_desc') {
            ranking.sort((a, b) => (b.intervaloMeses || 0) - (a.intervaloMeses || 0));
        } else if (orden === 'intervalo_asc') {
            ranking.sort((a, b) => (a.intervaloMeses || 0) - (b.intervaloMeses || 0));
        } else {
            ranking.sort((a, b) => (b.totalPagado - a.totalPagado) || a.nombre.localeCompare(b.nombre, 'es'));
        }

        const filteredTotalMonto = ranking.reduce((s, p) => s + p.totalPagado, 0);
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 50, 10);
        const totalRecords = ranking.length;
        const startIndex = (page - 1) * limit;
        const paginated = ranking.slice(startIndex, startIndex + limit).map(p => {
            const maskedPagos = (p.pagosMes || []).map(m => ({
                ...m,
                concepto: ValidationDomainService.maskSensitiveText(m.concepto)
            }));
            return {
                ...p,
                dni: ValidationDomainService.maskDni(p.dni),
                ruc: ValidationDomainService.maskRuc(p.ruc),
                pagosMes: maskedPagos
            };
        });

        // Agregaciones dinámicas sobre el universo filtrado para sincronizar diagramas en tiempo real
        const tipoCounts = { 'Locadores': 0, 'Funcionarios': 0, 'CAS 1057': 0, 'Nombrados 276': 0, 'Practicantes': 0 };
        const montosMes = new Array(12).fill(0);
        const contratacionesActivas = new Array(12).fill(0);
        const areasMap = {};

        ranking.forEach(p => {
            const tp = (p.tipoPersonal || '').toUpperCase();
            if (tp.includes('FUNCIONARIO') || tp.includes('DIRECTIVO') || tp.includes('ALTA DIRECCIÓN')) {
                tipoCounts['Funcionarios']++;
            } else if (tp.includes('PRACTICANTE')) {
                tipoCounts['Practicantes']++;
            } else if (tp.includes('NOMBRADO') || tp.includes('276')) {
                tipoCounts['Nombrados 276']++;
            } else if (tp.includes('CAS') || tp.includes('1057')) {
                tipoCounts['CAS 1057']++;
            } else {
                tipoCounts['Locadores']++;
            }

            // Desglose mensual
            if (Array.isArray(p.pagosMes) && p.pagosMes.length > 0) {
                p.pagosMes.forEach(m => {
                    const idx = (m.mesNum || 1) - 1;
                    if (idx >= 0 && idx < 12) {
                        montosMes[idx] += Number(m.monto || 0);
                        contratacionesActivas[idx]++;
                    }
                });
            } else if (p.totalPagado > 0) {
                // Distribuir proporcionalmente si no hay desglose específico de mes
                const cuota = p.totalPagado / 12;
                for (let i = 0; i < 12; i++) {
                    montosMes[i] += cuota;
                    contratacionesActivas[i]++;
                }
            }

            const areaNom = (p.area || 'Gerencia Municipal').trim();
            if (areaNom && areaNom !== '-') {
                areasMap[areaNom] = (areasMap[areaNom] || 0) + (p.totalPagado || 0);
            }
        });

        const topAreas = Object.entries(areasMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([area, monto]) => ({ area, monto: Math.round(monto * 100) / 100 }));

        const chartData = {
            tipoCounts,
            montosMes: montosMes.map(m => Math.round(m * 100) / 100),
            contratacionesActivas,
            topAreas,
            totalFiltrados: totalRecords,
            sumaFiltradaSoles: Number(filteredTotalMonto.toFixed(2))
        };

        return {
            page,
            limit,
            totalRecords,
            totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
            sumaGlobalSoles: Number(totalGlobal.toFixed(2)),
            sumaFiltradaSoles: Number(filteredTotalMonto.toFixed(2)),
            anosDisponibles: [2026, 2025, 2024, 2023, 2022, 2021, 2020],
            chartData,
            data: paginated
        };
    }
}

module.exports = new SigaLocadoresService();
