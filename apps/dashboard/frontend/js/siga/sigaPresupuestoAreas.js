/**
 * ==============================================================================
 * MÓDULO DEDICADO: PRESUPUESTO INSTITUCIONAL POR ÁREA & SUBGERENCIA (SIGA-MEF)
 * ==============================================================================
 * Vista independiente con sus propios diagramas (Multianual 2024-2026 + Estacionalidad Mensual),
 * KPIs ejecutivos y tabla dinámica por Gerencia / Subgerencia / Desglose Mensual.
 * Sincroniza en tiempo real: Botones (Gerencia / Subgerencia), Selector de Periodo y Buscador.
 */

const SigaPresupuestoAreas = {
    initialized: false,
    state: {
        nivel: 'gerencia',
        periodo: 'TODOS',
        search: '',
        data: null
    },
    charts: {
        multianual: null,
        mensual: null
    },

    async init() {
        if (!this.initialized) {
            this.initialized = true;
            this.bindEvents();
        }
        await this.loadData();
    },

    bindEvents() {
        const btnGerencia = document.getElementById('btn-area-view-gerencia');
        const btnSubgerencia = document.getElementById('btn-area-view-subgerencia');
        const selectPeriodo = document.getElementById('select-area-periodo');
        const inputSearch = document.getElementById('input-area-search');

        if (btnGerencia && btnSubgerencia) {
            btnGerencia.addEventListener('click', () => {
                this.state.nivel = 'gerencia';
                btnGerencia.classList.add('active');
                btnGerencia.style.background = 'var(--accent-blue)';
                btnGerencia.style.color = '#fff';

                btnSubgerencia.classList.remove('active');
                btnSubgerencia.style.background = 'transparent';
                btnSubgerencia.style.color = 'var(--text-secondary)';

                this.refreshAllViews();
            });

            btnSubgerencia.addEventListener('click', () => {
                this.state.nivel = 'subgerencia';
                btnSubgerencia.classList.add('active');
                btnSubgerencia.style.background = 'var(--accent-blue)';
                btnSubgerencia.style.color = '#fff';

                btnGerencia.classList.remove('active');
                btnGerencia.style.background = 'transparent';
                btnGerencia.style.color = 'var(--text-secondary)';

                this.refreshAllViews();
            });
        }

        if (selectPeriodo) {
            selectPeriodo.addEventListener('change', async (e) => {
                this.state.periodo = e.target.value;
                await this.loadData();
            });
        }

        if (inputSearch) {
            const onSearch = (e) => {
                this.state.search = (e.target.value || '').toLowerCase().trim();
                this.refreshAllViews();
            };
            inputSearch.addEventListener('input', typeof window.debounce === 'function' ? window.debounce(onSearch, 250) : onSearch);
        }
    },

    getFilteredList() {
        if (!this.state.data) return [];
        const rawList = (this.state.nivel === 'gerencia')
            ? (this.state.data.gerencias || [])
            : (this.state.data.subgerencias || []);

        const q = this.state.search;
        if (!q) return rawList;

        return rawList.filter(it => {
            const n = (it.area || it.subgerencia || '').toLowerCase();
            const p = (it.areaPadre || '').toLowerCase();
            return n.includes(q) || p.includes(q);
        });
    },

    refreshAllViews() {
        if (!this.state.data) return;
        const filteredList = this.getFilteredList();
        this.renderKPIs(this.state.data, filteredList);
        this.renderCharts(this.state.data, filteredList);
        this.renderTabla(filteredList);
    },

    async loadData() {
        const tbody = document.getElementById('tbody-areas-presupuesto');
        const hasCharts = document.getElementById('chart-area-multianual')
            || document.getElementById('chart-area-mensual')
            || document.getElementById('container-area-multianual')
            || document.getElementById('container-area-mensual');
        if (!tbody && !hasCharts) return;

        try {
            const anioQuery = (this.state.periodo === 'MENSUAL' || this.state.periodo === 'TODOS')
                ? 'TODOS'
                : this.state.periodo;

            const res = await window.SigaApi.getPresupuestoResumenAreas({ anio: anioQuery });
            if (res && res.success) {
                this.state.data = res;
                window._sigaPresAreasCache = res;
                this.refreshAllViews();
            } else if (tbody) {
                tbody.innerHTML = `<tr><td colspan="8" class="siga-empty">No se pudo cargar el presupuesto por áreas.</td></tr>`;
            }
        } catch (err) {
            console.error('[SigaPresupuestoAreas] Error cargando datos:', err);
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="8" class="siga-empty">Error al consultar el presupuesto por áreas.</td></tr>`;
            }
        }
    },

    renderKPIs(res, filteredList) {
        const kpiMonto = document.getElementById('kpi-area-total-monto');
        const kpiSubgerencias = document.getElementById('kpi-area-total-subgerencias');
        const kpiPedidos = document.getElementById('kpi-area-total-pedidos');
        const kpiFechas = document.getElementById('kpi-area-total-fechas');

        const totales = res.totales || {};
        const hasSearch = Boolean(this.state.search);

        // Calcular métricas sincronizadas sobre la lista filtrada activa
        let montoMostrar = 0;
        let pedidosMostrar = 0;

        if (filteredList && filteredList.length > 0) {
            filteredList.forEach(item => {
                if (this.state.periodo === '2024') montoMostrar += (item.monto2024 || 0);
                else if (this.state.periodo === '2025') montoMostrar += (item.monto2025 || 0);
                else if (this.state.periodo === '2026') montoMostrar += (item.monto2026 || 0);
                else montoMostrar += (item.total || 0);

                pedidosMostrar += (item.pedidos || 0);
            });
        }

        if (kpiMonto) {
            kpiMonto.textContent = `S/. ${montoMostrar.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        }

        if (kpiSubgerencias) {
            if (this.state.nivel === 'gerencia') {
                const subCount = filteredList.reduce((acc, g) => acc + (g.subgerenciasCount || 1), 0);
                kpiSubgerencias.textContent = `${filteredList.length} Gerencia(s) (${subCount} Subg.)`;
            } else {
                kpiSubgerencias.textContent = `${filteredList.length} Subgerencia(s) Activas`;
            }
        }

        if (kpiPedidos) {
            kpiPedidos.textContent = `${pedidosMostrar} requerimientos`;
        }

        if (kpiFechas) {
            if (hasSearch && filteredList.length === 1) {
                kpiFechas.textContent = `${filteredList[0].fechaInicio || '-'} al ${filteredList[0].fechaFin || '-'}`;
            } else {
                kpiFechas.textContent = `${totales.fechaInicio || '18/01/2024'} al ${totales.fechaFin || '16/09/2026'}`;
            }
        }
    },

    renderCharts(res, filteredList) {
        if (!window.Chart) return;

        const isDark = !document.body.classList.contains('light-mode');
        const textColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(71, 85, 105, 0.1)';

        const nivel = this.state.nivel;
        const periodo = this.state.periodo;
        const items = Array.isArray(filteredList) ? filteredList : [];

        // Actualizar títulos dinámicos de las gráficas según botón / filtro activo
        const titleMulti = document.getElementById('title-chart-area-multianual');
        const titleMensual = document.getElementById('title-chart-area-mensual');

        const labelNivel = (nivel === 'gerencia') ? 'por Gerencia' : 'Top Subgerencias';
        const labelPeriodo = (periodo === '2024' || periodo === '2025' || periodo === '2026')
            ? `Año Fiscal ${periodo}`
            : (periodo === 'MENSUAL' ? 'Vista Mensual (2024-2026)' : 'Multianual (2024 vs 2025 vs 2026)');

        if (titleMulti) {
            titleMulti.innerHTML = `<i class="fa-solid fa-chart-column text-blue"></i> Presupuesto ${labelNivel} · ${labelPeriodo}`;
        }
        if (titleMensual) {
            const subLabel = this.state.search ? `Filtrado (${items.length})` : (nivel === 'gerencia' ? 'Consolidado Gerencias' : 'Consolidado Subgerencias');
            titleMensual.innerHTML = `<i class="fa-solid fa-chart-line" style="color: #10b981;"></i> Estacionalidad Mensual · ${subLabel}`;
        }

        // =========================================================================
        // 1. GRÁFICA A: Comparativo por Gerencia o Subgerencia (Sincronizada)
        // =========================================================================
        const canvasMulti = document.getElementById('chart-area-multianual');
        const containerMulti = document.getElementById('container-area-multianual');
        if (canvasMulti || containerMulti) {
            if (this.charts.multianual) {
                try { this.charts.multianual.destroy(); } catch (e) {}
            }

            const topItems = items.slice(0, 8);
            const shortName = (name) => (name || '')
                .replace(/^Gerencia de\s+/i, 'G. ')
                .replace(/^SUBGERENCIA DE\s+/i, 'SG. ')
                .replace(/^UNIDAD DE\s+/i, 'U. ')
                .replace(/^OFICINA DE\s+/i, 'Of. ')
                .replace(/^Alcaldía, Secretaría General y Asesoría/i, 'Alcaldía & Sec. Gral.')
                .replace(/Ambiental y Servicios/i, 'Ambiental')
                .substring(0, 26)
                .trim();

            const labels = topItems.map(it => shortName(it.area || it.subgerencia));
            const data2024 = topItems.map(it => it.monto2024 || 0);
            const data2025 = topItems.map(it => it.monto2025 || 0);
            const data2026 = topItems.map(it => it.monto2026 || 0);

            // Si el usuario filtró un año específico (2024, 2025 o 2026), destacamos ese año o mostramos las barras correspondientes
            let datasets = [];
            if (periodo === '2024') {
                datasets = [{
                    label: 'Presupuesto 2024',
                    data: data2024,
                    backgroundColor: 'rgba(148, 163, 184, 0.85)',
                    borderColor: '#94a3b8',
                    borderWidth: 1.5,
                    borderRadius: 5
                }];
            } else if (periodo === '2025') {
                datasets = [{
                    label: 'Presupuesto 2025',
                    data: data2025,
                    backgroundColor: 'rgba(37, 99, 235, 0.85)',
                    borderColor: '#2563eb',
                    borderWidth: 1.5,
                    borderRadius: 5
                }];
            } else if (periodo === '2026') {
                datasets = [{
                    label: 'Presupuesto 2026',
                    data: data2026,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderColor: '#10b981',
                    borderWidth: 1.5,
                    borderRadius: 5
                }];
            } else {
                datasets = [
                    {
                        label: 'Año 2026',
                        data: data2026,
                        backgroundColor: 'rgba(16, 185, 129, 0.85)',
                        borderColor: '#10b981',
                        borderWidth: 1,
                        borderRadius: 4
                    },
                    {
                        label: 'Año 2025',
                        data: data2025,
                        backgroundColor: 'rgba(37, 99, 235, 0.85)',
                        borderColor: '#2563eb',
                        borderWidth: 1,
                        borderRadius: 4
                    },
                    {
                        label: 'Año 2024',
                        data: data2024,
                        backgroundColor: 'rgba(148, 163, 184, 0.75)',
                        borderColor: '#94a3b8',
                        borderWidth: 1,
                        borderRadius: 4
                    }
                ];
            }

            const multiConfig = {
                type: 'bar',
                data: { labels, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: { color: textColor, font: { size: 11, weight: '600' }, boxWidth: 12 }
                        },
                        tooltip: {
                            callbacks: {
                                title: (ctx) => {
                                    const idx = ctx[0]?.dataIndex;
                                    const fullItem = topItems[idx];
                                    return fullItem ? (fullItem.area || fullItem.subgerencia) : '';
                                },
                                label: (ctx) => `${ctx.dataset.label}: S/. ${(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: { color: textColor, font: { size: 10.5 } },
                            grid: { display: false }
                        },
                        y: {
                            ticks: {
                                color: textColor,
                                font: { size: 10.5 },
                                callback: (v) => v >= 1000000 ? `S/. ${(v / 1000000).toFixed(1)}M` : `S/. ${(v / 1000).toFixed(0)}k`
                            },
                            grid: { color: gridColor }
                        }
                    }
                }
            };

            if (window.SigaCharts && typeof window.SigaCharts._createOrUpdate === 'function') {
                this.charts.multianual = window.SigaCharts._createOrUpdate('chart-area-multianual', multiConfig);
            } else if (canvasMulti) {
                this.charts.multianual = new window.Chart(canvasMulti.getContext('2d'), multiConfig);
            }
        }

        // =========================================================================
        // 2. GRÁFICA B: Evolución Mensual (Sincronizada con los ítems filtrados y periodo)
        // =========================================================================
        const canvasMensual = document.getElementById('chart-area-mensual');
        const containerMensual = document.getElementById('container-area-mensual');
        if (canvasMensual || containerMensual) {
            if (this.charts.mensual) {
                try { this.charts.mensual.destroy(); } catch (e) {}
            }

            const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
            const filtroAnio = (periodo === '2024' || periodo === '2025' || periodo === '2026') ? periodo : null;

            // Sumar los meses directamente de las gerencias/subgerencias filtradas actualmente
            const calcularSerieAnio = (anioStr) => {
                return mesesNombres.map((_, idx) => {
                    const mKey = `${String(idx + 1).padStart(2, '0')}/${anioStr}`;
                    let sumaMes = 0;
                    items.forEach(it => {
                        if (it.meses && it.meses[mKey]) {
                            sumaMes += it.meses[mKey];
                        }
                    });
                    return Math.round(sumaMes * 100) / 100;
                });
            };

            let lineDatasets = [];
            if (filtroAnio) {
                const colorMapa = {
                    '2024': { border: '#94a3b8', bg: 'rgba(148, 163, 184, 0.18)' },
                    '2025': { border: '#2563eb', bg: 'rgba(37, 99, 235, 0.18)' },
                    '2026': { border: '#10b981', bg: 'rgba(16, 185, 129, 0.18)' }
                };
                const c = colorMapa[filtroAnio] || colorMapa['2026'];
                lineDatasets = [{
                    label: `Ejecución Mensual ${filtroAnio}`,
                    data: calcularSerieAnio(filtroAnio),
                    borderColor: c.border,
                    backgroundColor: c.bg,
                    borderWidth: 2.5,
                    pointBackgroundColor: c.border,
                    pointRadius: 4,
                    tension: 0.35,
                    fill: true
                }];
            } else if (periodo === 'MENSUAL') {
                // En modo Desglose Mensual mostramos las 3 curvas comparativas por mes (2024, 2025 y 2026)
                lineDatasets = [
                    {
                        label: 'Mensual 2026',
                        data: calcularSerieAnio('2026'),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        borderWidth: 2.5,
                        pointRadius: 4,
                        tension: 0.35,
                        fill: true
                    },
                    {
                        label: 'Mensual 2025',
                        data: calcularSerieAnio('2025'),
                        borderColor: '#2563eb',
                        backgroundColor: 'rgba(37, 99, 235, 0.08)',
                        borderWidth: 2.5,
                        pointRadius: 3.5,
                        tension: 0.35,
                        fill: true
                    },
                    {
                        label: 'Mensual 2024',
                        data: calcularSerieAnio('2024'),
                        borderColor: '#94a3b8',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderDash: [4, 4],
                        pointRadius: 3,
                        tension: 0.35
                    }
                ];
            } else {
                // Consolidado Multianual (suma de los 3 años mes a mes de los elementos filtrados)
                const s24 = calcularSerieAnio('2024');
                const s25 = calcularSerieAnio('2025');
                const s26 = calcularSerieAnio('2026');
                const acumulado = mesesNombres.map((_, i) => Math.round((s24[i] + s25[i] + s26[i]) * 100) / 100);

                lineDatasets = [{
                    label: 'Acumulado Mensual (2024 - 2026)',
                    data: acumulado,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    borderWidth: 2.5,
                    pointBackgroundColor: '#10b981',
                    pointRadius: 4,
                    tension: 0.35,
                    fill: true
                }];
            }

            const mensualConfig = {
                type: 'line',
                data: {
                    labels: mesesNombres,
                    datasets: lineDatasets
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: { color: textColor, font: { size: 11, weight: '600' }, boxWidth: 12 }
                        },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => `${ctx.dataset.label}: S/. ${(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: { color: textColor, font: { size: 11 } },
                            grid: { display: false }
                        },
                        y: {
                            ticks: {
                                color: textColor,
                                font: { size: 10.5 },
                                callback: (v) => v >= 1000000 ? `S/. ${(v / 1000000).toFixed(1)}M` : `S/. ${(v / 1000).toFixed(0)}k`
                            },
                            grid: { color: gridColor }
                        }
                    }
                }
            };

            if (window.SigaCharts && typeof window.SigaCharts._createOrUpdate === 'function') {
                this.charts.mensual = window.SigaCharts._createOrUpdate('chart-area-mensual', mensualConfig);
            } else if (canvasMensual) {
                this.charts.mensual = new window.Chart(canvasMensual.getContext('2d'), mensualConfig);
            }
        }
    },

    renderTabla(filteredList) {
        const thead = document.getElementById('thead-areas-presupuesto');
        const tbody = document.getElementById('tbody-areas-presupuesto');
        if (!thead || !tbody || !this.state.data) return;

        const periodo = this.state.periodo;
        const nivel = this.state.nivel;
        const rawList = Array.isArray(filteredList) ? filteredList : this.getFilteredList();

        if (rawList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="siga-empty">No se encontraron áreas o subgerencias que coincidan con "${this.state.search}".</td></tr>`;
            return;
        }

        // MODO 1: DESGLOSE POR MES (BIMESTRAL)
        if (periodo === 'MENSUAL') {
            thead.innerHTML = `
                <tr>
                    <th style="width: 24%; text-align: left;">ÁREA / SUBGERENCIA</th>
                    <th style="width: 13%; text-align: right;">TOTAL ACUMULADO</th>
                    <th style="width: 9%; text-align: right;">ENE-FEB</th>
                    <th style="width: 9%; text-align: right;">MAR-ABR</th>
                    <th style="width: 9%; text-align: right;">MAY-JUN</th>
                    <th style="width: 9%; text-align: right;">JUL-AGO</th>
                    <th style="width: 9%; text-align: right;">SET-OCT</th>
                    <th style="width: 9%; text-align: right;">NOV-DIC</th>
                    <th style="width: 9%; text-align: center;">VER CMN</th>
                </tr>
            `;

            tbody.innerHTML = rawList.map(it => {
                const nombre = it.area || it.subgerencia;
                const meses = it.meses || {};

                const sumaBimestre = (m1, m2) => {
                    let s = 0;
                    ['2024', '2025', '2026'].forEach(y => {
                        s += (meses[`${m1}/${y}`] || 0) + (meses[`${m2}/${y}`] || 0);
                    });
                    return s;
                };

                const fmtB = (val) => val > 0
                    ? `S/. ${val.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`
                    : '<span style="color:var(--text-muted);">-</span>';

                return `
                <tr>
                    <td style="font-weight: 700; color: var(--text-primary); line-height: 1.3;">
                        ${nombre}
                        ${it.areaPadre ? `<span style="display:block; font-size:10.5px; color:var(--text-muted); font-weight:normal;">${it.areaPadre}</span>` : ''}
                    </td>
                    <td style="text-align: right; font-weight: 800; color: #10b981; font-family: var(--font-mono); white-space: nowrap;">
                        S/. ${(it.total || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('01', '02'))}</td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('03', '04'))}</td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('05', '06'))}</td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('07', '08'))}</td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('09', '10'))}</td>
                    <td style="text-align: right; font-size: 11.5px; font-family: var(--font-mono);">${fmtB(sumaBimestre('11', '12'))}</td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-ir-cmn-area" data-nombre="${nombre.replace(/"/g, '&quot;')}" style="background: rgba(37,99,235,0.12); border: 1px solid rgba(37,99,235,0.3); color: var(--accent-blue); padding: 4px 9px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;" title="Ver pedidos en Cuadro de Necesidades">
                            <i class="fa-solid fa-arrow-up-right-from-square"></i> Ítems
                        </button>
                    </td>
                </tr>
                `;
            }).join('');

            this.bindClickIrCMN();
            return;
        }

        // MODO 2: POR GERENCIA
        if (nivel === 'gerencia') {
            thead.innerHTML = `
                <tr>
                    <th style="width: 26%; text-align: left;">GERENCIA / ÁREA INSTITUCIONAL</th>
                    <th style="width: 14%; text-align: right;">PRESUPUESTO</th>
                    <th style="width: 11%; text-align: right;">2024</th>
                    <th style="width: 11%; text-align: right;">2025</th>
                    <th style="width: 11%; text-align: right;">2026</th>
                    <th style="width: 11%; text-align: left;">PARTICIPACIÓN</th>
                    <th style="width: 10%; text-align: center;">RANGO FECHAS</th>
                    <th style="width: 6%; text-align: center;">CMN</th>
                </tr>
            `;

            tbody.innerHTML = rawList.map(g => {
                const pct = g.porcentaje || 0;
                const monto = g.montoActivo || 0;
                return `
                <tr>
                    <td>
                        <strong style="color: var(--text-primary); font-size: 12.5px; display: block;">${g.area}</strong>
                        <span style="font-size: 11px; color: var(--text-muted);">${g.subgerenciasCount || 1} subgerencia(s) · ${g.pedidos} pedidos</span>
                    </td>
                    <td style="text-align: right; font-weight: 800; color: #10b981; font-family: var(--font-mono); font-size: 13px; white-space: nowrap;">
                        S/. ${monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11.5px; color: var(--text-secondary);">
                        S/. ${(g.monto2024 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11.5px; color: var(--accent-blue); font-weight: 600;">
                        S/. ${(g.monto2025 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11.5px; color: #10b981; font-weight: 600;">
                        S/. ${(g.monto2026 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <div style="flex: 1; height: 6px; background: rgba(255,255,255,0.08); border-radius: 4px; overflow: hidden;">
                                <div style="width: ${Math.min(100, pct)}%; height: 100%; background: linear-gradient(90deg, #2563eb, #10b981); border-radius: 4px;"></div>
                            </div>
                            <span style="font-size: 11px; font-weight: 700; color: var(--text-secondary); min-width: 34px; font-family: var(--font-mono);">${pct}%</span>
                        </div>
                    </td>
                    <td style="text-align: center; font-size: 10.5px; color: var(--text-muted); font-family: var(--font-mono); white-space: nowrap;">
                        ${g.fechaInicio}<br><span style="color:var(--accent-blue);">al ${g.fechaFin}</span>
                    </td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-ir-cmn-area" data-nombre="${g.area.replace(/"/g, '&quot;')}" style="background: rgba(37,99,235,0.12); border: 1px solid rgba(37,99,235,0.3); color: var(--accent-blue); padding: 5px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;" title="Ver requerimientos en Cuadro de Necesidades">
                            <i class="fa-solid fa-list-check"></i>
                        </button>
                    </td>
                </tr>
                `;
            }).join('');
        } else {
            // MODO 3: POR SUBGERENCIA
            thead.innerHTML = `
                <tr>
                    <th style="width: 26%; text-align: left;">SUBGERENCIA / CENTRO DE COSTO</th>
                    <th style="width: 18%; text-align: left;">GERENCIA PADRE</th>
                    <th style="width: 14%; text-align: right;">PRESUPUESTO</th>
                    <th style="width: 10%; text-align: right;">2024</th>
                    <th style="width: 10%; text-align: right;">2025</th>
                    <th style="width: 10%; text-align: right;">2026</th>
                    <th style="width: 6%; text-align: center;">FECHAS</th>
                    <th style="width: 6%; text-align: center;">CMN</th>
                </tr>
            `;

            tbody.innerHTML = rawList.map(sg => {
                const monto = sg.montoActivo || 0;
                return `
                <tr>
                    <td>
                        <strong style="color: var(--text-primary); font-size: 12px; display: block;">${sg.subgerencia}</strong>
                        <span style="font-size: 10.5px; color: var(--text-muted);">${sg.pedidos} pedidos (${sg.porcentaje}%)</span>
                    </td>
                    <td>
                        <span style="background: rgba(37,99,235,0.08); color: var(--accent-blue); padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 10.5px; display: inline-block;">${sg.areaPadre}</span>
                    </td>
                    <td style="text-align: right; font-weight: 800; color: #10b981; font-family: var(--font-mono); font-size: 12.5px; white-space: nowrap;">
                        S/. ${monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary);">
                        S/. ${(sg.monto2024 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11px; color: var(--accent-blue);">
                        S/. ${(sg.monto2025 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 11px; color: #10b981;">
                        S/. ${(sg.monto2026 || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </td>
                    <td style="text-align: center; font-size: 10px; color: var(--text-muted); font-family: var(--font-mono); white-space: nowrap;">
                        ${sg.fechaInicio}<br>al ${sg.fechaFin}
                    </td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-ir-cmn-area" data-nombre="${sg.subgerencia.replace(/"/g, '&quot;')}" style="background: rgba(37,99,235,0.12); border: 1px solid rgba(37,99,235,0.3); color: var(--accent-blue); padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;" title="Ver requerimientos de esta subgerencia en CMN">
                            <i class="fa-solid fa-list-check"></i>
                        </button>
                    </td>
                </tr>
                `;
            }).join('');
        }

        this.bindClickIrCMN();
    },

    bindClickIrCMN() {
        const buttons = document.querySelectorAll('.btn-ir-cmn-area');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const nombre = btn.getAttribute('data-nombre');
                if (!nombre) return;

                // Navegar a la vista Cuadro Necesidades (view-siga-presupuesto)
                const navLink = document.querySelector('.nav-links a[data-target="view-siga-presupuesto"]');
                if (navLink) {
                    navLink.click();
                }

                setTimeout(() => {
                    const searchInput = document.getElementById('siga-pres-search');
                    if (searchInput && window.SigaPresupuesto) {
                        searchInput.value = nombre;
                        window.SigaPresupuesto.currentFilter.search = nombre;
                        window.SigaPresupuesto.currentFilter.page = 1;
                        window.SigaPresupuesto.loadData();
                    }
                }, 120);
            });
        });
    }
};

window.SigaPresupuestoAreas = SigaPresupuestoAreas;
