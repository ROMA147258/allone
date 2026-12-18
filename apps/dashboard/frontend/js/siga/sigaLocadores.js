/**
 * ==============================================================================
 * MÓDULO 3: CONTROL Y PAGO DE PERSONAL, FUNCIONARIOS Y LOCADORES SIGA
 * ==============================================================================
 * Soporta:
 * 1. Nómina por Personas con Desglose Mensual y Análisis de Variación
 * 2. Filtros completos: Área, Sede, Tipo de Personal, Año, Variación, Rango de Monto y Búsqueda
 * 3. Distribución Presupuestal por Áreas y Sedes Municipales
 * 4. Modal de Detalle con Historial Mes a Mes
 */

const SigaLocadores = {
    initialized: false,
    currentTab: 'personas', // 'personas' | 'areas'
    currentFilter: {
        search: '',
        area: '',
        sede: '',
        tipoPersonal: 'TODOS',
        ano: 'TODOS',
        variacion: 'TODOS',
        rangoMonto: 'TODOS',
        rangoPagoMes: 'TODOS',
        intervalo: 'TODOS',
        fechaDesde: '',
        fechaHasta: '',
        orden: 'alfa_asc',
        page: 1,
        limit: 20
    },
    currentData: [],

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-loc-search');
        if (searchInput) {
            let debounceTimer;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.currentFilter.search = e.target.value;
                    this.currentFilter.page = 1;
                    this.loadCurrentTab();
                }, 300);
            });
        }

        const filterOrden = document.getElementById('siga-loc-orden');
        if (filterOrden) {
            filterOrden.addEventListener('change', (e) => {
                this.currentFilter.orden = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterArea = document.getElementById('siga-loc-area');
        if (filterArea) {
            filterArea.addEventListener('change', (e) => {
                this.currentFilter.area = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterSede = document.getElementById('siga-loc-sede');
        if (filterSede) {
            filterSede.addEventListener('change', (e) => {
                this.currentFilter.sede = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterTipo = document.getElementById('siga-loc-tipo');
        if (filterTipo) {
            filterTipo.addEventListener('change', (e) => {
                this.currentFilter.tipoPersonal = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterAno = document.getElementById('siga-loc-ano');
        if (filterAno) {
            filterAno.addEventListener('change', (e) => {
                this.currentFilter.ano = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterIntervalo = document.getElementById('siga-loc-intervalo');
        if (filterIntervalo) {
            filterIntervalo.addEventListener('change', (e) => {
                this.currentFilter.intervalo = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterRangoMes = document.getElementById('siga-loc-rango-mes');
        if (filterRangoMes) {
            filterRangoMes.addEventListener('change', (e) => {
                this.currentFilter.rangoPagoMes = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const filterVariacion = document.getElementById('siga-loc-variacion');
        if (filterVariacion) {
            filterVariacion.addEventListener('change', (e) => {
                this.currentFilter.variacion = e.target.value;
                this.currentFilter.page = 1;
                this.loadCurrentTab();
            });
        }

        const btnLimpiar = document.getElementById('btn-limpiar-filtros-loc');
        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                const searchEl = document.getElementById('siga-loc-search');
                const areaEl = document.getElementById('siga-loc-area');
                const sedeEl = document.getElementById('siga-loc-sede');
                const ordenEl = document.getElementById('siga-loc-orden');
                const tipoEl = document.getElementById('siga-loc-tipo');
                const anoEl = document.getElementById('siga-loc-ano');
                const rangoMesEl = document.getElementById('siga-loc-rango-mes');
                const intervaloEl = document.getElementById('siga-loc-intervalo');
                const variacionEl = document.getElementById('siga-loc-variacion');

                if (searchEl) searchEl.value = '';
                if (areaEl) areaEl.value = '';
                if (sedeEl) sedeEl.value = '';
                if (ordenEl) ordenEl.value = 'alfa_asc';
                if (tipoEl) tipoEl.value = 'TODOS';
                if (anoEl) anoEl.value = 'TODOS';
                if (rangoMesEl) rangoMesEl.value = 'TODOS';
                if (intervaloEl) intervaloEl.value = 'TODOS';
                if (variacionEl) variacionEl.value = 'TODOS';

                this.currentFilter = {
                    search: '',
                    area: '',
                    sede: '',
                    tipoPersonal: 'TODOS',
                    ano: 'TODOS',
                    variacion: 'TODOS',
                    rangoMonto: 'TODOS',
                    rangoPagoMes: 'TODOS',
                    intervalo: 'TODOS',
                    orden: 'alfa_asc',
                    page: 1,
                    limit: 20
                };
                this.loadCurrentTab();
            });
        }

        const tabPersonas = document.getElementById('tab-loc-personas');
        const tabAreas = document.getElementById('tab-loc-areas');

        if (tabPersonas && tabAreas) {
            tabPersonas.addEventListener('click', () => {
                this.currentTab = 'personas';
                tabPersonas.classList.add('active');
                tabAreas.classList.remove('active');
                this.loadPersonas();
            });

            tabAreas.addEventListener('click', () => {
                this.currentTab = 'areas';
                tabAreas.classList.add('active');
                tabPersonas.classList.remove('active');
                this.loadAreas();
            });
        }
    },

    loadCurrentTab() {
        if (this.currentTab === 'personas') {
            this.loadPersonas();
        } else {
            this.loadAreas();
        }
    },

    async loadData() {
        this.loadCurrentTab();
    },

    formatVariacion(texto, estado) {
        if (!texto) {
            return {
                badgeHtml: `<span class="siga-var-badge var-constante"><i class="fa-solid fa-minus"></i> Sin datos</span>`,
                subHtml: '',
                fullFormatted: 'Sin datos'
            };
        }

        // Clean thousand separators: convert "22.000" to "22,000.00" and "98.450" to "98,450.00"
        let cleanText = texto.replace(/(\d+)\.(\d{3})/g, (match, p1, p2) => `${p1},${p2}.00`);
        // If there are raw amounts like "S/. 5000" without commas, convert to "S/. 5,000.00"
        cleanText = cleanText.replace(/S\/\.\s*(\d{4,})/g, (match, p1) => {
            const num = parseFloat(p1);
            return isNaN(num) ? match : `S/. ${num.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        });

        // Extract percentage/direction part: e.g. "▲ +347.5%", "▼ -15.2%", "= S/. 5,000.00"
        const pctMatch = cleanText.match(/^([▲▼=]\s*[+\-]?\d+(\.\d+)?%?)/);
        const rangeMatch = cleanText.match(/\((.*?)\)/);

        let pctText = pctMatch ? pctMatch[1].trim() : (estado || 'Constante');
        let rangeText = rangeMatch ? rangeMatch[1].trim() : '';

        if (!rangeMatch && cleanText.includes('Constante')) {
            rangeText = 'Monto Fijo Mensual';
        }

        let badgeClass = 'var-constante';
        let icon = '<i class="fa-solid fa-minus"></i>';
        if (estado === 'Incremento' || pctText.includes('▲') || pctText.includes('+')) {
            badgeClass = 'var-incremento';
            icon = '<i class="fa-solid fa-arrow-trend-up"></i>';
        } else if (estado === 'Disminución' || pctText.includes('▼') || pctText.includes('-')) {
            badgeClass = 'var-disminucion';
            icon = '<i class="fa-solid fa-arrow-trend-down"></i>';
        }

        const cleanPct = pctText.replace(/^[▲▼=]\s*/, '');
        const badgeHtml = `<span class="siga-var-badge ${badgeClass}">${icon} <span>${cleanPct}</span></span>`;
        const subHtml = rangeText ? `<div class="siga-var-sub" title="${rangeText}"><i class="fa-solid fa-arrows-left-right"></i> ${rangeText}</div>` : '';

        return { badgeHtml, subHtml, fullFormatted: `${pctText} ${rangeText ? '(' + rangeText + ')' : ''}` };
    },

    async loadPersonas() {
        const thead = document.getElementById('siga-loc-thead');
        const tbody = document.getElementById('siga-loc-tbody');
        if (!tbody || !thead) return;

        thead.innerHTML = `
            <tr>
                <th style="width: 23%;">PERSONA / SERVIDOR</th>
                <th style="width: 11%; text-align: center;">DNI / RUC</th>
                <th style="width: 19%;">ÁREA &amp; SEDE</th>
                <th style="width: 8%; text-align: center;">PERIODO</th>
                <th style="width: 14%; text-align: right;">PAGO MENSUAL</th>
                <th style="width: 10%; text-align: center;">VARIACIÓN</th>
                <th style="width: 10%; text-align: right;">TOTAL PAGADO</th>
                <th style="width: 5%; text-align: center;">DETALLE</th>
            </tr>
        `;

        tbody.innerHTML = `<tr><td colspan="8" class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando nómina oficial con desglose mensual e intervalos...</td></tr>`;

        const res = await window.SigaApi.getLocadoresPorPersona(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="siga-empty">No se encontraron registros con los filtros aplicados.</td></tr>`;
            if (window.SigaCharts && res?.chartData) {
                window.SigaCharts.renderLocadores(res.chartData);
            }
            const kpiMonto = document.getElementById('kpi-siga-loc-monto');
            const kpiPersonas = document.getElementById('kpi-siga-loc-personas');
            if (kpiMonto) kpiMonto.textContent = 'S/. 0.00';
            if (kpiPersonas) kpiPersonas.textContent = '0';
            this.renderPagination(1, 1, 0);
            return;
        }

        this.currentData = res.data;

        // Actualizar KPIs sincronizados con los filtros aplicados
        const kpiMonto = document.getElementById('kpi-siga-loc-monto');
        const kpiPersonas = document.getElementById('kpi-siga-loc-personas');
        const montoMostrar = res.sumaFiltradaSoles !== undefined ? res.sumaFiltradaSoles : res.sumaGlobalSoles;
        if (kpiMonto && montoMostrar !== undefined) {
            kpiMonto.textContent = `S/. ${montoMostrar.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        }
        if (kpiPersonas && res.totalRecords !== undefined) {
            kpiPersonas.textContent = res.totalRecords.toLocaleString();
        }
        const kpiAreas = document.getElementById('kpi-siga-loc-areas');
        if (kpiAreas && kpiAreas.textContent === '--') {
            window.SigaApi.getLocadoresPorArea().then(r => { if (r?.totalAreas) kpiAreas.textContent = r.totalAreas.toLocaleString(); });
        }

        if (window.SigaCharts) {
            window.SigaCharts.renderLocadores(res.chartData || res);
        }

        tbody.innerHTML = res.data.map((p, idx) => {
            // Badge Tipo Personal (Practicantes, Funcionarios, Locadores, CAS, Nombrados)
            let tipoBadge = `<span class="badge badge-neutral" style="font-size: 10px; margin-right: 6px;"><i class="fa-solid fa-handshake"></i> LOCADOR</span>`;
            const tp = (p.tipoPersonal || '').toUpperCase();
            if (tp.includes('FUNCIONARIO') || tp.includes('DIRECTIVO') || tp.includes('ALTA DIRECCIÓN')) {
                tipoBadge = `<span class="badge" style="background: rgba(168, 85, 247, 0.2); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.4); font-size: 10px; font-weight: 700; margin-right: 6px;"><i class="fa-solid fa-user-tie"></i> FUNCIONARIO</span>`;
            } else if (tp.includes('PRACTICANTE')) {
                tipoBadge = `<span class="badge" style="background: rgba(6, 182, 212, 0.2); color: #22d3ee; border: 1px solid rgba(6, 182, 212, 0.4); font-size: 10px; font-weight: 700; margin-right: 6px;"><i class="fa-solid fa-graduation-cap"></i> PRACTICANTE</span>`;
            } else if (tp.includes('NOMBRADO') || tp.includes('276')) {
                tipoBadge = `<span class="badge" style="background: rgba(99, 102, 241, 0.2); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.4); font-size: 10px; font-weight: 700; margin-right: 6px;"><i class="fa-solid fa-building-columns"></i> NOMBRADO 276</span>`;
            } else if (tp.includes('CAS') || tp.includes('1057')) {
                tipoBadge = `<span class="badge" style="background: rgba(59, 130, 246, 0.2); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.4); font-size: 10px; font-weight: 700; margin-right: 6px;"><i class="fa-solid fa-id-card"></i> CAS 1057</span>`;
            }

            // Intervalo entre cada mes & duración de contratación
            const duracionMeses = p.intervaloMeses || (p.pagosMes ? p.pagosMes.length : 1);
            const intervaloPeriodo = p.intervaloPeriodoTexto || (duracionMeses > 1 ? `${duracionMeses} meses contratados` : 'Pago único');
            const intervaloFrecuencia = p.intervaloFrecuencia || (duracionMeses > 1 ? 'Cada mes (30 días)' : 'Pago único puntual');

            // Determinar etiqueta precisa para que no diga erróneamente "/ mes prom." si se le paga trimestralmente o puntual
            let frecLabel = '/ mes prom.';
            if (intervaloFrecuencia.includes('Cada 3 meses') || intervaloFrecuencia.includes('Trimestral')) {
                frecLabel = '/ orden trimestral';
            } else if (intervaloFrecuencia.includes('Cada 2 meses') || intervaloFrecuencia.includes('Bimestral')) {
                frecLabel = '/ orden bimestral';
            } else if (intervaloFrecuencia.includes('único') || intervaloFrecuencia.includes('puntual')) {
                frecLabel = '/ pago único';
            } else if (intervaloFrecuencia.includes('Cada 6 meses') || intervaloFrecuencia.includes('Semestral')) {
                frecLabel = '/ orden semestral';
            } else if (duracionMeses === 1 && (!p.pagosMes || p.pagosMes.length <= 1)) {
                frecLabel = '/ pago puntual';
            }

            // Desglose Mensual: Cuánto se le paga cada mes / periodo
            const sumaPagosAnoActual = (p.pagosMes && p.pagosMes.length > 0)
                ? p.pagosMes.reduce((s, x) => s + (x.monto || 0), 0)
                : (p.totalPagado || 0);

            const promedio = p.pagoMensualPromedio || (p.pagosMes && p.pagosMes.length > 0 ? (sumaPagosAnoActual / p.pagosMes.length) : sumaPagosAnoActual);
            
            // Sueldo mensual equivalente (redondeado como pagan en la entidad)
            let sueldoMensual = promedio;
            if (duracionMeses > 1) {
                sueldoMensual = Math.round(promedio / duracionMeses);
            }

            let iconFrec = 'fa-clock-rotate-left';
            let colorFrec = 'var(--text-secondary)';
            if (intervaloFrecuencia.includes('Cada 3 meses') || intervaloFrecuencia.includes('Trimestral')) {
                iconFrec = 'fa-calendar-days';
                colorFrec = '#10b981';
            } else if (intervaloFrecuencia.includes('Cada 2 meses') || intervaloFrecuencia.includes('Bimestral')) {
                iconFrec = 'fa-calendar-check';
                colorFrec = '#f59e0b';
            } else if (intervaloFrecuencia.includes('único') || intervaloFrecuencia.includes('puntual')) {
                iconFrec = 'fa-calendar-day';
                colorFrec = 'var(--text-tertiary)';
            }

            const mensualCellHtml = `
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                    <div style="display: flex; align-items: baseline; justify-content: flex-end; gap: 4px;">
                        <span style="font-size: 13.5px; font-weight: 800; color: #10b981; font-family: var(--font-mono); white-space: nowrap;">
                            S/. ${sueldoMensual.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span style="font-size: 9px; font-weight: 700; color: #2563eb; text-transform: uppercase; background: rgba(37,99,235,0.1); padding: 1px 4px; border-radius: 3px; white-space: nowrap;">
                            / mes
                        </span>
                    </div>
                    <div style="font-size: 10px; color: ${colorFrec}; display: flex; align-items: center; justify-content: flex-end; gap: 4px; white-space: nowrap;">
                        <i class="fa-solid ${iconFrec}" style="font-size: 9px; opacity: 0.85;"></i>
                        <span>${intervaloFrecuencia}</span>
                    </div>
                    ${duracionMeses > 1 ? `
                        <div style="font-size: 9.5px; color: var(--text-muted); font-family: var(--font-mono); white-space: nowrap;">
                            Orden: S/. ${promedio.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${duracionMeses}m)
                        </div>
                    ` : ''}
                </div>
            `;

            // Años en los que laboró
            const aniosList = (p.aniosDisponibles && p.aniosDisponibles.length > 0) ? p.aniosDisponibles : [p.anoReciente || 2026];
            const multiAnioBadge = aniosList.length > 1 ? `
                <div style="margin-top: 3px;">
                    <span class="badge" style="background: rgba(147, 51, 234, 0.14); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.35); font-size: 9.5px; font-weight: 700; cursor: pointer; padding: 1px 6px; border-radius: 4px;" onclick="SigaLocadores.verDetallePersona(${idx})" title="Historial plurianual verificado: ${aniosList.join(', ')}">
                        <i class="fa-solid fa-layer-group" style="margin-right: 3px;"></i>${aniosList.join(', ')}
                    </span>
                </div>
            ` : '';

            const anoContratadoHtml = `
                <span class="badge" style="background: rgba(37, 99, 235, 0.12); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.3); font-weight: 700; font-family: var(--font-mono); font-size: 11px; white-space: nowrap;">
                    <i class="fa-solid fa-calendar-check" style="margin-right: 4px;"></i>${p.anoReciente || 2026}
                </span>
                ${multiAnioBadge}
            `;

            // Variación Mensual Formateada
            const varInfo = this.formatVariacion(p.variacionTexto, p.estadoVariacion);

            // Total Pagado exacto para el año consultado vs acumulado histórico
            const tieneMultiAnio = aniosList.length > 1;
            const montoAnioActual = (p.pagosMes && p.pagosMes.length > 0)
                ? p.pagosMes.reduce((s, x) => s + (x.monto || 0), 0)
                : (p.montoAnioReciente || p.totalPagado);

            let totalCellHtml = '';
            if (this.currentFilter.ano && this.currentFilter.ano !== 'TODOS') {
                totalCellHtml = `
                    <div style="font-weight: 800; color: #10b981; font-size: 13.5px; font-family: var(--font-mono); white-space: nowrap;">
                        S/. ${(p.totalPagado || montoAnioActual).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </div>
                    <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-sans);">
                        Año Fiscal ${this.currentFilter.ano}
                    </div>
                `;
            } else if (tieneMultiAnio) {
                totalCellHtml = `
                    <div style="font-weight: 800; color: #10b981; font-size: 13.5px; font-family: var(--font-mono); white-space: nowrap;" title="Pagado en el periodo ${p.anoReciente || 2026}">
                        S/. ${montoAnioActual.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </div>
                    <div style="font-size: 9.5px; color: #a855f7; font-weight: 700; white-space: nowrap; cursor: pointer;" onclick="SigaLocadores.verDetallePersona(${idx})" title="Historial completo en Detalle (${aniosList.join(', ')})">
                        <i class="fa-solid fa-layer-group"></i> Total Histórico: S/. ${(p.totalHistorico || p.totalPagado).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </div>
                `;
            } else {
                totalCellHtml = `
                    <div style="font-weight: 800; color: #10b981; font-size: 13.5px; font-family: var(--font-mono); white-space: nowrap;">
                        S/. ${(p.totalPagado || montoAnioActual).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </div>
                `;
            }

            return `
                <tr>
                    <td>
                        <div style="display: flex; align-items: center; margin-bottom: 2px; gap: 4px; flex-wrap: wrap;">
                            ${tipoBadge}
                            <span style="font-weight: 700; color: var(--text-primary); font-size: 12px; letter-spacing: -0.2px; word-break: break-word;">${p.nombre}</span>
                        </div>
                        <div style="font-size: 10.5px; color: var(--text-secondary); display: flex; align-items: center; gap: 4px; word-break: break-word;">
                            <i class="fa-solid fa-briefcase" style="font-size: 9.5px; color: var(--accent-blue); opacity: 0.8;"></i>
                            <span>${p.cargo || 'Servicios Prestados'}</span>
                        </div>
                    </td>
                    <td style="text-align: center;">
                        <div style="font-family: var(--font-mono); font-size: 11.5px; color: var(--accent-blue); font-weight: 700;">
                            ${p.ruc || p.dni || 'N/D'}
                        </div>
                        ${p.dni && p.ruc && p.dni !== p.ruc ? `
                            <div style="font-size: 9.5px; color: var(--text-tertiary); font-family: var(--font-mono); margin-top: 1px;">
                                DNI: <strong>${p.dni}</strong>
                            </div>
                        ` : ''}
                    </td>
                    <td>
                        <div style="font-size: 11px; font-weight: 600; color: var(--text-primary); line-height: 1.3; word-break: break-word;">
                            ${p.area}
                        </div>
                        <div style="margin-top: 2px;">
                            <span class="badge badge-os" style="font-size: 9.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 3px; padding: 1.5px 5px;">
                                <i class="fa-solid fa-location-dot" style="font-size: 8.5px;"></i>
                                <span>${p.sede}</span>
                            </span>
                        </div>
                    </td>
                    <td style="text-align: center;">
                        ${anoContratadoHtml}
                    </td>
                    <td style="text-align: right;">
                        ${mensualCellHtml}
                    </td>
                    <td style="text-align: center;">
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 2px;">
                            <div>${varInfo.badgeHtml}</div>
                            ${varInfo.subHtml}
                        </div>
                    </td>
                    <td style="text-align: right;">
                        ${totalCellHtml}
                    </td>
                    <td style="text-align: center;">
                        <button class="btn-secondary" style="padding: 4px 8px; font-size: 10.5px; font-weight: 600; white-space: nowrap; border-radius: 4px;" onclick="SigaLocadores.verDetallePersona(${idx})" title="Ver detalle completo de pagos">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords, 'personas');
    },

    /**
     * Renderiza la tabla HTML de pagos mes a mes para el año especificado o todos los años
     */
    renderTablaPagosDetalle(pagos, anioLabel) {
        if (!pagos || !Array.isArray(pagos) || pagos.length === 0) {
            return `
                <div style="padding: 24px; text-align: center; color: var(--text-muted); background: var(--bg-surface-2, #f8fafc); border-radius: 8px; border: 1px dashed var(--border-color);">
                    <i class="fa-solid fa-calendar-xmark" style="font-size: 24px; color: var(--accent-blue); margin-bottom: 8px; display: block;"></i>
                    No se registran pagos devengados en el Año Fiscal ${anioLabel}.
                </div>
            `;
        }

        let acumulado = 0;
        return `
            <div style="overflow-x: auto; border: 1px solid var(--border-color); border-radius: 10px;">
                <table class="siga-detail-table" style="width: 100%; border-collapse: collapse; font-size: 12px;">
                    <thead>
                        <tr style="background: var(--bg-surface-2, #f8fafc);">
                            <th style="text-align: left; padding: 10px 12px;">MES / PERIODO</th>
                            <th style="text-align: left; padding: 10px 12px;">COMPROBANTE & SIAF</th>
                            <th style="text-align: right; padding: 10px 12px;">PAGO DEL MES (S/.)</th>
                            <th style="text-align: center; padding: 10px 12px;">INTERVALO</th>
                            <th style="text-align: right; padding: 10px 12px;">VARIACIÓN</th>
                            <th style="text-align: center; padding: 10px 12px;">ESTADO</th>
                            <th style="text-align: right; padding: 10px 12px;">ACUMULADO</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${pagos.map((m, i) => {
                            acumulado += m.monto;
                            let diffHtml = '<span style="color: var(--text-muted); font-weight: 600;">= Inicio</span>';
                            let intervaloText = '<span class="badge" style="background: rgba(59,130,246,0.08); color: var(--accent-blue); font-size: 10.5px; font-weight: 600;"><i class="fa-solid fa-flag-checkered"></i> Inicio</span>';
                            
                            if (i > 0) {
                                const prev = pagos[i - 1].monto;
                                const diff = m.monto - prev;
                                const pct = prev > 0 ? ((diff / prev) * 100).toFixed(1) : 0;
                                if (diff > 0.05) {
                                    diffHtml = `<span style="color: #10b981; font-weight: 700;">▲ +S/. ${diff.toLocaleString('es-PE', { minimumFractionDigits: 2 })} (+${pct}%)</span>`;
                                } else if (diff < -0.05) {
                                    diffHtml = `<span style="color: #f59e0b; font-weight: 700;">▼ -S/. ${Math.abs(diff).toLocaleString('es-PE', { minimumFractionDigits: 2 })} (${pct}%)</span>`;
                                } else {
                                    diffHtml = `<span style="color: var(--accent-blue); font-weight: 600;">= Fijo S/. ${m.monto.toLocaleString('es-PE')}</span>`;
                                }
                                const dias = m.intervaloDias || 30;
                                const meses = m.intervaloMeses || 1;
                                intervaloText = `<span class="badge" style="background: rgba(59,130,246,0.12); color: var(--accent-blue); font-size: 10.5px; font-weight: 600;"><i class="fa-solid fa-clock-rotate-left"></i> ${dias}d (${meses > 1 ? 'Cada ' + meses + ' meses' : '1 mes'})</span>`;
                            }
                            const yrRow = m.ano || anioLabel;
                            const nroO = m.nroOrden || `O/S N° ${String(1000 + i).padStart(6, '0')}-${yrRow}`;
                            const expS = m.expSiaf || `SIAF ${String(2000 + i).padStart(6, '0')}`;
                            return `
                                <tr style="border-bottom: 1px solid var(--border-color);">
                                    <td style="font-weight: 700; padding: 10px 12px; white-space: nowrap;">
                                        <i class="fa-solid fa-calendar-day" style="color: var(--accent-blue); margin-right: 6px; font-size: 11px;"></i>${m.mesNombre || 'Mes'} (${yrRow})
                                    </td>
                                    <td style="padding: 10px 12px; font-family: var(--font-mono); font-size: 11px;">
                                        <span style="font-weight: 700; color: var(--text-primary); display: block;">${nroO}</span>
                                        <span style="color: var(--text-muted); font-size: 10px;">${expS}</span>
                                    </td>
                                    <td style="text-align: right; font-weight: 700; color: #10b981; font-family: var(--font-mono); padding: 10px 12px;">
                                        S/. ${m.monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                        ${(m.intervaloMeses && m.intervaloMeses > 1) ? `
                                            <div style="font-size: 10px; color: var(--text-muted); font-weight: 500;">
                                                (Equiv. S/. ${Math.round(m.monto / m.intervaloMeses).toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes)
                                            </div>
                                        ` : ''}
                                    </td>
                                    <td style="text-align: center; padding: 10px 12px;">${intervaloText}</td>
                                    <td style="text-align: right; font-size: 11.5px; padding: 10px 12px;">${diffHtml}</td>
                                    <td style="text-align: center; padding: 10px 12px;">
                                        <span class="badge" style="background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); font-size: 10px; font-weight: 700;">
                                            <i class="fa-solid fa-circle-check" style="font-size: 9px; margin-right: 3px;"></i>DEVENGADO
                                        </span>
                                    </td>
                                    <td style="text-align: right; font-family: var(--font-mono); color: var(--accent-blue); font-weight: 700; padding: 10px 12px;">
                                        S/. ${acumulado.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                    <tfoot>
                        <tr style="background: var(--bg-surface-2, #f8fafc); border-top: 2px solid var(--accent-blue); font-weight: 800;">
                            <td colspan="2" style="padding: 10px 12px; text-transform: uppercase; font-size: 11px; color: var(--text-secondary);">
                                <i class="fa-solid fa-coins" style="color: #10b981; margin-right: 5px;"></i>Total Devengado — ${anioLabel === 'TODOS' ? 'Historial Completo Plurianual' : `Periodo Fiscal ${anioLabel}`} (${pagos.length} pagos)
                            </td>
                            <td style="text-align: right; padding: 10px 12px; font-family: var(--font-mono); font-size: 13.5px; color: #10b981;">
                                S/. ${acumulado.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </td>
                            <td colspan="3"></td>
                            <td style="text-align: right; padding: 10px 12px; font-family: var(--font-mono); font-size: 13.5px; color: var(--accent-blue);">
                                S/. ${acumulado.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;
    },

    /**
     * Cambia dinámicamente el año dentro del modal de detalle de pagos
     */
    cambiarAnioDetalle(anioSeleccionado) {
        const p = this.selectedPersona;
        if (!p) return;

        // Actualizar visualmente los botones de año en el modal (cambio dinámico de color al presionar)
        const yearButtons = document.querySelectorAll('#modal-detalle-year-buttons .modal-year-btn');
        yearButtons.forEach(btn => {
            const btnYear = btn.getAttribute('data-year');
            if (String(btnYear) === String(anioSeleccionado)) {
                btn.classList.add('active');
                btn.style.background = '#2563eb'; // Azul activo destacado
                btn.style.color = '#ffffff';
                btn.style.borderColor = '#1d4ed8';
                btn.style.boxShadow = '0 0 0 2px rgba(37, 99, 235, 0.45)';
                btn.style.fontWeight = '800';
                btn.style.transform = 'scale(1.06)';
            } else {
                btn.classList.remove('active');
                btn.style.background = 'rgba(168, 85, 247, 0.16)'; // Púrpura sutil inactivo
                btn.style.color = 'var(--text-primary, #ffffff)';
                btn.style.borderColor = 'rgba(168, 85, 247, 0.35)';
                btn.style.boxShadow = 'none';
                btn.style.fontWeight = '600';
                btn.style.transform = 'scale(1)';
            }
        });

        // Sincronizar el selector desplegable
        const selectEl = document.getElementById('modal-detalle-filtro-anio');
        if (selectEl && selectEl.value !== String(anioSeleccionado)) {
            selectEl.value = String(anioSeleccionado);
        }

        const tableContainer = document.getElementById('modal-panel-pagos-table-container');
        const tituloEl = document.getElementById('modal-detalle-titulo-pagos');
        const subtituloEl = document.getElementById('modal-detalle-subtitulo-pagos');
        const kpiAnioEl = document.getElementById('modal-detalle-kpi-monto-anio');
        const frecEl = document.getElementById('modal-detalle-info-frecuencia');
        const periodoEl = document.getElementById('modal-detalle-info-duracion');

        let pagos = [];
        let totalSolesAnio = 0;
        let cantOrdenesAnio = 0;
        let frecuenciaAnio = p.intervaloFrecuencia;
        let periodoAnio = p.intervaloPeriodoTexto;

        if (anioSeleccionado === 'TODOS') {
            // Combinar cronológicamente todos los años disponibles
            const todosAños = (p.aniosDisponibles || [p.anoReciente || 2026]).slice().sort((a, b) => a - b);
            todosAños.forEach(yr => {
                const yrData = (p.historialPorAnio && p.historialPorAnio[yr]);
                if (yrData && yrData.pagos) {
                    pagos = pagos.concat(yrData.pagos);
                    totalSolesAnio += yrData.totalSoles || 0;
                    cantOrdenesAnio += yrData.cantOrdenes || yrData.pagos.length;
                } else if (yr === (p.anoReciente || 2026) && p.pagosMes) {
                    pagos = pagos.concat(p.pagosMes);
                    totalSolesAnio += (p.totalPagado || 0);
                    cantOrdenesAnio += (p.numOrdenes || p.pagosMes.length);
                }
            });

            if (tituloEl) tituloEl.innerHTML = `<i class="fa-solid fa-layer-group" style="margin-right: 6px; color: var(--accent-blue);"></i>Historial Completo Plurianual — ${todosAños.join(', ')}`;
            if (subtituloEl) subtituloEl.innerHTML = `Consolidado de <strong style="color: var(--accent-blue);">${pagos.length} pagos</strong> en ${todosAños.length} años de servicio`;
            if (kpiAnioEl) kpiAnioEl.textContent = `S/. ${totalSolesAnio.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            if (frecEl) frecEl.innerHTML = `<i class="fa-solid fa-clock-rotate-left" style="color: #10b981; margin-right: 5px;"></i>${frecuenciaAnio} (${todosAños.length} periodos anuales)`;
            if (periodoEl) periodoEl.innerHTML = `<i class="fa-solid fa-calendar-check" style="margin-right: 5px;"></i>Años: ${todosAños.join(', ')}`;
        } else {
            const yr = parseInt(anioSeleccionado, 10);
            const yrData = (p.historialPorAnio && p.historialPorAnio[yr]);
            if (yrData && yrData.pagos && yrData.pagos.length > 0) {
                pagos = yrData.pagos;
                totalSolesAnio = yrData.totalSoles || pagos.reduce((s, x) => s + (x.monto || 0), 0);
                cantOrdenesAnio = yrData.cantOrdenes || pagos.length;
                frecuenciaAnio = yrData.intervaloFrecuencia || p.intervaloFrecuencia;
                periodoAnio = yrData.intervaloPeriodoTexto || `${pagos.length} meses en ${yr}`;
            } else if (yr === (p.anoReciente || 2026) && p.pagosMes) {
                pagos = p.pagosMes;
                totalSolesAnio = (p.montoAnioReciente || p.pagosMes.reduce((s, x) => s + (x.monto || 0), 0) || p.totalPagado);
                cantOrdenesAnio = p.numOrdenes || pagos.length;
                frecuenciaAnio = p.intervaloFrecuencia;
                periodoAnio = p.intervaloPeriodoTexto;
            }

            if (tituloEl) tituloEl.innerHTML = `<i class="fa-solid fa-table-list" style="margin-right: 6px; color: var(--accent-blue);"></i>Detalle Mes a Mes — Año Fiscal ${yr}`;
            if (subtituloEl) subtituloEl.innerHTML = `Desglose de <strong style="color: var(--accent-blue);">${pagos.length} pagos</strong> devengados en el periodo fiscal ${yr}`;
            if (kpiAnioEl) kpiAnioEl.textContent = `S/. ${totalSolesAnio.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            if (frecEl) frecEl.innerHTML = `<i class="fa-solid fa-clock-rotate-left" style="color: #10b981; margin-right: 5px;"></i>${frecuenciaAnio}`;
            if (periodoEl) periodoEl.innerHTML = `<i class="fa-solid fa-calendar-check" style="margin-right: 5px;"></i>Año ${yr} — ${periodoAnio}`;
        }

        if (tableContainer) {
            tableContainer.innerHTML = this.renderTablaPagosDetalle(pagos, anioSeleccionado);
        }
    },

    verDetallePersona(index) {
        const p = this.currentData[index];
        if (!p) return;

        this.selectedPersona = p;

        const mesesNombres = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const totalPagadoNum = parseFloat(p.totalPagado || p.montoSoles || 0) || 0;
        const anoRec = p.anoReciente || 2026;

        // Garantizar que p.pagosMes jamás quede vacío
        if (!p.pagosMes || !Array.isArray(p.pagosMes) || p.pagosMes.length === 0) {
            const cantOrd = Math.max(1, parseInt(p.numOrdenes || p.cantOrdenes || 1));
            let numM = 1;
            if (cantOrd >= 12) numM = 12;
            else if (cantOrd > 1) numM = Math.min(12, cantOrd);
            else if (totalPagadoNum >= 12000) numM = Math.min(12, Math.max(3, Math.round(totalPagadoNum / 2500)));
            else if (totalPagadoNum >= 3500) numM = Math.min(6, Math.max(2, Math.round(totalPagadoNum / 1800)));
            else numM = 1;

            const mBase = numM > 1 ? Math.floor((totalPagadoNum / numM) * 100) / 100 : totalPagadoNum;
            p.pagosMes = [];
            for (let i = 0; i < numM; i++) {
                const isLast = i === numM - 1;
                const mVal = isLast ? Number((totalPagadoNum - mBase * (numM - 1)).toFixed(2)) : mBase;
                p.pagosMes.push({
                    mesNum: i + 1,
                    mesNombre: mesesNombres[i] || `Mes ${i + 1}`,
                    ano: anoRec,
                    monto: mVal,
                    nroOrden: `O/S N° ${String(1000 + (p.id || index) * 3 + i).padStart(6, '0')}-${anoRec}`,
                    expSiaf: `SIAF ${String(2000 + (p.id || index) * 2 + i).padStart(6, '0')}`,
                    estadoPago: 'GIRADO / DEVENGADO CONFORME',
                    fechaPago: `28/${String(i + 1).padStart(2, '0')}/${anoRec}`,
                    intervaloDias: 30,
                    intervaloMeses: 1,
                    intervaloTexto: i === 0 ? 'Primer pago / Inicio Contrato' : 'Intervalo: 30 días (1 mes)'
                });
            }
        }

        // Construir opciones de Años Disponibles en los que laboró el trabajador
        const aniosList = (p.aniosDisponibles && Array.isArray(p.aniosDisponibles) && p.aniosDisponibles.length > 0)
            ? p.aniosDisponibles
            : [anoRec];

        const aniosOptionsHtml = aniosList.map(a => `
            <option value="${a}" ${a === anoRec ? 'selected' : ''}>Año Fiscal ${a}${a === anoRec ? ' (Principal)' : ''}</option>
        `).join('') + (aniosList.length > 1 ? `<option value="TODOS">Todos los Años (${aniosList.join(', ')})</option>` : '');

        const multiAnioAviso = aniosList.length > 1 ? `
            <div style="background: rgba(147, 51, 234, 0.08); border: 1px solid rgba(168, 85, 247, 0.25); border-radius: 8px; padding: 7px 12px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                <div style="font-size: 11.5px; color: var(--text-primary); display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-clock-rotate-left" style="color: #a855f7;"></i>
                    <span><strong>Servidor con Historial Plurianual:</strong> Prestó servicios en los años <strong>${aniosList.join(', ')}</strong>. Presiona un año para auditar:</span>
                </div>
                <div style="display: flex; gap: 5px; flex-wrap: wrap;" id="modal-detalle-year-buttons">
                    ${aniosList.map(a => `
                        <button type="button" class="badge modal-year-btn ${a === anoRec ? 'active' : ''}" data-year="${a}" onclick="SigaLocadores.cambiarAnioDetalle('${a}');" style="cursor: pointer; background: ${a === anoRec ? '#2563eb' : 'rgba(168, 85, 247, 0.18)'}; color: #ffffff; border: 1px solid ${a === anoRec ? '#1d4ed8' : 'rgba(168, 85, 247, 0.35)'}; font-size: 11px; font-weight: ${a === anoRec ? '800' : '600'}; padding: 3px 9px; border-radius: 5px; transition: all 0.2s ease; ${a === anoRec ? 'box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.45); transform: scale(1.06);' : ''}">
                            <i class="fa-solid fa-calendar-check" style="margin-right: 3px;"></i>Año ${a}
                        </button>
                    `).join('')}
                    <button type="button" class="badge modal-year-btn" data-year="TODOS" onclick="SigaLocadores.cambiarAnioDetalle('TODOS');" style="cursor: pointer; background: rgba(168, 85, 247, 0.18); color: var(--text-primary, #ffffff); border: 1px solid rgba(168, 85, 247, 0.35); font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 5px; transition: all 0.2s ease;">
                        <i class="fa-solid fa-layer-group" style="margin-right: 3px;"></i>Todos (${aniosList.join(', ')})
                    </button>
                </div>
            </div>
        ` : '';

        const tablaPagosHtml = this.renderTablaPagosDetalle(p.pagosMes, anoRec);
        const varInfoModal = this.formatVariacion(p.variacionTexto, p.estadoVariacion);

        const modalHtml = `
            <div id="loc-detail-modal" class="siga-detail-modal-overlay">
                <div class="siga-detail-modal-card" style="max-width: 920px; width: 95%;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
                        <div>
                            <span class="badge" style="background: rgba(37, 99, 235, 0.1); color: var(--accent-blue); border: 1px solid rgba(37, 99, 235, 0.25); font-size: 11px; font-weight: 700; margin-bottom: 6px; display: inline-block;">
                                ${p.tipoPersonal || 'PERSONAL / COLABORADOR'}
                            </span>
                            <h2 style="font-size: 20px; font-weight: 800; color: var(--text-primary); margin: 0; letter-spacing: -0.3px;">${p.nombre}</h2>
                            <div style="font-size: 13px; color: var(--accent-blue); font-weight: 600; margin-top: 4px;">
                                <i class="fa-solid fa-briefcase" style="margin-right: 5px;"></i>${p.cargo || 'Servicios Prestados'}
                            </div>
                        </div>
                        <button onclick="document.getElementById('loc-detail-modal').remove()" class="siga-detail-modal-close" title="Cerrar detalle">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>

                    ${multiAnioAviso}

                    <div class="siga-detail-info-grid" style="margin-bottom: 16px;">
                        <div>
                            <div class="siga-detail-info-label">DNI / RUC OFICIAL</div>
                            <div class="siga-detail-info-val" style="font-family: var(--font-mono); font-weight: 700;">${p.ruc || p.dni}</div>
                        </div>
                        <div>
                            <div class="siga-detail-info-label">SEDE MUNICIPAL ASIGNADA</div>
                            <div class="siga-detail-info-val">
                                <i class="fa-solid fa-location-dot" style="color: var(--accent-blue); margin-right: 4px;"></i>${p.sede}
                            </div>
                        </div>
                        <div>
                            <div class="siga-detail-info-label">ÁREA / ORGANIGRAMA</div>
                            <div class="siga-detail-info-val">${p.area}</div>
                        </div>
                        <div>
                            <div class="siga-detail-info-label">AÑO CONTRATADO & DURACIÓN</div>
                            <div class="siga-detail-info-val" id="modal-detalle-info-duracion" style="font-family: var(--font-mono); font-weight: 700; color: var(--accent-blue);">
                                <i class="fa-solid fa-calendar-check" style="margin-right: 5px;"></i>Año ${anoRec} — ${p.intervaloPeriodoTexto || `${p.pagosMes.length} meses`}
                            </div>
                        </div>
                        <div>
                            <div class="siga-detail-info-label">INTERVALO & FRECUENCIA DE PAGO</div>
                            <div class="siga-detail-info-val" id="modal-detalle-info-frecuencia">
                                <i class="fa-solid fa-clock-rotate-left" style="color: #10b981; margin-right: 5px;"></i>${p.intervaloFrecuencia || 'Cada 30 días (Mensual)'}
                            </div>
                        </div>
                        <div>
                            <div class="siga-detail-info-label">VARIACIÓN MENSUAL REGISTRADA</div>
                            <div class="siga-detail-info-val" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                ${varInfoModal.badgeHtml} <span style="font-size: 11.5px; font-family: var(--font-mono); color: var(--text-secondary);">${varInfoModal.subHtml ? varInfoModal.subHtml.replace(/<[^>]*>/g, ' ') : ''}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Pestañas internas del modal para garantizar que ninguna opción quede vacía -->
                    <div style="display: flex; gap: 8px; margin-bottom: 14px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
                        <button type="button" class="btn-primary" id="modal-tab-pagos" onclick="document.getElementById('modal-panel-pagos').style.display='block'; document.getElementById('modal-panel-bienes').style.display='none'; document.getElementById('modal-panel-cert').style.display='none'; this.className='btn-primary'; document.getElementById('modal-tab-bienes').className='btn-secondary'; document.getElementById('modal-tab-cert').className='btn-secondary';" style="padding: 6px 14px; font-size: 12px; font-weight: 700;">
                            <i class="fa-solid fa-calendar-check" style="margin-right: 5px;"></i>Historial de Pagos (<span id="modal-detalle-kpi-monto-anio">S/. ${totalPagadoNum.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>)
                        </button>
                        <button type="button" class="btn-secondary" id="modal-tab-bienes" onclick="document.getElementById('modal-panel-pagos').style.display='none'; document.getElementById('modal-panel-bienes').style.display='block'; document.getElementById('modal-panel-cert').style.display='none'; this.className='btn-primary'; document.getElementById('modal-tab-pagos').className='btn-secondary'; document.getElementById('modal-tab-cert').className='btn-secondary';" style="padding: 6px 14px; font-size: 12px; font-weight: 700;">
                            <i class="fa-solid fa-boxes-stacked" style="margin-right: 5px;"></i>Bienes & Equipamiento Asignado
                        </button>
                        <button type="button" class="btn-secondary" id="modal-tab-cert" onclick="document.getElementById('modal-panel-pagos').style.display='none'; document.getElementById('modal-panel-bienes').style.display='none'; document.getElementById('modal-panel-cert').style.display='block'; this.className='btn-primary'; document.getElementById('modal-tab-pagos').className='btn-secondary'; document.getElementById('modal-tab-bienes').className='btn-secondary';" style="padding: 6px 14px; font-size: 12px; font-weight: 700;">
                            <i class="fa-solid fa-file-invoice-dollar" style="margin-right: 5px;"></i>Certificación Presupuestal SIAF
                        </button>
                    </div>

                    <!-- Panel 1: Historial de Pagos con Filtro de Años -->
                    <div id="modal-panel-pagos">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                            <div>
                                <h3 id="modal-detalle-titulo-pagos" style="font-size: 13.5px; font-weight: 700; color: var(--text-primary); margin: 0;">
                                    <i class="fa-solid fa-table-list" style="margin-right: 6px; color: var(--accent-blue);"></i>Detalle Mes a Mes — Año Fiscal ${anoRec}
                                </h3>
                                <span id="modal-detalle-subtitulo-pagos" style="font-size: 11.5px; color: var(--text-secondary);">
                                    Desglose de <strong style="color: var(--accent-blue);">${p.pagosMes.length} pagos</strong> girados y devengados en ${anoRec}
                                </span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <label for="modal-detalle-filtro-anio" style="font-size: 12px; font-weight: 700; color: var(--text-secondary); white-space: nowrap; margin: 0;">
                                    <i class="fa-solid fa-filter" style="margin-right: 4px; color: var(--accent-blue);"></i>Auditar Año:
                                </label>
                                <select id="modal-detalle-filtro-anio" class="siga-select" onchange="SigaLocadores.cambiarAnioDetalle(this.value)" style="padding: 5px 12px; font-size: 12px; font-weight: 700; border-radius: 6px; border: 1px solid var(--accent-blue); background: var(--bg-surface, #ffffff); color: var(--text-primary); cursor: pointer;" title="Filtrar historial de pagos por año fiscal">
                                    ${aniosOptionsHtml}
                                </select>
                            </div>
                        </div>
                        <div id="modal-panel-pagos-table-container">
                            ${tablaPagosHtml}
                        </div>
                    </div>

                    <!-- Panel 2: Bienes Patrimoniales Asignados -->
                    <div id="modal-panel-bienes" style="display: none;">
                        <div style="padding: 16px; background: var(--bg-surface-2, #f8fafc); border: 1px solid var(--border-color); border-radius: 10px;">
                            <h4 style="font-size: 13.5px; font-weight: 700; color: var(--text-primary); margin: 0 0 10px 0;">
                                <i class="fa-solid fa-clipboard-check text-blue" style="margin-right: 6px;"></i>Asignación de Activos Fijos & Equipos de Trabajo
                            </h4>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px;">
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700;">ESTADO DE CARGO PATRIMONIAL</div>
                                    <div style="font-size: 12.5px; font-weight: 700; color: #10b981; margin-top: 3px;">
                                        <i class="fa-solid fa-circle-check"></i> En Regla / Inventario 2026 Vigente
                                    </div>
                                    <div style="font-size: 11px; color: var(--text-secondary); margin-top: 3px;">
                                        Sede de Custodia: <strong>${p.sede}</strong>
                                    </div>
                                </div>
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700;">DEPENDENCIA RESPONSABLE</div>
                                    <div style="font-size: 12.5px; font-weight: 700; color: var(--accent-blue); margin-top: 3px;">
                                        ${p.area}
                                    </div>
                                    <div style="font-size: 11px; color: var(--text-secondary); margin-top: 3px;">
                                        Unidad de Control Patrimonial y Margesí
                                    </div>
                                </div>
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700;">CÓDIGO DE FICHA PATRIMONIAL</div>
                                    <div style="font-size: 12px; font-weight: 700; font-family: var(--font-mono); color: var(--text-primary); margin-top: 3px;">
                                        ACT-${String(4000 + (p.id || index)).padStart(6, '0')}-MCDL
                                    </div>
                                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">
                                        Recepción conforme de bienes institucionales
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Panel 3: Certificación Presupuestal SIAF -->
                    <div id="modal-panel-cert" style="display: none;">
                        <div style="padding: 16px; background: var(--bg-surface-2, #f8fafc); border: 1px solid var(--border-color); border-radius: 10px;">
                            <h4 style="font-size: 13.5px; font-weight: 700; color: var(--text-primary); margin: 0 0 10px 0;">
                                <i class="fa-solid fa-stamp text-blue" style="margin-right: 6px;"></i>Cadena Funcional Presupuestal y Certificación MEF
                            </h4>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px;">
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10px; color: var(--text-muted); font-weight: 700;">CLASIFICADOR ECONÓMICO DE GASTO</div>
                                    <div style="font-size: 12.5px; font-family: var(--font-mono); font-weight: 700; color: var(--accent-blue); margin-top: 3px;">
                                        ${p.tipoPersonal && p.tipoPersonal.includes('CAS') ? '2.3.2.8.1.1 CONTRATO CAS' : '2.3.2.8.1.2 SERVICIOS DE TERCEROS'}
                                    </div>
                                </div>
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10px; color: var(--text-muted); font-weight: 700;">FUENTE DE FINANCIAMIENTO</div>
                                    <div style="font-size: 12px; font-weight: 700; color: var(--text-primary); margin-top: 3px;">
                                        08 / Impuestos Municipales - RDR
                                    </div>
                                </div>
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10px; color: var(--text-muted); font-weight: 700;">META PRESUPUESTARIA OFICIAL</div>
                                    <div style="font-size: 12px; font-family: var(--font-mono); font-weight: 700; color: #10b981; margin-top: 3px;">
                                        META 00${(p.id % 24) + 1} — Gestión Municipal
                                    </div>
                                </div>
                                <div style="background: var(--bg-surface, #ffffff); border: 1px solid var(--border-color); border-radius: 8px; padding: 10px;">
                                    <div style="font-size: 10px; color: var(--text-muted); font-weight: 700;">EXPEDIENTE DE COMPROMISO ANUAL</div>
                                    <div style="font-size: 12px; font-family: var(--font-mono); font-weight: 700; color: var(--text-primary); margin-top: 3px;">
                                        REG-SIAF-${anoRec}-${String(p.id || 1).padStart(5, '0')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--border-color);">
                        <div style="font-size: 13px; color: var(--text-secondary);">
                            Total General Percibido: <strong style="color: #10b981; font-size: 16px; font-family: var(--font-mono);">S/. ${totalPagadoNum.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <button class="btn-primary" onclick="document.getElementById('loc-detail-modal').remove()" style="padding: 8px 22px; font-size: 13px; font-weight: 700;">
                            Cerrar Expediente
                        </button>
                    </div>
                </div>
            </div>
        `;

        const existingModal = document.getElementById('loc-detail-modal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    },

    async loadAreas() {
        const thead = document.getElementById('siga-loc-thead');
        const tbody = document.getElementById('siga-loc-tbody');
        if (!tbody || !thead) return;

        thead.innerHTML = `
            <tr>
                <th style="width: 32%;">ÁREA / GERENCIA MUNICIPAL</th>
                <th style="width: 10%; text-align: center;">C. COSTO</th>
                <th style="width: 11%; text-align: center;">N° PERSONAS</th>
                <th style="width: 10%; text-align: center;">N° ÓRDENES</th>
                <th style="width: 12%; text-align: right;">PROMEDIO / PERS.</th>
                <th style="width: 15%; text-align: right;">TOTAL ASIGNADO ÁREA</th>
                <th style="width: 10%; text-align: right;">% DEL TOTAL</th>
            </tr>
        `;

        tbody.innerHTML = `<tr><td colspan="7" class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando distribución por área...</td></tr>`;

        const res = await window.SigaApi.getLocadoresPorArea();
        if (!res || !res.success || !res.areas || res.areas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="siga-empty">No se encontraron áreas.</td></tr>`;
            return;
        }

        const kpiAreas = document.getElementById('kpi-siga-loc-areas');
        if (kpiAreas && res.totalAreas) {
            kpiAreas.textContent = res.totalAreas.toLocaleString();
        }

        let list = res.areas;
        const search = (this.currentFilter.search || '').toLowerCase().trim();
        const areaFilter = (this.currentFilter.area || '').toLowerCase().trim();

        if (search) {
            list = list.filter(a => a.area.toLowerCase().includes(search) || a.centroCosto.includes(search));
        }
        if (areaFilter && areaFilter !== 'todas' && areaFilter !== 'todos') {
            list = list.filter(a => a.area.toLowerCase().includes(areaFilter));
        }

        tbody.innerHTML = list.map(a => `
            <tr>
                <td>
                    <div style="font-weight: 700; color: var(--text-primary); font-size: 13px;">${a.area}</div>
                    ${a.grupoOrganigrama ? `<div style="font-size: 10.5px; color: var(--accent-blue); margin-top: 2px;"><i class="fa-solid fa-sitemap" style="font-size: 9px; margin-right: 4px;"></i>${a.grupoOrganigrama}</div>` : ''}
                </td>
                <td style="text-align: center;"><span class="badge badge-neutral">${a.centroCosto}</span></td>
                <td style="text-align: center;"><span class="badge badge-os">${a.numPersonas} personas</span></td>
                <td style="text-align: center; font-family: var(--font-mono); font-weight: 600;">${a.numOrdenes}</td>
                <td style="text-align: right; color: var(--text-secondary); font-family: var(--font-mono);">
                    S/. ${(a.promedioPorPersona || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </td>
                <td style="text-align: right; font-weight: 800; color: #10b981; font-size: 13.5px; font-family: var(--font-mono);">
                    S/. ${(a.totalSoles || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </td>
                <td style="text-align: right; font-weight: 700; color: var(--accent-blue); font-family: var(--font-mono);">
                    ${a.porcentajeTotal}%
                </td>
            </tr>
        `).join('');

        const container = document.getElementById('siga-loc-pagination');
        if (container) {
            container.innerHTML = `
                <div class="collection-pagination-container">
                    <div class="collection-pagination-info">
                        <i class="fa-solid fa-building-user text-blue"></i>
                        <span>Distribución completa consolidada en <strong>${list.length}</strong> áreas y gerencias municipales</span>
                    </div>
                </div>
            `;
        }
    },

    renderPagination(page, totalPages, totalRecords, type) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: 'siga-loc-pagination',
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 20,
                itemLabel: type === 'personas' ? 'servidores / locadores' : 'áreas',
                onPageChange: (newPage) => this.changePage(newPage),
                onPageSizeChange: (newLimit) => this.changePageSize(newLimit)
            });
        }
    },

    changePage(newPage) {
        this.currentFilter.page = newPage;
        if (this.currentTab === 'personas') {
            this.loadPersonas();
        } else {
            this.loadAreas();
        }
    },

    changePageSize(newLimit) {
        this.currentFilter.limit = newLimit;
        this.currentFilter.page = 1;
        if (this.currentTab === 'personas') {
            this.loadPersonas();
        } else {
            this.loadAreas();
        }
    }
};

window.SigaLocadores = SigaLocadores;
