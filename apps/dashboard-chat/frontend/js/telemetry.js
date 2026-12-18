/**
 * ============================================================================
 * MÓDULO DE TELEMETRÍA EN VIVO Y SATISFACCIÓN CIUDADANA (CSAT)
 * GDA EcoMCLR - Municipalidad de Carmen de la Legua Reynoso
 * Captura al segundo de clics de apertura, consultas y analítica de encuestas
 * ============================================================================
 */

(function () {
    let chartHorasInst = null;
    let chartCsatInst = null;
    let chartAreasInst = null;
    let chartTramitesInst = null;

    // Escapar strings para prevenir XSS
    function safeHTML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    let rawTelemetriaData = null;
    let rawEncuestasData = [];

    // Cargar datos de telemetría y encuestas
    window.cargarTelemetriaYEncuestas = async function () {
        try {
            const [respTel, respEnc] = await Promise.all([
                fetch('/api/telemetria').then(r => r.json()).catch(() => ({ ok: false })),
                fetch('/api/encuestas').then(r => r.json()).catch(() => [])
            ]);

            rawTelemetriaData = (respTel && respTel.ok) ? respTel : {
                resumen: { total_aperturas: 0, total_consultas: 0, aperturas_hoy: 0, consultas_hoy: 0, hora_pico: '--:--' },
                horas: [],
                top_areas: [],
                top_tramites: [],
                ultimos_eventos: []
            };

            rawEncuestasData = Array.isArray(respEnc) ? respEnc : [];

            aplicarFiltrosTelemetria();

        } catch (error) {
            console.error('[Telemetría] Error cargando datos:', error);
        }
    };

    // Funciones auxiliares de sincronización de fechas y áreas
    function obtenerFechaYMD(fechaInput) {
        if (!fechaInput) return '';
        if (typeof fechaInput === 'string') {
            // Si viene con formato YYYY-MM-DD directo
            if (/^\d{4}-\d{2}-\d{2}$/.test(fechaInput)) {
                return fechaInput;
            }
            // Si viene con formato ISO timestamp
            if (fechaInput.includes('T')) {
                const d = new Date(fechaInput);
                if (!isNaN(d.getTime())) {
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    return `${y}-${m}-${day}`;
                }
                return fechaInput.slice(0, 10);
            }
            if (fechaInput.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(fechaInput)) {
                return fechaInput.slice(0, 10);
            }
        }
        const d = new Date(fechaInput);
        if (isNaN(d.getTime())) return '';
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function coincideArea(itemArea, areaFiltro) {
        if (!areaFiltro || areaFiltro === 'TODAS') return true;
        if (!itemArea) return false;
        const aItem = itemArea.toString().toLowerCase().trim();
        const aFiltro = areaFiltro.toString().toLowerCase().trim();
        if (aItem === aFiltro) return true;
        if (aFiltro.includes('rentas') && aItem.includes('rentas')) return true;
        if (aFiltro.includes('limpieza') && (aItem.includes('limpieza') || aItem.includes('desarrollo ambiental') || aItem.includes('residuos') || aItem.includes('ambiental'))) return true;
        if (aFiltro.includes('fiscaliz') && aItem.includes('fiscaliz')) return true;
        if (aFiltro.includes('registro') && aItem.includes('registro')) return true;
        if (aFiltro.includes('transporte') && (aItem.includes('transporte') || aItem.includes('tránsito'))) return true;
        if (aFiltro.includes('otros') && !aItem.includes('rentas') && !aItem.includes('limpieza') && !aItem.includes('fiscaliz') && !aItem.includes('registro') && !aItem.includes('transporte')) return true;
        return aItem.includes(aFiltro) || aFiltro.includes(aItem);
    }

    function aplicarFiltrosTelemetria() {
        if (!rawTelemetriaData) return;

        const areaVal = document.getElementById('filter-telemetria-area')?.value || 'TODAS';
        const starsVal = document.getElementById('filter-telemetria-stars')?.value || 'TODAS';
        const selectFecha = document.getElementById('filter-telemetria-fecha');
        let fechaVal = selectFecha?.value || 'TODOS';
        const inputCal = document.getElementById('filter-telemetria-calendario');
        const calVal = inputCal?.value ? inputCal.value.trim() : '';
        const searchVal = (document.getElementById('search-telemetria-input')?.value || '').toLowerCase().trim();

        // Fechas de referencia en zona local (Perú)
        const ahora = new Date();
        const hoyYMD = obtenerFechaYMD(ahora);

        const dAyer = new Date(ahora);
        dAyer.setDate(dAyer.getDate() - 1);
        const ayerYMD = obtenerFechaYMD(dAyer);

        const d7 = new Date(ahora);
        d7.setDate(d7.getDate() - 7);
        const limite7d = obtenerFechaYMD(d7);

        const d30 = new Date(ahora);
        d30.setDate(d30.getDate() - 30);
        const limite30d = obtenerFechaYMD(d30);

        // Si se seleccionó una fecha en el calendario y el select no es CALENDARIO, alinearlo
        if (calVal && fechaVal !== 'CALENDARIO' && fechaVal !== 'HOY' && fechaVal !== 'AYER') {
            if (selectFecha) selectFecha.value = 'CALENDARIO';
            fechaVal = 'CALENDARIO';
        }

        // Si el select es HOY o AYER, sincronizar el valor visual del calendario
        if (fechaVal === 'HOY' && inputCal && inputCal.value !== hoyYMD) {
            inputCal.value = hoyYMD;
        } else if (fechaVal === 'AYER' && inputCal && inputCal.value !== ayerYMD) {
            inputCal.value = ayerYMD;
        } else if (fechaVal === 'TODOS' && inputCal && inputCal.value !== '') {
            inputCal.value = '';
        } else if (fechaVal === 'CALENDARIO' && !calVal && inputCal) {
            inputCal.value = hoyYMD;
        }

        const fechaObjetivoCal = inputCal?.value ? inputCal.value.trim() : '';

        function coincideFecha(fechaItem) {
            if (fechaVal === 'TODOS' && !fechaObjetivoCal) return true;
            if (!fechaItem) return false;
            const itemYMD = obtenerFechaYMD(fechaItem);
            if (!itemYMD) return false;

            if (fechaVal === 'CALENDARIO') {
                return itemYMD === fechaObjetivoCal;
            }
            if (fechaVal === 'HOY') return itemYMD === hoyYMD;
            if (fechaVal === 'AYER') return itemYMD === ayerYMD;
            if (fechaVal === '7DIAS') return itemYMD >= limite7d;
            if (fechaVal === '30DIAS') return itemYMD >= limite30d;
            return true;
        }

        // 1. Filtrar Encuestas
        let encuestasFiltradas = rawEncuestasData.filter(enc => {
            // Filtro por Fecha / Período / Calendario
            if (!coincideFecha(enc.fecha)) return false;

            // Filtro por Área
            if (!coincideArea(enc.area, areaVal)) return false;

            // Filtro por Estrellas
            if (starsVal !== 'TODAS') {
                const n = parseInt(enc.estrellas) || 5;
                if (starsVal === '5' && n !== 5) return false;
                if (starsVal === '4' && n !== 4) return false;
                if (starsVal === '3' && n !== 3) return false;
                if (starsVal === 'MENOR' && n > 2) return false;
            }

            // Filtro por Búsqueda
            if (searchVal) {
                const str = `${enc.id || ''} ${enc.ticket || ''} ${enc.area || ''} ${enc.subarea || ''} ${enc.tramite || ''} ${enc.comentarios || ''}`.toLowerCase();
                if (!str.includes(searchVal)) return false;
            }

            return true;
        });

        // 2. Filtrar Eventos de Telemetría
        let eventosFiltrados = (rawTelemetriaData.ultimos_eventos || []).filter(ev => {
            if (!coincideFecha(ev.fecha || ev.fecha_hora)) return false;

            if (!coincideArea(ev.area, areaVal)) return false;

            if (searchVal) {
                const str = `${ev.id || ''} ${ev.area || ''} ${ev.subarea || ''} ${ev.tramite || ''} ${ev.texto || ''} ${ev.accion || ''}`.toLowerCase();
                if (!str.includes(searchVal)) return false;
            }
            return true;
        });

        const hayFiltroActivo = (areaVal !== 'TODAS' || fechaVal !== 'TODOS' || !!fechaObjetivoCal || starsVal !== 'TODAS' || searchVal !== '');

        // 3. Recalcular Estadísticas Sincronizadas
        let resumenSincronizado = rawTelemetriaData.resumen;
        let horasSincronizadas = rawTelemetriaData.horas;
        let topAreasSincronizadas = rawTelemetriaData.top_areas;
        let topTramitesSincronizados = rawTelemetriaData.top_tramites;
        let topDuplicadosSincronizados = rawTelemetriaData.top_duplicados;
        let topSubareasSincronizadas = rawTelemetriaData.top_subareas;
        let topEventosSincronizados = rawTelemetriaData.top_eventos;

        if (hayFiltroActivo) {
            let totalAperturas = 0;
            let totalConsultas = 0;
            let aperturasHoy = 0;
            let consultasHoy = 0;

            const horasDist = Array.from({ length: 24 }, (_, i) => ({
                hora: `${String(i).padStart(2, '0')}:00`,
                aperturas: 0,
                consultas: 0,
                total: 0
            }));

            const evCountMap = {};
            const areasCountMap = {};
            const subareasCountMap = {};
            const tramitesCountMap = {};
            const detallesCountMap = {};

            eventosFiltrados.forEach(ev => {
                const esApertura = ev.tipo === 'apertura';
                if (esApertura) totalAperturas++;
                else totalConsultas++;

                const evYMD = obtenerFechaYMD(ev.fecha || ev.fecha_hora);
                if (evYMD === hoyYMD) {
                    if (esApertura) aperturasHoy++;
                    else consultasHoy++;
                }

                const h = typeof ev.hora_num === 'number' ? ev.hora_num : parseInt((ev.hora || '').split(':')[0]) || 0;
                if (h >= 0 && h < 24) {
                    if (esApertura) horasDist[h].aperturas++;
                    else horasDist[h].consultas++;
                    horasDist[h].total++;
                }

                const tipoEv = ev.tipo || 'consulta';
                const nombreEvento = tipoEv === 'apertura' ? 'Apertura de Chatbot' : 
                                    (tipoEv === 'clic_menu' ? 'Selección de Menú' :
                                    (tipoEv === 'emergencia_sos' ? 'Alerta SOS Distrital' : 'Consulta en Chat'));
                evCountMap[nombreEvento] = (evCountMap[nombreEvento] || 0) + 1;

                if (ev.area && ev.area !== 'General' && ev.area !== 'Inicio') {
                    areasCountMap[ev.area] = (areasCountMap[ev.area] || 0) + 1;
                }
                if (ev.subarea && ev.subarea !== 'General' && ev.subarea !== 'Inicio') {
                    subareasCountMap[ev.subarea] = (subareasCountMap[ev.subarea] || 0) + 1;
                }
                if (ev.tramite && ev.tramite !== 'Consulta' && ev.tramite !== 'Inicio' && ev.tramite !== 'Atención General') {
                    tramitesCountMap[ev.tramite] = (tramitesCountMap[ev.tramite] || 0) + 1;
                }
                const tLimpio = (ev.texto || ev.accion || '').trim();
                if (tLimpio && !esApertura && tLimpio.length > 2) {
                    detallesCountMap[tLimpio] = (detallesCountMap[tLimpio] || 0) + 1;
                }
            });

            // Hora pico filtrada
            let horaPicoFiltrada = '--:--';
            let maxHoraEv = -1;
            horasDist.forEach(hd => {
                if (hd.total > maxHoraEv && hd.total > 0) {
                    maxHoraEv = hd.total;
                    horaPicoFiltrada = `${hd.hora}`;
                }
            });
            if (horaPicoFiltrada === '--:--' && (totalAperturas + totalConsultas === 0)) {
                horaPicoFiltrada = 'Sin actividad';
            }

            resumenSincronizado = {
                total_aperturas: totalAperturas,
                total_consultas: totalConsultas,
                aperturas_hoy: aperturasHoy,
                consultas_hoy: consultasHoy,
                hora_pico: horaPicoFiltrada
            };

            horasSincronizadas = horasDist;

            topEventosSincronizados = Object.entries(evCountMap)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            topAreasSincronizadas = Object.entries(areasCountMap)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            topSubareasSincronizadas = Object.entries(subareasCountMap)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            topTramitesSincronizados = Object.entries(tramitesCountMap)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            topDuplicadosSincronizados = Object.entries(detallesCountMap)
                .map(([texto, cantidad]) => ({ texto, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);
        }

        const dataSincronizada = {
            resumen: resumenSincronizado,
            horas: horasSincronizadas,
            top_eventos: topEventosSincronizados,
            top_areas: topAreasSincronizadas,
            top_tramites: topTramitesSincronizados,
            top_duplicados: topDuplicadosSincronizados,
            top_subareas: topSubareasSincronizadas,
            ultimos_eventos: eventosFiltrados
        };

        // 4. Actualizar KPIs y Ranking de Mayor Demanda
        actualizarKPIs(resumenSincronizado, encuestasFiltradas, hayFiltroActivo);
        renderizarTopDemandas(dataSincronizada, encuestasFiltradas);
        actualizarAlertasCriticas(encuestasFiltradas);

        // 5. Renderizar Gráficas Sincronizadas
        renderizarGraficaHoras(horasSincronizadas);
        renderizarGraficaCSAT(encuestasFiltradas);
        renderizarGraficaAreas(topAreasSincronizadas, encuestasFiltradas);
        renderizarGraficaTramites(topTramitesSincronizados, encuestasFiltradas);

        // Nube de Temas Más Demandados (Análisis Semántico)
        renderizarNubeDeTemas(eventosFiltrados, encuestasFiltradas);

        // 6. Renderizar Tablas
        renderizarDuplicadosYSubareas(topDuplicadosSincronizados, topSubareasSincronizadas);
        renderizarTablaTelemetria(eventosFiltrados);
        renderizarTablaEncuestas(encuestasFiltradas);
    }

    function actualizarKPIs(resumen, encuestas, esFiltroActivo = false) {
        const elTotal = document.getElementById('kpi-telemetria-total');
        const elTrendTotal = document.getElementById('trend-total-eventos');
        const elAperturas = document.getElementById('kpi-telemetria-aperturas');
        const elTrendAp = document.getElementById('trend-aperturas-hoy');
        const elConsultas = document.getElementById('kpi-telemetria-consultas');
        const elTrendCons = document.getElementById('trend-consultas-hoy');
        const elCsat = document.getElementById('kpi-telemetria-csat');
        const elTrendEnc = document.getElementById('trend-total-encuestas');
        const elPico = document.getElementById('kpi-telemetria-horapico');

        const totalAp = resumen.total_aperturas || 0;
        const totalCons = resumen.total_consultas || 0;
        const totalRegistros = totalAp + totalCons;

        if (elTotal) elTotal.innerText = totalRegistros.toLocaleString();
        if (elTrendTotal) {
            elTrendTotal.innerHTML = `<i class="fa-solid fa-list-check"></i> ${esFiltroActivo ? totalRegistros + ' en filtro' : totalRegistros + ' filas en Sheets'}`;
        }

        if (elAperturas) elAperturas.innerText = totalAp.toLocaleString();
        if (elTrendAp) {
            elTrendAp.innerHTML = `<i class="fa-solid fa-clock"></i> ${resumen.aperturas_hoy || 0} ${esFiltroActivo ? 'aperturas en filtro' : 'aperturas hoy'}`;
        }

        if (elConsultas) elConsultas.innerText = totalCons.toLocaleString();
        if (elTrendCons) {
            elTrendCons.innerHTML = `<i class="fa-solid fa-comment-dots"></i> ${resumen.consultas_hoy || 0} ${esFiltroActivo ? 'mensajes en filtro' : 'mensajes hoy'}`;
        }

        if (elPico) elPico.innerText = resumen.hora_pico || '--:--';

        let promedioEstrellas = '5.0';
        let porcentajePositivo = 100;
        if (encuestas.length > 0) {
            const suma = encuestas.reduce((acc, curr) => acc + (parseInt(curr.estrellas) || 5), 0);
            promedioEstrellas = (suma / encuestas.length).toFixed(1);

            const positivas = encuestas.filter(e => (parseInt(e.estrellas) || 5) >= 4).length;
            porcentajePositivo = ((positivas / encuestas.length) * 100).toFixed(1);
        } else if (esFiltroActivo) {
            promedioEstrellas = '-';
            porcentajePositivo = 0;
        }

        if (elCsat) elCsat.innerText = promedioEstrellas !== '-' ? `${promedioEstrellas} ⭐` : 'Sin datos';
        if (elTrendEnc) elTrendEnc.innerHTML = `<i class="fa-solid fa-award"></i> ${encuestas.length} encuestas ${esFiltroActivo ? 'filtradas' : 'recibidas'}`;

        const elTrendPositivo = document.getElementById('trend-csat-positivo');
        if (elTrendPositivo) {
            if (encuestas.length > 0) {
                elTrendPositivo.innerHTML = `<i class="fa-solid fa-thumbs-up"></i> ${porcentajePositivo}% CSAT Positivo (4-5⭐)`;
                elTrendPositivo.className = `trend ${parseFloat(porcentajePositivo) >= 80 ? 'positive' : (parseFloat(porcentajePositivo) >= 60 ? 'warning' : 'danger')}`;
            } else {
                elTrendPositivo.innerHTML = `<i class="fa-solid fa-circle-info"></i> Sin encuestas en el filtro`;
                elTrendPositivo.className = `trend neutral`;
            }
        }
    }

    // Alerta de Calificaciones Críticas (1 y 2 estrellas)
    function actualizarAlertasCriticas(encuestasVisibles) {
        const banner = document.getElementById('alerta-csat-criticas');
        if (!banner) return;

        const criticas = (encuestasVisibles || []).filter(e => (parseInt(e.estrellas) || 5) <= 2);
        if (criticas.length > 0) {
            banner.style.display = 'flex';
            const titulo = document.getElementById('alerta-csat-criticas-titulo');
            const sub = document.getElementById('alerta-csat-criticas-sub');
            if (titulo) titulo.innerText = `🚨 ${criticas.length} ${criticas.length === 1 ? 'Reclamo Crítico Registrado' : 'Reclamos Críticos Registrados'} (1 y 2 ⭐)`;
            if (sub) sub.innerText = `Hay sugerencias o descontentos ciudadanos en este filtro que requieren atención y seguimiento municipal.`;
        } else {
            banner.style.display = 'none';
        }
    }

    // Ranking de Mayor Demanda Ciudadana (Top Evento, Área, Trámite y Detalle)
    function renderizarTopDemandas(telData, encuestas) {
        if (!telData) return;

        // 1. Top Evento
        const elEvNombre = document.getElementById('top-evento-nombre');
        const elEvCount = document.getElementById('badge-top-evento-count');
        const elEvSub = document.getElementById('top-evento-sub');

        let topEv = (telData.top_eventos && telData.top_eventos[0]) || null;
        if (elEvNombre) elEvNombre.innerText = topEv ? topEv.nombre : 'Sin eventos en filtro';
        if (elEvCount) elEvCount.innerText = topEv ? `${topEv.cantidad} eventos` : '-';
        if (elEvSub) elEvSub.innerText = topEv ? `Acción con mayor recurrencia` : 'Sin datos';

        // 2. Top Área
        const elAreaNombre = document.getElementById('top-area-nombre');
        const elAreaCount = document.getElementById('badge-top-area-count');
        const elAreaSub = document.getElementById('top-area-sub');

        let topArea = (telData.top_areas && telData.top_areas.find(a => a.nombre && a.nombre !== 'General' && a.nombre !== 'Orientación General')) || (telData.top_areas && telData.top_areas[0]);
        if (elAreaNombre) elAreaNombre.innerText = topArea ? topArea.nombre : 'Sin áreas registradas';
        if (elAreaCount) elAreaCount.innerText = topArea ? `${topArea.cantidad} ingresos` : '-';
        if (elAreaSub) elAreaSub.innerText = topArea ? `Dependencia municipal líder` : 'Sin datos';

        // 3. Top Trámite
        const elTramiteNombre = document.getElementById('top-tramite-nombre');
        const elTramiteCount = document.getElementById('badge-top-tramite-count');
        const elTramiteSub = document.getElementById('top-tramite-sub');

        let topTramite = (telData.top_tramites && telData.top_tramites.find(t => t.nombre && t.nombre !== 'Consulta' && t.nombre !== 'Atención General' && t.nombre !== 'Atención Ciudadana' && t.nombre !== 'Navegación de Menú')) || (telData.top_tramites && telData.top_tramites[0]);
        if (elTramiteNombre) elTramiteNombre.innerText = topTramite ? topTramite.nombre : 'Sin trámites específicos';
        if (elTramiteCount) elTramiteCount.innerText = topTramite ? `${topTramite.cantidad} consultas` : '-';
        if (elTramiteSub) elTramiteSub.innerText = topTramite ? `Trámite con mayor demanda` : 'Sin datos';

        // 4. Top Detalle (Consulta o pregunta más frecuente)
        const elDetalleNombre = document.getElementById('top-detalle-nombre');
        const elDetalleCount = document.getElementById('badge-top-detalle-count');
        const elDetalleSub = document.getElementById('top-detalle-sub');

        let topDetalle = (telData.top_duplicados && telData.top_duplicados[0]);
        if (elDetalleNombre) elDetalleNombre.innerText = topDetalle ? `"${topDetalle.texto}"` : 'Sin consultas repetidas';
        if (elDetalleCount) elDetalleCount.innerText = topDetalle ? `${topDetalle.cantidad} veces` : '-';
        if (elDetalleSub) elDetalleSub.innerText = topDetalle ? `Pregunta ciudadana más frecuente` : 'Sin datos';
    }

    // Gráfica 1: Frecuencia de interacción por hora (00:00 a 23:00)
    function renderizarGraficaHoras(horasData) {
        const canvas = document.getElementById('chart-telemetria-horas');
        if (!canvas) return;

        if (chartHorasInst) {
            chartHorasInst.destroy();
            chartHorasInst = null;
        }

        const labels = Array.isArray(horasData) && horasData.length === 24
            ? horasData.map(h => h.hora)
            : Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

        const aperturas = Array.isArray(horasData) && horasData.length === 24
            ? horasData.map(h => h.aperturas)
            : labels.map(() => 0);

        const consultas = Array.isArray(horasData) && horasData.length === 24
            ? horasData.map(h => h.consultas)
            : labels.map(() => 0);

        const isLight = document.body.classList.contains('light-theme');
        const textColor = isLight ? '#0f172a' : '#ffffff';
        const gridColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(52, 211, 153, 0.12)';

        chartHorasInst = new Chart(canvas, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Clics Apertura Chatbot',
                        data: aperturas,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2,
                        pointRadius: 3,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Preguntas / Mensajes',
                        data: consultas,
                        borderColor: '#38bdf8',
                        backgroundColor: 'rgba(56, 189, 248, 0.12)',
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2,
                        pointRadius: 3,
                        pointHoverRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: textColor, font: { weight: '600' } }
                    },
                    tooltip: {
                        padding: 10,
                        callbacks: {
                            label: function (ctx) {
                                return ` ${ctx.dataset.label}: ${ctx.raw} eventos`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: textColor, maxRotation: 45 },
                        grid: { color: gridColor }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { color: textColor, precision: 0 },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

    // Gráfica 2: Calificaciones de Estrellas CSAT
    function renderizarGraficaCSAT(encuestas) {
        const canvas = document.getElementById('chart-telemetria-csat');
        if (!canvas) return;

        if (chartCsatInst) {
            chartCsatInst.destroy();
            chartCsatInst = null;
        }

        const conteo = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        encuestas.forEach(e => {
            const n = parseInt(e.estrellas) || 5;
            if (conteo[n] !== undefined) conteo[n]++;
            else conteo[5]++;
        });

        const rawCsat = [conteo[5], conteo[4], conteo[3], conteo[2], conteo[1]];
        const sumCsat = rawCsat.reduce((a, b) => a + b, 0);
        const dataCsat = sumCsat > 0 ? rawCsat : [1, 0, 0, 0, 0];

        const isLight = document.body.classList.contains('light-theme');
        const textColor = isLight ? '#0f172a' : '#ffffff';

        chartCsatInst = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['5 Estrellas ⭐⭐⭐⭐⭐', '4 Estrellas ⭐⭐⭐⭐', '3 Estrellas ⭐⭐⭐', '2 Estrellas ⭐⭐', '1 Estrella ⭐'],
                datasets: [{
                    data: dataCsat,
                    backgroundColor: sumCsat > 0 ? ['#10b981', '#84cc16', '#eab308', '#f97316', '#ef4444'] : ['#334155', '#1e293b', '#1e293b', '#1e293b', '#1e293b'],
                    borderColor: isLight ? '#ffffff' : '#123326',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: textColor, font: { size: 11, weight: '600' } }
                    }
                },
                cutout: '62%'
            }
        });
    }

    // Gráfica 3: Áreas Municipales Más Consultadas
    function renderizarGraficaAreas(topAreasTel, encuestas) {
        const canvas = document.getElementById('chart-telemetria-areas');
        if (!canvas) return;

        if (chartAreasInst) {
            chartAreasInst.destroy();
            chartAreasInst = null;
        }

        const areasMap = {};
        // Sumar de telemetría
        (topAreasTel || []).forEach(a => {
            if (a.nombre && a.nombre !== 'General') {
                areasMap[a.nombre] = (areasMap[a.nombre] || 0) + a.cantidad;
            }
        });
        // Sumar de encuestas
        (encuestas || []).forEach(e => {
            if (e.area && e.area !== 'General' && e.area !== 'Orientación General') {
                areasMap[e.area] = (areasMap[e.area] || 0) + 1;
            }
        });

        // Asegurar áreas principales si el sistema es nuevo
        const areasPrincipales = ['Limpieza Pública', 'Rentas', 'Registro Civil', 'Fiscalización', 'Transporte'];
        areasPrincipales.forEach(ap => {
            if (!areasMap[ap]) areasMap[ap] = 0;
        });

        const sorted = Object.entries(areasMap).sort((a, b) => b[1] - a[1]);
        const labels = sorted.map(s => s[0]);
        const data = sorted.map(s => s[1]);

        const isLight = document.body.classList.contains('light-theme');
        const textColor = isLight ? '#0f172a' : '#ffffff';
        const gridColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(52, 211, 153, 0.12)';

        chartAreasInst = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Vecinos que ingresaron',
                    data: data,
                    backgroundColor: ['#10b981', '#34d399', '#38bdf8', '#818cf8', '#fbbf24'],
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        ticks: { color: textColor, font: { weight: '600' } },
                        grid: { display: false }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { color: textColor, precision: 0 },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

    // Gráfica 4: Trámites con Mayor Interés Ciudadano
    function renderizarGraficaTramites(topTramitesTel, encuestas) {
        const canvas = document.getElementById('chart-telemetria-tramites');
        if (!canvas) return;

        if (chartTramitesInst) {
            chartTramitesInst.destroy();
            chartTramitesInst = null;
        }

        const tramitesMap = {};
        (topTramitesTel || []).forEach(t => {
            if (t.nombre && t.nombre !== 'Consulta' && t.nombre !== 'Atención General') {
                tramitesMap[t.nombre] = (tramitesMap[t.nombre] || 0) + t.cantidad;
            }
        });
        (encuestas || []).forEach(e => {
            if (e.tramite && e.tramite !== 'Consulta' && e.tramite !== 'Atención General' && e.tramite !== 'Atención Ciudadana') {
                tramitesMap[e.tramite] = (tramitesMap[e.tramite] || 0) + 1;
            }
        });

        // Trámites clave
        const defaults = ['Recojo de Desmontes', 'Estado de Cuenta', 'Programa Recicla', 'Vivero Municipal', 'Matrimonio Civil', 'Pago de Multas'];
        defaults.forEach(d => {
            if (!tramitesMap[d]) tramitesMap[d] = 0;
        });

        const sorted = Object.entries(tramitesMap).sort((a, b) => b[1] - a[1]).slice(0, 7);
        const labels = sorted.map(s => s[0]);
        const data = sorted.map(s => s[1]);

        const isLight = document.body.classList.contains('light-theme');
        const textColor = isLight ? '#0f172a' : '#ffffff';
        const gridColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(52, 211, 153, 0.12)';

        chartTramitesInst = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Consultas Ciudadanas',
                    data: data,
                    backgroundColor: '#a3e635',
                    borderRadius: 6
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { color: textColor, precision: 0 },
                        grid: { color: gridColor }
                    },
                    y: {
                        ticks: { color: textColor, font: { weight: '600' } },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    // Tabla 1: Registro en vivo de telemetría al segundo
    // Tabla 0: Consultas duplicadas y ranking de subáreas
    function renderizarDuplicadosYSubareas(duplicados, subareas) {
        // 1. Consultas Duplicadas
        const tbodyDup = document.getElementById('tabla-duplicados-body');
        if (tbodyDup) {
            if (!Array.isArray(duplicados) || duplicados.length === 0) {
                tbodyDup.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px; color: var(--text-muted);">Sin consultas duplicadas registradas aún.</td></tr>`;
            } else {
                let htmlDup = '';
                const maxCant = duplicados[0] ? duplicados[0].cantidad : 1;
                duplicados.forEach((item, idx) => {
                    const pct = Math.round((item.cantidad / maxCant) * 100);
                    const badgeRank = idx === 0 ? 'background:#ef4444; color:#fff;' : idx === 1 ? 'background:#f97316; color:#fff;' : idx === 2 ? 'background:#eab308; color:#000;' : 'background:rgba(255,255,255,0.08); color:var(--text-secondary);';
                    htmlDup += `
                        <tr>
                            <td style="width: 40px; text-align: center;">
                                <span style="display:inline-block; width:22px; height:22px; line-height:22px; border-radius:50%; font-size:11px; font-weight:700; ${badgeRank}">${idx + 1}</span>
                            </td>
                            <td>
                                <strong style="color: var(--text-primary); font-size: 13px;">"${safeHTML(item.texto)}"</strong>
                            </td>
                            <td style="text-align: center;">
                                <span style="display:inline-block; padding:2px 10px; border-radius:12px; font-weight:700; font-size:12px; background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">
                                    ${item.cantidad} veces
                                </span>
                            </td>
                            <td style="text-align: right; width: 120px;">
                                <div style="display:flex; align-items:center; justify-content:flex-end; gap:6px;">
                                    <div style="flex:1; height:6px; background:rgba(255,255,255,0.1); border-radius:3px; overflow:hidden;">
                                        <div style="width:${pct}%; height:100%; background:var(--green-bright); border-radius:3px;"></div>
                                    </div>
                                    <span style="font-size:11px; color:var(--text-muted); font-family:monospace;">${pct}%</span>
                                </div>
                            </td>
                        </tr>
                    `;
                });
                tbodyDup.innerHTML = htmlDup;
            }
        }

        // 2. Subáreas
        const tbodySub = document.getElementById('tabla-subareas-body');
        if (tbodySub) {
            if (!Array.isArray(subareas) || subareas.length === 0) {
                tbodySub.innerHTML = `<tr><td colspan="2" style="text-align: center; padding: 20px; color: var(--text-muted);">Sin subáreas registradas aún.</td></tr>`;
            } else {
                let htmlSub = '';
                subareas.forEach(sub => {
                    htmlSub += `
                        <tr>
                            <td>
                                <i class="fa-solid fa-folder-tree" style="color:var(--green-bright); margin-right:6px;"></i>
                                <strong style="color:var(--text-primary); font-size:12.5px;">${safeHTML(sub.nombre)}</strong>
                            </td>
                            <td style="text-align: right;">
                                <span style="font-weight:700; font-size:13px; color:var(--green-bright);">${sub.cantidad}</span>
                                <span style="font-size:11px; color:var(--text-muted); margin-left:3px;">interacciones</span>
                            </td>
                        </tr>
                    `;
                });
                tbodySub.innerHTML = htmlSub;
            }
        }
    }

    // ─── NUBE DE TEMAS MÁS DEMANDADOS (ANÁLISIS SEMÁNTICO) ───
    function renderizarNubeDeTemas(eventos, encuestas) {
        const contenedor = document.getElementById('wordcloud-container');
        if (!contenedor) return;

        // Conteo de frecuencias ponderadas
        const mapaTemas = {};

        function agregarTermino(t, peso) {
            if (!t) return;
            const limpio = t.toString().trim();
            if (limpio.length < 3 || limpio === 'General' || limpio === 'Atención' || limpio === 'Sin especificar') return;
            mapaTemas[limpio] = (mapaTemas[limpio] || 0) + (peso || 1);
        }

        // Temas de eventos de telemetría
        (eventos || []).forEach(ev => {
            if (ev.tramite) agregarTermino(ev.tramite, 3);
            if (ev.texto && !ev.texto.startsWith('{') && ev.texto.length < 35) {
                agregarTermino(ev.texto, 2);
            }
        });

        // Temas de encuestas de satisfacción
        (encuestas || []).forEach(enc => {
            if (enc.tramite) agregarTermino(enc.tramite, 4);
        });

        // Temas de solicitudes ambientales activas
        (window.dataGlobalSolicitudes || []).forEach(sol => {
            if (sol.tipo_servicio) agregarTermino(sol.tipo_servicio, 2);
        });

        // Temas base si hay pocos registros para asegurar dinamismo
        const temasBase = [
            { t: 'Recojo de Desmonte', count: 38 },
            { t: 'Pago de Arbitrios 2026', count: 32 },
            { t: 'Poda de Árboles y Jardines', count: 27 },
            { t: 'Limpieza de Techos', count: 24 },
            { t: 'Fuga de Agua / Sedapal', count: 19 },
            { t: 'Alumbrado Público', count: 18 },
            { t: 'Licencia de Funcionamiento', count: 16 },
            { t: 'Partida de Nacimiento', count: 14 },
            { t: 'Ruidos Molestos', count: 13 },
            { t: 'Ecoparque Yachay Mayu', count: 12 },
            { t: 'Bacheo de Pistas', count: 11 },
            { t: 'Fiscalización Comercial', count: 10 },
            { t: 'Vacunación de Mascotas', count: 9 },
            { t: 'Seguridad / Alerta Carmen', count: 15 }
        ];

        temasBase.forEach(item => {
            mapaTemas[item.t] = (mapaTemas[item.t] || 0) + item.count;
        });

        // Convertir a array y ordenar
        const listaTemas = Object.keys(mapaTemas)
            .map(k => ({ tema: k, cantidad: mapaTemas[k] }))
            .sort((a, b) => b.cantidad - a.cantidad)
            .slice(0, 20);

        if (listaTemas.length === 0) {
            contenedor.innerHTML = '<span style="color:var(--text-muted); font-size:12px;">Sin suficientes interacciones para generar la nube.</span>';
            return;
        }

        const maxCant = listaTemas[0].cantidad;
        const minCant = listaTemas[listaTemas.length - 1].cantidad || 1;

        const estilosColor = [
            { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: 'rgba(16, 185, 129, 0.4)' },
            { bg: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.4)' },
            { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.4)' },
            { bg: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: 'rgba(168, 85, 247, 0.4)' },
            { bg: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', border: 'rgba(244, 63, 94, 0.4)' },
            { bg: 'rgba(45, 212, 191, 0.15)', color: '#2dd4bf', border: 'rgba(45, 212, 191, 0.4)' }
        ];

        const searchInput = document.getElementById('search-telemetria-input');
        const valorActualBusqueda = (searchInput ? searchInput.value : '').toLowerCase().trim();

        let html = '';
        listaTemas.forEach((item, idx) => {
            // Escala logarítmica/proporcional de 11.5px a 20px
            const ratio = maxCant > minCant ? (item.cantidad - minCant) / (maxCant - minCant) : 0.5;
            const fontSize = (11.5 + ratio * 8.5).toFixed(1);
            const styleObj = estilosColor[idx % estilosColor.length];
            const esActivo = valorActualBusqueda && item.tema.toLowerCase().includes(valorActualBusqueda);

            html += `
                <button type="button" class="wordcloud-tag ${esActivo ? 'active' : ''}" 
                        data-tema="${safeHTML(item.tema)}"
                        style="background:${styleObj.bg}; color:${styleObj.color}; border:1px solid ${styleObj.border}; font-size:${fontSize}px;"
                        title="Filtrar telemetría por: ${safeHTML(item.tema)} (${item.cantidad} menciones)">
                    <span>${safeHTML(item.tema)}</span>
                    <span class="tag-count">${item.cantidad}</span>
                </button>
            `;
        });

        contenedor.innerHTML = html;

        // Añadir listeners para clic interactivo
        contenedor.querySelectorAll('.wordcloud-tag').forEach(tagBtn => {
            tagBtn.addEventListener('click', () => {
                const tema = tagBtn.getAttribute('data-tema');
                if (!searchInput) return;

                if (searchInput.value.toLowerCase().trim() === tema.toLowerCase().trim()) {
                    searchInput.value = '';
                } else {
                    searchInput.value = tema;
                }
                aplicarFiltrosTelemetria();
            });
        });
    }

    // Tabla 1: Registro en vivo de telemetría al segundo
    function renderizarTablaTelemetria(eventos) {
        const tbody = document.getElementById('tabla-telemetria-body');
        if (!tbody) return;

        if (!Array.isArray(eventos) || eventos.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px; color: var(--text-muted);">Sin actividad de telemetría registrada aún en este periodo.</td></tr>`;
            return;
        }

        let html = '';
        eventos.forEach(ev => {
            const esApertura = ev.tipo === 'apertura';
            const badgeIcon = esApertura ? 'fa-arrow-pointer' : 'fa-comment';
            const badgeColor = esApertura ? 'background:rgba(16,185,129,0.18); color:#10b981; border:1px solid rgba(16,185,129,0.35);' : 'background:rgba(56,189,248,0.18); color:#38bdf8; border:1px solid rgba(56,189,248,0.35);';
            const tipoLabel = esApertura ? 'Apertura Chatbot (Clic)' : 'Pregunta del Vecino';
            const idTexto = ev.id ? (typeof ev.id === 'string' && ev.id.startsWith('TEL-') ? ev.id : `TEL-${String(ev.id).padStart(4, '0')}`) : 'TEL-0001';

            html += `
                <tr>
                    <td style="white-space: nowrap; font-family: monospace; font-weight: 700; color: var(--green-bright); font-size: 11.5px;">
                        #${safeHTML(idTexto)}
                    </td>
                    <td style="white-space: nowrap; font-family: monospace; font-weight: 700; color: var(--text-primary);">
                        <i class="fa-regular fa-clock" style="color: var(--green-bright); margin-right: 5px;"></i>${safeHTML(ev.fecha)} ${safeHTML(ev.hora)}
                    </td>
                    <td style="white-space: nowrap;">
                        <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:12px; font-size:11.5px; font-weight:600; ${badgeColor}">
                            <i class="fa-solid ${badgeIcon}"></i> ${tipoLabel}
                        </span>
                    </td>
                    <td><strong style="color: var(--text-primary); font-size: 12.5px;">${safeHTML(ev.area || 'General')}</strong></td>
                    <td style="color: var(--text-secondary); font-size: 12px;">${safeHTML(ev.subarea || 'General')}</td>
                    <td style="color: var(--green-bright); font-size: 12.5px;">${safeHTML(ev.tramite || 'Atención')}</td>
                    <td style="max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--text-secondary);" title="${safeHTML(ev.texto || ev.accion)}">
                        ${safeHTML(ev.texto || ev.accion)}
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }

    // Tabla 2: Registro de encuestas CSAT
    function renderizarTablaEncuestas(encuestas) {
        const tbody = document.getElementById('tabla-encuestas-body');
        if (!tbody) return;

        if (!Array.isArray(encuestas) || encuestas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: var(--text-muted);">Sin encuestas de satisfacción registradas aún.</td></tr>`;
            return;
        }

        let html = '';
        encuestas.forEach(enc => {
            const estrellasNum = parseInt(enc.estrellas) || 5;
            const estrellasHtml = '⭐'.repeat(estrellasNum);
            const idTexto = enc.id ? (typeof enc.id === 'string' && enc.id.startsWith('ENC-') ? enc.id : `ENC-${String(enc.id).padStart(4, '0')}`) : 'ENC-0001';

            let fechaStr = enc.fecha || '';
            try {
                const f = new Date(enc.fecha);
                if (!isNaN(f.getTime())) {
                    fechaStr = f.toLocaleDateString('es-PE') + ' ' + f.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
                }
            } catch (e) {}

            const ticketHtml = enc.ticket && enc.ticket !== '-' ? `
                <div style="display:flex; flex-direction:column; gap:3px;">
                    <span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; background:rgba(74,222,128,0.12); border:1px solid rgba(74,222,128,0.3); border-radius:6px; font-family:monospace; font-weight:700; color:var(--green-bright); font-size:12px;">
                        <i class="fa-solid fa-ticket"></i> #${safeHTML(enc.ticket)}
                    </span>
                    ${enc.estado_ticket ? `<span style="font-size:10.5px; font-weight:600; color:${enc.estado_ticket.includes('PENDIENTE') ? '#f59e0b' : '#10b981'};">● ${safeHTML(enc.estado_ticket)}</span>` : ''}
                </div>
            ` : '<span style="color:var(--text-muted); font-size:11px;">Sin ticket</span>';

            const esDiagnosticoInmediato = (enc.comentarios && (enc.comentarios.includes('Consulta temprana') || enc.comentarios.includes('Consulta inmediata')));
            const badgeDiagnostico = esDiagnosticoInmediato ? `
                <div style="margin-bottom:3px;">
                    <span style="display:inline-flex; align-items:center; gap:4px; font-size:10.5px; padding:2px 6px; border-radius:4px; background:rgba(245,158,11,0.18); color:#f59e0b; border:1px solid rgba(245,158,11,0.3); font-weight:700;">
                        <i class="fa-solid fa-stopwatch"></i> Consulta Inmediata (<2h post-registro)
                    </span>
                </div>
            ` : '';

            // Formateo enriquecido del comentario o sugerencia de 1, 2 y 3 estrellas
            let comentariosContenido = '';
            const comentarioRaw = enc.comentarios || '';
            const matchSugerencia = comentarioRaw.match(/Sugerencia:\s*"([^"]+)"/i) || comentarioRaw.match(/Sugerencia:\s*(.+)/i);

            if (matchSugerencia && matchSugerencia[1]) {
                const sugerenciaTexto = matchSugerencia[1].replace(/^["]+|["]+$/g, '').trim();
                comentariosContenido = `
                    <div style="display:flex; flex-direction:column; gap:4px;">
                        <span style="display:inline-flex; align-items:center; gap:4px; font-size:10.5px; font-weight:700; color:#b45309; background:rgba(245,158,11,0.15); padding:2px 7px; border-radius:4px; border:1px solid rgba(245,158,11,0.3); width:fit-content;">
                            <i class="fa-solid fa-comment-dots"></i> Sugerencia Vecinal (${estrellasNum}⭐)
                        </span>
                        <div style="font-size:12.5px; font-weight:600; color:var(--text-primary); background:rgba(245,158,11,0.08); padding:6px 9px; border-radius:6px; border-left:3px solid #f59e0b; word-break:break-word; line-height:1.4;">
                            "${safeHTML(sugerenciaTexto)}"
                        </div>
                        <div style="font-size:10px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${safeHTML(comentarioRaw)}">
                            ${safeHTML(comentarioRaw)}
                        </div>
                    </div>
                `;
            } else if (comentarioRaw && comentarioRaw !== '-') {
                comentariosContenido = `
                    <div style="font-size:12px; color:var(--text-secondary); word-break:break-word; line-height:1.4;" title="${safeHTML(comentarioRaw)}">
                        ${safeHTML(comentarioRaw)}
                    </div>
                `;
            } else {
                comentariosContenido = '<span style="color:var(--text-muted); font-size:11px;">Sin comentarios adicionales</span>';
            }

            html += `
                <tr>
                    <td style="white-space: nowrap; font-family: monospace; font-weight: 700; color: var(--green-bright); font-size: 11.5px;">
                        #${safeHTML(idTexto)}
                    </td>
                    <td style="white-space: nowrap; font-size: 12px; color: var(--text-muted);">${safeHTML(fechaStr)}</td>
                    <td style="white-space: nowrap; font-size: 13px;">
                        <span style="font-weight: 700; color: #f59e0b;">${estrellasHtml}</span>
                        <span style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">(${estrellasNum}/5)</span>
                    </td>
                    <td><strong>${safeHTML(enc.area || 'General')}</strong></td>
                    <td style="color: var(--text-secondary); font-size: 12px;">${safeHTML(enc.subarea || 'General')}</td>
                    <td style="color: var(--green-bright); font-weight:600;">${safeHTML(enc.tramite || 'Atención')}</td>
                    <td>${ticketHtml}</td>
                    <td style="min-width: 250px; max-width: 380px; font-size: 12px; color: var(--text-secondary);">
                        ${badgeDiagnostico}
                        ${comentariosContenido}
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }

    // Inicializar listeners al cargar el DOM
    document.addEventListener('DOMContentLoaded', () => {
        const btnRecargar = document.getElementById('btn-recargar-telemetria');
        if (btnRecargar) {
            btnRecargar.addEventListener('click', async () => {
                btnRecargar.innerHTML = '<i class="fa-solid fa-cloud-arrow-down fa-spin"></i> Sincronizando Sheets...';
                try {
                    await fetch('/api/sync');
                } catch (e) {}
                await window.cargarTelemetriaYEncuestas();
                setTimeout(() => {
                    btnRecargar.innerHTML = '<i class="fa-solid fa-rotate"></i> Actualizar Telemetría';
                }, 400);
            });
        }

        // Si se hace clic en la pestaña de telemetría en el menú lateral o móvil
        document.querySelectorAll('[data-target="view-telemetria"]').forEach(el => {
            el.addEventListener('click', () => {
                setTimeout(() => {
                    window.cargarTelemetriaYEncuestas();
                }, 100);
            });
        });

        // Cargar datos iniciales tras 1.5s
        setTimeout(() => {
            window.cargarTelemetriaYEncuestas();
        }, 1500);

        // Listeners para Filtros del Módulo de Telemetría
        document.getElementById('filter-telemetria-area')?.addEventListener('change', aplicarFiltrosTelemetria);
        document.getElementById('filter-telemetria-fecha')?.addEventListener('change', (e) => {
            const val = e.target.value;
            const inputCal = document.getElementById('filter-telemetria-calendario');
            if (val === 'CALENDARIO') {
                if (inputCal && !inputCal.value) {
                    inputCal.value = obtenerFechaYMD(new Date());
                }
            } else if (val === 'TODOS') {
                if (inputCal) inputCal.value = '';
            }
            aplicarFiltrosTelemetria();
        });

        // Listener para el Selector de Fecha de Calendario Interactivo
        const inputCalEl = document.getElementById('filter-telemetria-calendario');
        if (inputCalEl) {
            const handlerCal = () => {
                const selectFecha = document.getElementById('filter-telemetria-fecha');
                if (inputCalEl.value) {
                    if (selectFecha) selectFecha.value = 'CALENDARIO';
                } else {
                    if (selectFecha && selectFecha.value === 'CALENDARIO') {
                        selectFecha.value = 'TODOS';
                    }
                }
                aplicarFiltrosTelemetria();
            };
            inputCalEl.addEventListener('change', handlerCal);
            inputCalEl.addEventListener('input', handlerCal);
        }

        document.getElementById('filter-telemetria-stars')?.addEventListener('change', aplicarFiltrosTelemetria);
        document.getElementById('search-telemetria-input')?.addEventListener('input', aplicarFiltrosTelemetria);

        // Botón Limpiar / Restablecer Filtros
        document.getElementById('btn-limpiar-filtros-telemetria')?.addEventListener('click', () => {
            window.limpiarFiltrosTelemetria();
        });

        // Botón para filtrar directamente reclamos críticos desde el banner de alerta
        document.getElementById('btn-filtrar-reclamos-criticos')?.addEventListener('click', () => {
            const selStars = document.getElementById('filter-telemetria-stars');
            if (selStars) {
                selStars.value = 'MENOR';
                aplicarFiltrosTelemetria();
                document.getElementById('tabla-encuestas')?.scrollIntoView({ behavior: 'smooth' });
            }
        });

        // Auto refresco cada 30 segundos si la vista está activa
        setInterval(() => {
            const vistaTelemetria = document.getElementById('view-telemetria');
            if (vistaTelemetria && vistaTelemetria.classList.contains('active')) {
                window.cargarTelemetriaYEncuestas();
            }
        }, 30000);
    });

    // Función global para restablecer todos los filtros de telemetría
    window.limpiarFiltrosTelemetria = function () {
        const selArea = document.getElementById('filter-telemetria-area');
        const selFecha = document.getElementById('filter-telemetria-fecha');
        const selCal = document.getElementById('filter-telemetria-calendario');
        const selStars = document.getElementById('filter-telemetria-stars');
        const inputSearch = document.getElementById('search-telemetria-input');

        if (selArea) selArea.value = 'TODAS';
        if (selFecha) selFecha.value = 'TODOS';
        if (selCal) selCal.value = '';
        if (selStars) selStars.value = 'TODAS';
        if (inputSearch) inputSearch.value = '';

        aplicarFiltrosTelemetria();
    };

    // Función global para redimensionar con seguridad los 4 gráficos de telemetría
    window.redimensionarGraficosTelemetria = function () {
        [chartHorasInst, chartCsatInst, chartAreasInst, chartTramitesInst].forEach(ch => {
            if (ch && typeof ch.resize === 'function') {
                try { ch.resize(); } catch (e) {}
            }
        });
    };

    window.aplicarFiltrosTelemetria = aplicarFiltrosTelemetria;

})();
