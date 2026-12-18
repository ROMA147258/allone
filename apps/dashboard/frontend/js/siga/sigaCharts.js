/**
 * ==============================================================================
 * VISUALIZACIONES Y DIAGRAMAS GRÁFICOS PARA MÓDULOS DE GESTIÓN
 * Archivo modular dedicado: frontend/js/siga/sigaCharts.js
 * ==============================================================================
 */

const SigaCharts = {
    instances: {},

    _createOrUpdate(canvasId, config) {
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const rawHyphenId = canvasId.replace('chart-', '').replace('canvas-', '');
        let ctx = document.getElementById(canvasId);
        let fallbackPanel = !ctx ? (document.getElementById('container-' + rawHyphenId) || document.getElementById('container-' + cleanId)) : null;
        if (!ctx && !fallbackPanel) return null;

        if (this.instances[canvasId]) {
            try { this.instances[canvasId].destroy(); } catch (e) {}
        }
        if (window.Chart && ctx) {
            const existing = Chart.getChart(ctx);
            if (existing) {
                try { existing.destroy(); } catch (e) {}
            }
        }

        // ── 1. Respetar personalizaciones guardadas en dashboardConfig ──
        let dashConfig = {};
        try {
            dashConfig = Object.assign({}, JSON.parse(localStorage.getItem('dashboardConfig') || '{}'), window.dashConfig || {});
        } catch (e) {}

        const typeKey = cleanId + 'Type';
        const fullKey = 'chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1) + 'Type';
        const panelEl = ctx ? (ctx.closest('.edit-panel, .chart-container, .card, .panel, .large-chart, .siga-card') || ctx.parentElement) : fallbackPanel;
        const panelId = (panelEl && panelEl.id) ? panelEl.id : ('container-' + rawHyphenId);
        const panelIdAlt = 'container-' + cleanId;

        const configuredType = (panelEl && (panelEl.getAttribute('data-chart-type') || (ctx && ctx.getAttribute('data-chart-type'))))
            || (dashConfig.chartTypes && (dashConfig.chartTypes[canvasId] || (panelId && dashConfig.chartTypes[panelId]) || (panelIdAlt && dashConfig.chartTypes[panelIdAlt]) || dashConfig.chartTypes[rawHyphenId]))
            || dashConfig[fullKey]
            || dashConfig[typeKey]
            || dashConfig[canvasId + 'Type']
            || dashConfig[cleanId + 'Type']
            || (panelId && dashConfig[panelId + 'Type'])
            || (panelIdAlt && dashConfig[panelIdAlt + 'Type'])
            || (panelId && dashConfig.customCharts && dashConfig.customCharts[panelId]?.type);

        const savedTitle = (dashConfig.chartTitles && (dashConfig.chartTitles[canvasId] || (panelId && dashConfig.chartTitles[panelId]) || (panelIdAlt && dashConfig.chartTitles[panelIdAlt]) || dashConfig.chartTitles[rawHyphenId]))
            || dashConfig[canvasId + 'Title']
            || dashConfig[cleanId + 'Title']
            || (panelId && dashConfig[panelId + 'Title'])
            || (panelIdAlt && dashConfig[panelIdAlt + 'Title']);

        const domTitle = panelEl ? (panelEl.querySelector('.chart-header h2, h2, .siga-card-header h3, .chart-header h3, h3')?.textContent?.trim()) : '';

        if (savedTitle && panelEl) {
            const headerH2 = panelEl.querySelector('.chart-header h2, h2, .siga-card-header h3, .chart-header h3, h3');
            if (headerH2) {
                const icon = headerH2.querySelector('i');
                if (icon) {
                    headerH2.innerHTML = '';
                    headerH2.appendChild(icon);
                    headerH2.insertAdjacentText('beforeend', ' ' + savedTitle);
                } else {
                    headerH2.innerText = savedTitle;
                }
            }
        }

        // DELEGACIÓN UNIVERSAL DIRECTA: Mantiene espejo idéntico al 100% entre Dashboard y Editor
        if (window.renderUniversalChart) {
            const labels = (config.data && config.data.labels) || [];
            const datasets = (config.data && config.data.datasets) || [];
            const rawData = (datasets[0] && datasets[0].data) || [];
            const titleText = savedTitle || domTitle || (datasets[0] && datasets[0].label) || 'Métrica Institucional';

            let seriesMap = null;
            if (datasets.length > 1) {
                seriesMap = {};
                datasets.forEach(ds => {
                    const dsLabel = ds.label || 'Serie';
                    seriesMap[dsLabel] = {};
                    labels.forEach((lbl, idx) => {
                        seriesMap[dsLabel][lbl] = ds.data ? (ds.data[idx] ?? 0) : 0;
                    });
                });
            }

            let customPalette = null;
            if (datasets[0] && Array.isArray(datasets[0].backgroundColor) && datasets[0].backgroundColor.length > 1) {
                customPalette = datasets[0].backgroundColor;
            }

            const chartTypeToUse = configuredType || config.type || 'bar';
            const inst = window.renderUniversalChart(canvasId, chartTypeToUse, labels, rawData, titleText, customPalette, seriesMap);
            if (inst) {
                this.instances[canvasId] = inst;
            }
            return inst;
        }

        const dynamicTypes = ['table', 'matrix', 'kpi', 'cardMulti', 'treemap', 'funnel', 'gauge', 'waterfall', 'decompTree', 'smartNarrative', 'targetProgress', 'radialGauge', 'metricSparkline', 'tableRanking'];
        if (configuredType && dynamicTypes.includes(configuredType) && window.Charts && typeof window.Charts.renderDynamicChart === 'function') {
            const labels = (config.data && config.data.labels) || [];
            const rawData = (config.data && config.data.datasets && config.data.datasets[0] && config.data.datasets[0].data) || [];
            const titleText = savedTitle || domTitle || (config.data && config.data.datasets && config.data.datasets[0] && config.data.datasets[0].label) || 'Métrica Institucional';
            window.Charts.renderDynamicChart(canvasId, configuredType, labels, rawData, titleText, null, null);
            return null;
        }

        config.options = config.options || {};

        if (configuredType) {
            const isHoriz = (configuredType === 'horizontalBar' || configuredType === 'stackedBar' || configuredType === 'stacked100Bar');
            const isStacked = configuredType.includes('stacked') || configuredType.includes('Stacked') || configuredType.includes('100');

            if (isHoriz) {
                config.type = 'bar';
                config.options.indexAxis = 'y';
            } else if (configuredType === 'line' || configuredType === 'area') {
                config.type = 'line';
                config.options.indexAxis = 'x';
                if (configuredType === 'area' && config.data && config.data.datasets) {
                    config.data.datasets.forEach(ds => { ds.fill = true; });
                }
            } else if (['doughnut', 'pie', 'polarArea', 'radar'].includes(configuredType)) {
                config.type = configuredType;
                delete config.options.scales;
            } else {
                config.type = 'bar';
                config.options.indexAxis = 'x';
            }

            if (isStacked && config.options.scales) {
                config.options.scales.x = config.options.scales.x || {};
                config.options.scales.y = config.options.scales.y || {};
                config.options.scales.x.stacked = true;
                config.options.scales.y.stacked = true;
            }
        }

        // ── 2. Adaptar callbacks numéricos según orientación de ejes ──
        const isHorizAxis = config.options.indexAxis === 'y';
        if (config.options.scales && isHorizAxis) {
            if (config.options.scales.y && config.options.scales.y.ticks && typeof config.options.scales.y.ticks.callback === 'function') {
                const cb = config.options.scales.y.ticks.callback;
                config.options.scales.x = config.options.scales.x || {};
                config.options.scales.x.ticks = config.options.scales.x.ticks || {};
                config.options.scales.x.ticks.callback = cb;
                delete config.options.scales.y.ticks.callback;
            }
        }

        const isDark = document.body.classList.contains('dark-theme');
        const textColor = isDark ? '#cbd5e1' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

        // Defaults visuales
        if (config.options && config.options.scales) {
            Object.keys(config.options.scales).forEach(scaleKey => {
                const s = config.options.scales[scaleKey];
                if (!s.grid) s.grid = {};
                s.grid.color = gridColor;
                if (!s.ticks) s.ticks = {};
                s.ticks.color = textColor;
                s.ticks.font = { family: 'Inter', size: 11 };
            });
        }

        if (config.options && config.options.plugins && config.options.plugins.legend) {
            config.options.plugins.legend.labels = config.options.plugins.legend.labels || {};
            config.options.plugins.legend.labels.color = textColor;
            config.options.plugins.legend.labels.font = { family: 'Inter', size: 11, weight: '600' };
        }

        config.options.responsive = true;
        config.options.maintainAspectRatio = false;
        config.options.animation = false;

        try {
            this.instances[canvasId] = new Chart(ctx, config);
            return this.instances[canvasId];
        } catch (err) {
            console.warn(`[SigaCharts] Error creando gráfica ${canvasId}:`, err.message);
            return null;
        }
    },

    // ── 1. PERSONAL & LOCADORES ──
    renderLocadores(locadoresData) {
        let tipoCounts = null;
        let montosMes = null;
        let contratacionesActivas = null;

        const cd = locadoresData?.chartData || (locadoresData?.tipoCounts ? locadoresData : null);
        if (cd) {
            tipoCounts = Object.assign({}, cd.tipoCounts);
            montosMes = Array.isArray(cd.montosMes) ? cd.montosMes : null;
            contratacionesActivas = Array.isArray(cd.contratacionesActivas) ? cd.contratacionesActivas : null;
        } else {
            let list = Array.isArray(locadoresData) ? locadoresData : (locadoresData?.data || null);
            if (Array.isArray(list) && list.length > 0) {
                tipoCounts = { 'Locadores': 0, 'Funcionarios': 0, 'CAS 1057': 0, 'Nombrados 276': 0, 'Practicantes': 0 };
                const dynamicMontos = new Array(12).fill(0);
                const dynamicContratos = new Array(12).fill(0);
                let hasMontos = false;

                list.forEach(p => {
                    const tp = (p.tipoPersonal || '').toUpperCase();
                    if (tp.includes('FUNCIONARIO') || tp.includes('DIRECTIVO') || tp.includes('ALTA DIRECCIÓN')) tipoCounts['Funcionarios']++;
                    else if (tp.includes('CAS') || tp.includes('1057')) tipoCounts['CAS 1057']++;
                    else if (tp.includes('NOMBRADO') || tp.includes('276')) tipoCounts['Nombrados 276']++;
                    else if (tp.includes('PRACTICANTE')) tipoCounts['Practicantes']++;
                    else tipoCounts['Locadores']++;

                    if (p.pagosMes && Array.isArray(p.pagosMes)) {
                        p.pagosMes.forEach(m => {
                            const idx = (m.mesNum || 1) - 1;
                            if (idx >= 0 && idx < 12) {
                                dynamicMontos[idx] += Number(m.monto || 0);
                                dynamicContratos[idx]++;
                                hasMontos = true;
                            }
                        });
                    }
                });
                if (hasMontos) {
                    montosMes = dynamicMontos;
                    contratacionesActivas = dynamicContratos;
                }
            }
        }

        if (!tipoCounts) {
            tipoCounts = {};
        }
        if (!montosMes) {
            montosMes = new Array(12).fill(0);
        }
        if (!contratacionesActivas) {
            contratacionesActivas = new Array(12).fill(0);
        }

        this._createOrUpdate('chart-loc-tipo', {
            type: 'doughnut',
            data: {
                labels: Object.keys(tipoCounts),
                datasets: [{
                    data: Object.values(tipoCounts),
                    backgroundColor: ['#2563eb', '#a855f7', '#06b6d4', '#6366f1', '#10b981'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} servidores`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Comparativa Mensual de Pagos
        const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];

        this._createOrUpdate('chart-loc-meses', {
            type: 'bar',
            data: {
                labels: meses,
                datasets: [
                    {
                        label: 'Honorarios Pagados (S/.)',
                        data: montosMes,
                        backgroundColor: '#2563eb',
                        borderRadius: 6
                    },
                    {
                        label: 'Contrataciones Activas',
                        data: contratacionesActivas,
                        backgroundColor: '#10b981',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Total: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)
                        }
                    }
                }
            }
        });
    },

    // ── 2. LOGÍSTICA & ADQUISICIONES ──
    renderLogistica(resumenData) {
        resumenData = resumenData || {};
        const oc = resumenData.totalOC !== undefined ? resumenData.totalOC : 0;
        const os = resumenData.totalOS !== undefined ? resumenData.totalOS : 0;
        const montoGlobal = resumenData.montoGlobal !== undefined ? resumenData.montoGlobal : 0;
        const montoOC = resumenData.montoTotalOC !== undefined ? resumenData.montoTotalOC : Math.round(montoGlobal * 0.38);
        const montoOS = resumenData.montoTotalOS !== undefined ? resumenData.montoTotalOS : (montoGlobal - montoOC);

        // A. Órdenes Compra vs Servicio
        this._createOrUpdate('chart-log-tipo', {
            type: 'doughnut',
            data: {
                labels: ['Órdenes de Compra (OC)', 'Órdenes de Servicio (OS)'],
                datasets: [{
                    data: [oc, os],
                    backgroundColor: ['#2563eb', '#8b5cf6'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} órdenes`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Monto Comprometido por Tipo
        this._createOrUpdate('chart-log-montos', {
            type: 'bar',
            data: {
                labels: ['Órdenes de Compra', 'Órdenes de Servicio'],
                datasets: [{
                    label: 'Monto Comprometido',
                    data: [montoOC, montoOS],
                    backgroundColor: ['rgba(37, 99, 235, 0.8)', 'rgba(139, 92, 246, 0.8)'],
                    borderRadius: 8
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Monto: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : (v / 1000).toFixed(0) + 'k')
                        }
                    }
                }
            }
        });
    },

    // ── 3. PADRÓN DE PROVEEDORES ──
    renderProveedores(provData) {
        let juridica = null;
        let natural = null;
        let topLabels = null;
        let topValues = null;

        const cd = provData?.chartData || (provData?.totalJuridica !== undefined ? provData : null);
        if (cd) {
            juridica = cd.totalJuridica ?? 0;
            natural = cd.totalNatural ?? 0;
            topLabels = cd.topGirosLabels ?? (cd.girosMap ? Object.keys(cd.girosMap).sort((a,b) => cd.girosMap[b] - cd.girosMap[a]).slice(0, 5) : []);
            topValues = cd.topGirosValues ?? (cd.girosMap ? topLabels.map(k => cd.girosMap[k]) : []);
        } else {
            let list = Array.isArray(provData) ? provData : (provData?.data || null);
            if (Array.isArray(list) && list.length > 0) {
                juridica = 0;
                natural = 0;
                const girosMap = {};
                list.forEach(p => {
                    const tp = (p.tipoPersona || '').toLowerCase();
                    if (tp.includes('jur') || (p.ruc && p.ruc.startsWith('20'))) juridica++;
                    else natural++;

                    const g = (p.giro || 'Servicios Generales').trim();
                    if (g && g !== '-') {
                        girosMap[g] = (girosMap[g] || 0) + 1;
                    }
                });
                topLabels = Object.keys(girosMap).sort((a, b) => girosMap[b] - girosMap[a]).slice(0, 5);
                topValues = topLabels.map(k => girosMap[k]);
            }
        }

        if (juridica === null && natural === null) {
            juridica = 0;
            natural = 0;
        }
        if (!topLabels || topLabels.length === 0) {
            topLabels = [];
            topValues = [];
        }

        // A. Tipo de Proveedor
        this._createOrUpdate('chart-prov-tipo', {
            type: 'doughnut',
            data: {
                labels: ['Persona Jurídica (Empresas)', 'Persona Natural'],
                datasets: [{
                    data: [juridica, natural],
                    backgroundColor: ['#2563eb', '#10b981'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} proveedores`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Top Giros
        this._createOrUpdate('chart-prov-giros', {
            type: 'bar',
            data: {
                labels: topLabels.map(l => l.length > 22 ? l.slice(0, 20) + '...' : l),
                datasets: [{
                    label: 'Proveedores',
                    data: topValues,
                    backgroundColor: 'rgba(37, 99, 235, 0.75)',
                    borderRadius: 6
                }]
            },
            options: {
                indexAxis: 'y',
                plugins: { legend: { display: false } }
            }
        });
    },

    // ── 4. PATRIMONIO & ACTIVOS ──
    renderPatrimonio(patriData) {
        let computo = null, mobiliario = null, maquinaria = null, vehiculos = null;
        let areaLabels = null, areaVals = null;

        const cd = patriData?.chartData || (patriData?.computo !== undefined ? patriData : null);
        if (cd) {
            computo = cd.computo ?? 0;
            mobiliario = cd.mobiliario ?? 0;
            maquinaria = cd.maquinaria ?? 0;
            vehiculos = cd.vehiculos ?? 0;
            areaLabels = cd.topAreasLabels ?? [];
            areaVals = cd.topAreasValues ?? [];
        } else {
            let list = Array.isArray(patriData) ? patriData : (patriData?.data || null);
            if (Array.isArray(list) && list.length > 0) {
                computo = 0; mobiliario = 0; maquinaria = 0; vehiculos = 0;
                const areasMap = {};
                list.forEach(a => {
                    const nom = (a.nombreActivo || '').toUpperCase();
                    if (/COMPUTADORA|MONITOR|TECLADO|IMPRESORA|LAPTOP|SERVIDOR|SWITCH|ESTABILIZADOR|UPS|DISCO|ROUTER/.test(nom)) computo++;
                    else if (/CAMIONETA|AUTOMOVIL|MOTO|AMBULANCIA|CAMION|BICICLETA|CISTERNA|VOLQUETE|VEHICULO/.test(nom)) vehiculos++;
                    else if (/MOTOGUADAÑA|MAQUINA|BOMBA|COMPACTADORA|TALADRO|GENERADOR|SOLDADORA/.test(nom)) maquinaria++;
                    else mobiliario++;

                    const cc = (a.area || a.centroCosto || 'Sede Central').replace(/^\d+(\.\d+)*\s*-\s*/, '').trim();
                    if (cc && cc !== '-') {
                        areasMap[cc] = (areasMap[cc] || 0) + 1;
                    }
                });
                const topAreas = Object.keys(areasMap).sort((a, b) => areasMap[b] - areasMap[a]).slice(0, 5);
                areaLabels = topAreas;
                areaVals = topAreas.map(k => areasMap[k]);
            }
        }

        if (computo === null) {
            computo = 0; mobiliario = 0; maquinaria = 0; vehiculos = 0;
        }
        if (!areaLabels || areaLabels.length === 0) {
            areaLabels = [];
            areaVals = [];
        }

        // A. Categorías
        this._createOrUpdate('chart-patri-cat', {
            type: 'doughnut',
            data: {
                labels: ['Cómputo & Tecnología', 'Mobiliario & Enseres', 'Maquinarias & Equipos', 'Vehículos & Flota'],
                datasets: [{
                    data: [computo, mobiliario, maquinaria, vehiculos],
                    backgroundColor: ['#2563eb', '#10b981', '#f59e0b', '#ec4899'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} bienes`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Top Áreas con Activos
        this._createOrUpdate('chart-patri-areas', {
            type: 'bar',
            data: {
                labels: areaLabels.map(l => l.length > 20 ? l.slice(0, 18) + '...' : l),
                datasets: [{
                    label: 'Bienes Asignados',
                    data: areaVals,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderRadius: 6
                }]
            },
            options: {
                plugins: { legend: { display: false } }
            }
        });
    },

    // ── 5. CUADRO MULTIANUAL DE NECESIDADES ──
    renderPresupuesto(presData) {
        let montoBienes = null, montoServicios = null, montoActivos = null;
        let undLabels = null, undVals = null, undMontos = null;

        const cd = presData?.chartData || (presData?.montoBienes !== undefined || presData?.monto23 !== undefined ? presData : null);
        if (cd) {
            montoBienes = cd.montoBienes !== undefined ? cd.montoBienes : (cd.monto23 ?? 0);
            montoServicios = cd.montoServicios !== undefined ? cd.montoServicios : 0;
            montoActivos = cd.montoActivos !== undefined ? cd.montoActivos : (cd.monto26 ?? 0);
            undLabels = cd.topUnidadesLabels ?? [];
            undVals = cd.topUnidadesValues ?? [];
            undMontos = cd.topUnidadesMontos ?? [];
        } else {
            let list = Array.isArray(presData) ? presData : (presData?.data || null);
            if (Array.isArray(list) && list.length > 0) {
                montoBienes = 0; montoServicios = 0; montoActivos = 0;
                const unidadesMap = {};
                const unidadesMontoMap = {};
                list.forEach(i => {
                    const clasif = (i.clasificador || '');
                    const tipo = (i.tipo || '').toUpperCase();
                    const val = Number(i.totalValor || i.precioUnit || 0);
                    if (clasif.includes('2.6')) montoActivos += val;
                    else if (tipo === 'SERVICIO' || clasif.includes('2.3.2')) montoServicios += val;
                    else montoBienes += val;

                    const u = (i.unidad || i.centroCosto || 'Sede Central')
                        .replace(/^SUBGERENCIA DE\s+/i, 'SG. ')
                        .replace(/^GERENCIA DE\s+/i, 'G. ')
                        .replace(/^UNIDAD DE\s+/i, 'U. ')
                        .replace(/^OFICINA DE\s+/i, 'Of. ')
                        .trim();
                    unidadesMap[u] = (unidadesMap[u] || 0) + 1;
                    unidadesMontoMap[u] = (unidadesMontoMap[u] || 0) + val;
                });
                undLabels = Object.keys(unidadesMap).sort((a, b) => unidadesMontoMap[b] - unidadesMontoMap[a]).slice(0, 6);
                undVals = undLabels.map(k => unidadesMap[k]);
                undMontos = undLabels.map(k => Math.round(unidadesMontoMap[k] * 100) / 100);
            }
        }

        if (montoBienes === null && montoServicios === null && montoActivos === null) {
            montoBienes = 0; montoServicios = 0; montoActivos = 0;
        } else {
            montoBienes = montoBienes ?? 0;
            montoServicios = montoServicios ?? 0;
            montoActivos = montoActivos ?? 0;
        }

        if (!undLabels || undLabels.length === 0) {
            undLabels = [];
            undVals = [];
            undMontos = [];
        }

        // A. Tipo de Gasto (Bienes vs Servicios vs Activos)
        this._createOrUpdate('chart-pres-tipo', {
            type: 'doughnut',
            data: {
                labels: ['2.3.1 Bienes y Suministros', '2.3.2 Servicios y Locación', '2.6 Activos / Maquinarias'],
                datasets: [{
                    data: [montoBienes, montoServicios, montoActivos],
                    backgroundColor: ['#2563eb', '#10b981', '#f59e0b'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Top Centros de Costo Solicitantes
        this._createOrUpdate('chart-pres-unidad', {
            type: 'bar',
            data: {
                labels: undLabels,
                datasets: [{
                    label: 'Ítems Programados',
                    data: undVals,
                    backgroundColor: 'rgba(59, 130, 246, 0.75)',
                    borderRadius: 6
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const idx = ctx.dataIndex;
                                const monto = undMontos && undMontos[idx] !== undefined ? ` | Total: S/. ${Number(undMontos[idx]).toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : '';
                                return ` ${ctx.raw} ítems solicitados${monto}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { precision: 0 }
                    }
                }
            }
        });
    },

    // ── 6. TRAZABILIDAD PRESUPUESTAL DEL GASTO ──
    renderSiaf(siafData) {
        const certificacion = 45200000;
        const compromiso = 41800000;
        const devengado = 36900000;
        const girado = 35400000;

        // A. Ciclo de Ejecución en Barra
        this._createOrUpdate('chart-siaf-fases', {
            type: 'bar',
            data: {
                labels: ['1. Certificación', '2. Compromiso', '3. Devengado', '4. Girado / Pago'],
                datasets: [{
                    label: 'Monto en Fase (S/.)',
                    data: [certificacion, compromiso, devengado, girado],
                    backgroundColor: ['#2563eb', '#3b82f6', '#10b981', '#059669'],
                    borderRadius: 8
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
                        }
                    }
                }
            }
        });

        // B. Eficacia de Devengado vs Certificado
        const devengadoPct = Math.round((devengado / certificacion) * 100);
        const pendientePct = 100 - devengadoPct;

        this._createOrUpdate('chart-siaf-ratio', {
            type: 'doughnut',
            data: {
                labels: [`Ejecutado (${devengadoPct}%)`, `Pendiente (${pendientePct}%)`],
                datasets: [{
                    data: [devengadoPct, pendientePct],
                    backgroundColor: ['#10b981', 'rgba(100, 116, 139, 0.2)'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: { legend: { position: 'bottom' } },
                cutout: '72%'
            }
        });
    },

    // ── 7. FINANZAS & EJECUCIÓN PRESUPUESTAL ──
    // ── 7. FINANZAS & EJECUCIÓN PRESUPUESTAL ──
    renderFinanzas(filtros = {}) {
        const histData = {
            '2020': { oc: 168, os: 4147, monto: 21585243.12 },
            '2021': { oc: 280, os: 5392, monto: 23048810.41 },
            '2022': { oc: 326, os: 7436, monto: 31088137.48 },
            '2023': { oc: 347, os: 5343, monto: 40410659.83 },
            '2024': { oc: 140, os: 6835, monto: 25337150.23 },
            '2025': { oc: 273, os: 4745, monto: 32118525.15 },
            '2026': { oc: 189, os: 2400, monto: 33690824.80 }
        };

        const anioFiltro = filtros.anio || 'TODOS';
        const tipoFiltro = filtros.tipo || 'TODOS';

        let anios = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];
        if (anioFiltro && anioFiltro !== 'TODOS') {
            anios = anios.filter(y => y === anioFiltro);
            if (anios.length === 0) anios = [anioFiltro];
        }

        const labels = anios.map(y => y === '2026' ? '2026 (En Curso)' : y);
        const dataOC = anios.map(y => histData[y] ? histData[y].oc : 0);
        const dataOS = anios.map(y => histData[y] ? histData[y].os : 0);
        const dataMonto = anios.map(y => {
            if (!histData[y]) return 0;
            if (tipoFiltro === 'OC') return Number((histData[y].monto * 0.38).toFixed(2));
            if (tipoFiltro === 'OS') return Number((histData[y].monto * 0.62).toFixed(2));
            return histData[y].monto;
        });

        const datasetsBarra = [];
        if (tipoFiltro === 'TODOS' || tipoFiltro === 'OC') {
            datasetsBarra.push({
                label: 'Bienes (O/C)',
                data: dataOC,
                backgroundColor: '#2563eb',
                borderRadius: 4
            });
        }
        if (tipoFiltro === 'TODOS' || tipoFiltro === 'OS') {
            datasetsBarra.push({
                label: 'Servicios (O/S)',
                data: dataOS,
                backgroundColor: '#10b981',
                borderRadius: 4
            });
        }

        this._createOrUpdate('chart-fin-ejecucion', {
            type: 'bar',
            data: {
                labels,
                datasets: datasetsBarra
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.raw || 0).toLocaleString()} órdenes`
                        }
                    }
                }
            }
        });

        this._createOrUpdate('chart-fin-tendencia', {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: tipoFiltro === 'OC' ? 'Bienes O/C (S/.)' : (tipoFiltro === 'OS' ? 'Servicios O/S (S/.)' : 'Total Ejecutado Anual (S/.)'),
                    data: dataMonto,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.15)',
                    borderWidth: 3,
                    pointRadius: 5,
                    pointBackgroundColor: '#2563eb',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Total: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : (v / 1000).toFixed(0) + 'k')
                        }
                    }
                }
            }
        });
    },

    // ── 8. HISTORIAL & AUDITORÍA ──
    renderAuditoria(auditLogs) {
        const isFilteredCall = Array.isArray(auditLogs);
        let list = auditLogs;

        const modulosCanonicos = [
            'Personal & Locadores',
            'Logística & OC/OS',
            'Patrimonio & Activos',
            'Padrón Proveedores',
            'Cuadro Necesidades',
            'Presupuesto & Finanzas',
            'Seguridad & Acceso'
        ];

        const modCount = {};
        modulosCanonicos.forEach(m => { modCount[m] = 0; });
        const yearCount = { '2020': 0, '2021': 0, '2022': 0, '2023': 0, '2024': 0, '2025': 0, '2026': 0 };

        if (Array.isArray(list) && list.length > 0) {
            list.forEach(item => {
                const m = item.modulo || item.Modulo || 'General';
                const matchMod = modulosCanonicos.find(c => m.toLowerCase().includes(c.toLowerCase().split(' ')[0])) || m;
                modCount[matchMod] = (modCount[matchMod] || 0) + 1;

                const y = String(item.anio || '2026');
                if (yearCount[y] !== undefined) yearCount[y]++;
            });
        }

        this._createOrUpdate('chart-audit-modulos', {
            type: 'bar',
            data: {
                labels: Object.keys(modCount),
                datasets: [{
                    label: 'Operaciones Auditadas',
                    data: Object.values(modCount),
                    backgroundColor: '#0284c7',
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} operaciones`
                        }
                    }
                }
            }
        });

        this._createOrUpdate('chart-audit-actividad', {
            type: 'line',
            data: {
                labels: Object.keys(yearCount),
                datasets: [{
                    label: 'Modificaciones por Año Fiscal',
                    data: Object.values(yearCount),
                    borderColor: '#0284c7',
                    backgroundColor: 'rgba(2, 132, 199, 0.15)',
                    borderWidth: 2.5,
                    pointRadius: 5,
                    pointBackgroundColor: '#0284c7',
                    fill: true,
                    tension: 0.35
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Año ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString()} registros auditados`
                        }
                    }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    },

    // ── 9. TESORERÍA & RECAUDACIÓN (INGRESOS TUPA / DESMONTE / LOZAS) ──
    renderTesoreria(tesData) {
        let cd = tesData?.chartData || (tesData?.categorias ? tesData : null);
        let categorias = cd?.categorias || { desmonte: 0, lozas: 0, tupa: 0, arbitrios: 0 };
        let mesesLabels = cd?.mesesLabels || ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
        let mesesMontos = cd?.mesesMontos || new Array(12).fill(0);
        let mediosLabels = cd?.mediosLabels || ['Efectivo', 'Tarjeta (POS)', 'Transferencia', 'Yape / Plin'];
        let mediosMontos = cd?.mediosMontos || [0, 0, 0, 0];

        // A. Distribución por Concepto (Desmonte, Lozas, TUPA, Arbitrios)
        this._createOrUpdate('chart-tes-conceptos', {
            type: 'doughnut',
            data: {
                labels: ['Levantamiento de Desmonte', 'Alquiler Lozas & Deportes', 'TUPA & Trámites', 'Arbitrios & Servicios'],
                datasets: [{
                    data: [categorias.desmonte ?? 0, categorias.lozas ?? 0, categorias.tupa ?? 0, categorias.arbitrios ?? 0],
                    backgroundColor: ['#f59e0b', '#10b981', '#2563eb', '#8b5cf6'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                cutout: '65%'
            }
        });

        // B. Evolución Mensual de Recaudación en Caja
        this._createOrUpdate('chart-tes-tendencia', {
            type: 'bar',
            data: {
                labels: mesesLabels,
                datasets: [{
                    label: 'Recaudación Mensual (S/.)',
                    data: mesesMontos,
                    backgroundColor: '#10b981',
                    borderRadius: 6
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Recaudado: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)
                        }
                    }
                }
            }
        });

        // C. Medios de Pago
        this._createOrUpdate('chart-tes-medios', {
            type: 'doughnut',
            data: {
                labels: mediosLabels,
                datasets: [{
                    data: mediosMontos,
                    backgroundColor: ['#0284c7', '#3b82f6', '#6366f1', '#ec4899'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                cutout: '60%'
            }
        });
    },

    // ── 10. CONTRATACIONES DEL ESTADO (SEACE / OSCE) ──
    renderOsce(osceData) {
        let cd = osceData?.chartData || osceData;
        let objetosLabels = cd?.objetosLabels || ['Obras Públicas', 'Servicios', 'Bienes', 'Consultorías'];
        let objetosMontos = cd?.objetosMontos || [0, 0, 0, 0];
        let estadosLabels = cd?.estadosLabels || ['Adjudicado', 'En Ejecución', 'Convocado', 'En Evaluación', 'Desierto'];
        let estadosCounts = cd?.estadosCounts || [0, 0, 0, 0, 0];
        let aniosLabels = cd?.aniosLabels || ['2023', '2024', '2025', '2026'];
        let aniosMontos = cd?.aniosMontos || [0, 0, 0, 0];

        // A. Inversión por Objeto (Obras, Servicios, Bienes, Consultoría)
        this._createOrUpdate('chart-osce-objetos', {
            type: 'doughnut',
            data: {
                labels: objetosLabels,
                datasets: [{
                    data: objetosMontos,
                    backgroundColor: ['#f59e0b', '#0284c7', '#2563eb', '#8b5cf6'],
                    borderWidth: 2,
                    borderColor: 'transparent'
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                cutout: '62%'
            }
        });

        // B. Estado de Procesos SEACE
        this._createOrUpdate('chart-osce-estados', {
            type: 'bar',
            data: {
                labels: estadosLabels,
                datasets: [{
                    label: 'Cantidad de Procesos',
                    data: estadosCounts,
                    backgroundColor: ['#10b981', '#3b82f6', '#0284c7', '#f59e0b', '#ef4444'],
                    borderRadius: 6
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${ctx.raw} procesos SEACE`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });

        // C. Evolución Multianual de Licitaciones
        this._createOrUpdate('chart-osce-anios', {
            type: 'line',
            data: {
                labels: aniosLabels,
                datasets: [{
                    label: 'Monto Licitado (S/.)',
                    data: aniosMontos,
                    borderColor: '#0284c7',
                    backgroundColor: 'rgba(2, 132, 199, 0.12)',
                    borderWidth: 3,
                    pointRadius: 5,
                    pointBackgroundColor: '#0284c7',
                    fill: true,
                    tension: 0.35
                }]
            },
            options: {
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` Año ${ctx.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => 'S/. ' + (v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : (v / 1000).toFixed(0) + 'k')
                        }
                    }
                }
            }
        });
    },

    // ── 11. PRESUPUESTO INSTITUCIONAL POR ÁREA & SUBGERENCIA ──
    renderPresupuestoAreas(areaData) {
        // Si SigaPresupuestoAreas ya tiene datos cargados y no se pasó data explícita, delegar a su renderCharts sincronizado
        if (!areaData && window.SigaPresupuestoAreas && window.SigaPresupuestoAreas.state && window.SigaPresupuestoAreas.state.data) {
            const filtered = window.SigaPresupuestoAreas.getFilteredList();
            window.SigaPresupuestoAreas.renderCharts(window.SigaPresupuestoAreas.state.data, filtered);
            return;
        }

        const res = areaData || window._sigaPresAreasCache || null;
        const gerencias = res?.gerencias || [];

        const topItems = gerencias.slice(0, 8);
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

        // A. Comparativo Multianual por Gerencia (2024 vs 2025 vs 2026)
        this._createOrUpdate('chart-area-multianual', {
            type: 'bar',
            data: {
                labels,
                datasets: [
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
                ]
            },
            options: {
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => v >= 1000000 ? `S/. ${(v / 1000000).toFixed(1)}M` : `S/. ${(v / 1000).toFixed(0)}k`
                        }
                    }
                }
            }
        });

        // B. Estacionalidad y Ejecución Mensual del Presupuesto
        const mesesLabels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
        let mesesValores = new Array(12).fill(0);
        if (res?.chartMensual?.valores && res.chartMensual.valores.length === 12) {
            mesesValores = res.chartMensual.valores;
        }

        this._createOrUpdate('chart-area-mensual', {
            type: 'line',
            data: {
                labels: mesesLabels,
                datasets: [{
                    label: 'Acumulado Mensual (2024 - 2026)',
                    data: mesesValores,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    borderWidth: 2.5,
                    pointBackgroundColor: '#10b981',
                    pointRadius: 4,
                    tension: 0.35,
                    fill: true
                }]
            },
            options: {
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: S/. ${Number(ctx.raw || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (v) => v >= 1000000 ? `S/. ${(v / 1000000).toFixed(1)}M` : `S/. ${(v / 1000).toFixed(0)}k`
                        }
                    }
                }
            }
        });
    }
};

// Al volver a una vista se redibuja sin pasar datos: se usan los últimos que llegaron del servidor
['renderLocadores', 'renderLogistica', 'renderProveedores', 'renderPatrimonio', 'renderPresupuesto', 'renderTesoreria', 'renderOsce', 'renderAuditoria'].forEach(nombre => {
    const dibujar = SigaCharts[nombre];
    let ultimos;
    SigaCharts[nombre] = function(datos) {
        if (datos) ultimos = datos;
        return dibujar.call(this, datos || ultimos);
    };
});

window.SigaCharts = SigaCharts;
