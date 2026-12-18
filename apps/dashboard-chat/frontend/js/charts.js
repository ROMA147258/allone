// --- MOTOR DE GRÁFICAS Y ANALÍTICAS (GDA - EcoMCLR) ---
// Sincronización Universal, Base en Cero Estricta y Renderizado Espejo

window.renderizarDashboard = function(solicitudes) {
    const rawList = (Array.isArray(solicitudes)) ? solicitudes : [];
    const dataList = rawList.map(s => {
        const estRaw = String(s.estado || '').toUpperCase().trim();
        let estadoNorm = 'Pendiente';
        if (estRaw.includes('PROCESO') || estRaw.includes('RUTA') || estRaw.includes('CUADRILLA')) estadoNorm = 'En Proceso';
        else if (estRaw.includes('ATENDID') || estRaw.includes('COMPLETAD') || estRaw.includes('RESUELT')) estadoNorm = 'Completado';

        let subNorm = s.subgerencia || 'LIMPIEZA';
        if (subNorm === 'LIMPIEZA') {
            const txt = `${s.tipo_servicio || ''} ${s.area || ''} ${s.subarea || ''} ${s.detalle || ''}`.toLowerCase();
            if (txt.includes('poda') || txt.includes('árbol') || txt.includes('arbol') || txt.includes('grass') || txt.includes('jardin') || txt.includes('jardín') || txt.includes('siembra') || txt.includes('herbácea') || txt.includes('herbacea') || txt.includes('tronco') || txt.includes('rama') || txt.includes('vivero')) {
                subNorm = 'AREAS_VERDES';
            } else if (txt.includes('recicla') || txt.includes('orgánico') || txt.includes('organico') || txt.includes('compost') || txt.includes('ecoparque') || txt.includes('denuncia') || txt.includes('clandestino') || txt.includes('fiscaliz')) {
                subNorm = 'GESTION_AMBIENTAL';
            }
        }
        return { ...s, estado: estadoNorm, subgerencia: subNorm };
    });
    
    // Contadores de estados dinámicos sincronizados con filtros
    let total = dataList.length;
    let pendientes = dataList.filter(s => s.estado === 'Pendiente').length;
    let proceso = dataList.filter(s => s.estado === 'En Proceso').length;
    let completados = dataList.filter(s => s.estado === 'Completado').length;
    let tasaEfectividad = total > 0 ? Math.round((completados / total) * 100) : 0;

    // Actualizar KPIs en el DOM si existen
    if (document.getElementById('kpi-total')) document.getElementById('kpi-total').innerText = total.toLocaleString();
    if (document.getElementById('kpi-pendiente')) document.getElementById('kpi-pendiente').innerText = pendientes.toLocaleString();
    if (document.getElementById('kpi-proceso')) document.getElementById('kpi-proceso').innerText = proceso.toLocaleString();
    if (document.getElementById('kpi-completado')) document.getElementById('kpi-completado').innerText = completados.toLocaleString();
    
    const trendTasa = document.getElementById('trend-tasa');
    if (trendTasa) {
        trendTasa.innerHTML = `<i class="fa-solid fa-chart-line"></i> ${tasaEfectividad}% efectividad`;
    }

    const isLight = document.body.classList.contains('light-theme');
    Chart.defaults.color = isLight ? '#04213c' : '#ffffff';
    Chart.defaults.borderColor = isLight ? '#cbd5e1' : 'rgba(180, 194, 209, 0.20)';
    Chart.defaults.font.family = "'IBM Plex Sans', system-ui, sans-serif";
    Chart.defaults.font.weight = '600';

    // Función para reiniciar canvas y evitar bugs de superposición de Chart.js
    function resetCanvas(id) {
        const canvas = document.getElementById(id);
        if (canvas) {
            const parent = canvas.parentNode;
            const newCanvas = document.createElement('canvas');
            newCanvas.id = id;
            parent.replaceChild(newCanvas, canvas);
        } else {
            let wrapper = null;
            if (id.startsWith('canvas-')) {
                const customId = id.replace('canvas-', '');
                const panel = document.getElementById(customId);
                if (panel) wrapper = panel.querySelector('[data-chart-body]');
            } else {
                const panelId = id.replace('chart-', 'container-');
                const panel = document.getElementById(panelId);
                if (panel) wrapper = panel.querySelector('[data-chart-body]');
            }
            if (wrapper) {
                wrapper.innerHTML = `<canvas id="${id}"></canvas>`;
            }
        }
    }

    // Configuración guardada desde el Editor (Builder)
    const dashConfig = JSON.parse(localStorage.getItem('dashboardConfig')) || {
        chartServiciosType: 'bar',
        chartEstadosType: 'doughnut',
        chartTendenciaType: 'line',
        chartSubgerenciasType: 'bar',
        chartBalanceEcoType: 'pie',
        orderDashboard: [],
        orderAnaliticas: [],
        sizes: {},
        customCharts: {}
    };

    // ─── APLICAR TAMAÑOS GUARDADOS DESDE EL EDITOR ───
    function applyPanelSizes() {
        if (!dashConfig.sizes) return;
        Object.entries(dashConfig.sizes).forEach(([id, sz]) => {
            const el = document.getElementById(id);
            if (!el || !sz) return;

            const isInsideGrid = el.closest('.charts-grid');
            if (!isInsideGrid) {
                if (sz.flexBasis) {
                    el.style.flex = `0 0 ${sz.flexBasis}`;
                    el.style.width = sz.flexBasis;
                    el.style.maxWidth = '100%';
                } else if (sz.w) {
                    el.style.flex = `0 0 ${sz.w}`;
                    el.style.width = sz.w;
                    el.style.maxWidth = '100%';
                }
            } else {
                el.style.width = '100%';
                el.style.maxWidth = '100%';
            }

            if (sz.h) {
                el.style.height = sz.h;
                el.style.display = 'flex';
                el.style.flexDirection = 'column';
                el.style.overflow = 'hidden';
                const body = el.querySelector('[data-chart-body]');
                if (body) {
                    body.style.flex = '1';
                    body.style.minHeight = '0';
                    body.style.height = 'auto';
                }
            }
        });
    }

    // ─── INYECTAR CUSTOM CHARTS SI EXISTEN EN EL CONFIG ───
    if (dashConfig.customCharts) {
        const grid1 = document.getElementById('grid-dashboard') || document.querySelector('.charts-grid');
        if (grid1) {
            const isBuilder = window.location.pathname.includes('builder.html') || !!document.querySelector('#btn-open-add-chart');
            Object.entries(dashConfig.customCharts).forEach(([id, config]) => {
                if (!document.getElementById(id)) {
                    let html = '';
                    if (isBuilder) {
                        html = `
                            <div class="edit-panel" id="${id}" draggable="true" data-section="dashboard" style="width:calc(50% - 12px);">
                                <button class="btn-remove-panel" title="Quitar gráfica"><i class="fa-solid fa-trash"></i></button>
                                <div class="type-toolbar" data-group="${id}Type">
                                    <span class="toolbar-label">Tipo:</span>
                                    <button class="tp-btn ${config.type==='bar'?'active':''}" data-type="bar" title="Barras Verticales"><i class="fa-solid fa-chart-simple"></i></button>
                                    <button class="tp-btn ${config.type==='horizontalBar'?'active':''}" data-type="horizontalBar" title="Barras Horizontales"><i class="fa-solid fa-bars-staggered"></i></button>
                                    <button class="tp-btn ${config.type==='line'?'active':''}" data-type="line" title="Línea"><i class="fa-solid fa-chart-line"></i></button>
                                    <button class="tp-btn ${config.type==='area'?'active':''}" data-type="area" title="Área"><i class="fa-solid fa-chart-area"></i></button>
                                    <button class="tp-btn ${config.type==='doughnut'?'active':''}" data-type="doughnut" title="Dona"><i class="fa-solid fa-circle-notch"></i></button>
                                    <button class="tp-btn ${config.type==='pie'?'active':''}" data-type="pie" title="Pastel"><i class="fa-solid fa-chart-pie"></i></button>
                                    <button class="tp-btn ${config.type==='polarArea'?'active':''}" data-type="polarArea" title="Polar"><i class="fa-solid fa-circle-nodes"></i></button>
                                    <button class="tp-btn ${config.type==='funnel'?'active':''}" data-type="funnel" title="Embudo"><i class="fa-solid fa-filter"></i></button>
                                    <button class="tp-btn ${config.type==='treemap'?'active':''}" data-type="treemap" title="Mapa de árbol"><i class="fa-solid fa-border-all"></i></button>
                                    <button class="tp-btn ${config.type==='table'?'active':''}" data-type="table" title="Tabla"><i class="fa-solid fa-table"></i></button>
                                    <button class="tp-btn ${config.type==='kpi'?'active':''}" data-type="kpi" title="KPI"><i class="fa-solid fa-square-poll-vertical"></i></button>
                                </div>
                                <div class="chart-header"><h2>${config.title}</h2></div>
                                <div data-chart-body style="height:320px;position:relative;overflow:auto;" id="inner-${id}">
                                    <canvas id="canvas-${id}"></canvas>
                                </div>
                                <div class="drag-hint"><i class="fa-solid fa-grip-dots-vertical"></i> Arrastra para mover o redimensionar</div>
                                <div class="rh nw"></div><div class="rh n"></div><div class="rh ne"></div>
                                <div class="rh w"></div><div class="rh e"></div>
                                <div class="rh sw"></div><div class="rh s"></div><div class="rh se"></div>
                            </div>
                        `;
                    } else {
                        html = `
                            <div class="chart-container" id="${id}" style="flex: 0 0 calc(50% - 12px); width: calc(50% - 12px);">
                                <div class="chart-header">
                                    <h2><i class="fa-solid fa-chart-line"></i> ${config.title}</h2>
                                    <span class="subtitle">Gráfica personalizada</span>
                                </div>
                                <div data-chart-body style="position:relative; height:320px; width:100%; overflow:auto;" id="inner-${id}">
                                    <canvas id="canvas-${id}"></canvas>
                                </div>
                            </div>
                        `;
                    }
                    grid1.insertAdjacentHTML('beforeend', html);
                }
            });
        }
    }

    // ─── REORDENAR PANELES EN EL DASHBOARD Y ANALÍTICAS ───
    if (dashConfig.orderDashboard?.length) {
        const gridDash = document.getElementById('grid-dashboard') || document.querySelector('.charts-grid');
        if (gridDash) {
            dashConfig.orderDashboard.forEach(id => {
                const el = document.getElementById(id);
                if (el && el.parentElement === gridDash) gridDash.appendChild(el);
            });
        }
    }

    if (dashConfig.orderAnaliticas?.length) {
        const analiGrid = document.getElementById('grid-analiticas') || document.getElementById('analiticas-grid');
        if (analiGrid) {
            dashConfig.orderAnaliticas.forEach(id => {
                const el = document.getElementById(id);
                if (el && el.parentElement === analiGrid) analiGrid.appendChild(el);
            });
        }
    }

    applyPanelSizes();

    // ─── PALETA OFICIAL GOBERNA HIGH-TECH (ÁMBAR DORADO & AZUL NOCHE) ───
    const brightGreenPalette = [
        '#f5af31', // Ámbar Dorado Primario Goberna
        '#ffbf47', // Ámbar Claro Vibrante
        '#38bdf8', // Azul Cielo / Cyan Técnico
        '#10b981', // Verde Esmeralda Éxito
        '#b4c2d1', // Gris Azulado Suave
        '#60a5fa', // Azul Cobalto
        '#fbbf24', // Amarillo Dorado
        '#34d399', // Menta
        '#f97316', // Naranja Alerta
        '#a78bfa', // Lavanda Institucional
        '#0284c7'  // Azul Océano Profundo
    ];

    // ─── RENDERIZADOR UNIVERSAL DE VISUALIZACIONES (BASE ESTRICTA EN CERO) ───
    function renderUniversalChart(canvasId, rawType, labels, rawData, titleText, customPalette) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        const innerEl = canvas.parentElement;
        if (!innerEl) return null;

        // Limpiar wrappers previos de tabla o KPI
        const oldWrap = innerEl.querySelector('.table-wrapper-dynamic, .kpi-wrapper-dynamic');
        if (oldWrap) oldWrap.remove();
        canvas.style.display = '';

        const type = rawType || 'bar';
        const palette = customPalette || brightGreenPalette;
        const safeLabels = Array.isArray(labels) && labels.length > 0 ? labels : ['Sin registros'];
        const safeRawData = Array.isArray(rawData) && rawData.length > 0 ? rawData : [0];
        const cleanData = safeRawData.map(v => Math.max(0, Number(v) || 0));
        labels = safeLabels;

        // 1. Tipo: TABLA DE DATOS
        if (type === 'table') {
            canvas.style.display = 'none';
            const sum = cleanData.reduce((a, b) => a + b, 0) || 1;
            let html = `
                <div class="table-wrapper-dynamic" style="width:100%;height:100%;overflow:auto;">
                    <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
                        <thead>
                            <tr style="background:var(--bg-main);position:sticky;top:0;z-index:2;">
                                <th style="padding:10px;text-align:left;border-bottom:1px solid var(--card-border);color:var(--green-mint);font-weight:700;">Categoría</th>
                                <th style="padding:10px;text-align:center;border-bottom:1px solid var(--card-border);color:var(--green-mint);font-weight:700;">Cantidad</th>
                                <th style="padding:10px;text-align:right;border-bottom:1px solid var(--card-border);color:var(--green-mint);font-weight:700;">% del Total</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / sum) * 100).toFixed(1);
                html += `
                    <tr>
                        <td style="padding:9px 10px;border-bottom:1px solid var(--card-border);color:var(--text-primary);"><i class="fa-solid fa-circle" style="font-size:7px; color:${palette[i % palette.length]}; margin-right:6px;"></i>${l}</td>
                        <td style="padding:9px 10px;border-bottom:1px solid var(--card-border);color:var(--text-primary);text-align:center;font-weight:700;">${val}</td>
                        <td style="padding:9px 10px;border-bottom:1px solid var(--card-border);color:var(--green-mint);text-align:right;font-weight:700;">${pct}%</td>
                    </tr>
                `;
            });
            html += `</tbody></table></div>`;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // 2. Tipo: TARJETA KPI DESTACADA
        if (type === 'kpi') {
            canvas.style.display = 'none';
            const sum = cleanData.reduce((a, b) => a + b, 0);
            innerEl.insertAdjacentHTML('beforeend', `
                <div class="kpi-wrapper-dynamic" style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;flex-direction:column;gap:8px;padding:20px;text-align:center;">
                    <div style="font-family:var(--f-display);font-size:13px;color:var(--ambar);font-weight:700;text-transform:uppercase;letter-spacing:.08em;">${titleText}</div>
                    <div style="font-family:var(--f-display);font-size:52px;font-weight:700;line-height:1;background:linear-gradient(135deg, #f5af31, #ffbf47);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${sum.toLocaleString()}</div>
                    <div style="font-size:12.5px;color:var(--suave);font-weight:600;"><i class="fa-solid fa-check-double" style="color:var(--ambar);"></i> Atenciones Registradas</div>
                </div>
            `);
            return null;
        }

        // 3. Tipo: EMBUDO (Funnel) – renderizado con HTML puro
        if (type === 'funnel') {
            canvas.style.display = 'none';
            const total = cleanData.reduce((a, b) => a + b, 0) || 1;
            const maxVal = Math.max(...cleanData) || 1;
            const colors = palette;
            let html = `<div class="kpi-wrapper-dynamic" style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;padding:16px 8px;gap:3px;overflow:auto;">`;
            labels.forEach((lbl, i) => {
                const val = cleanData[i] || 0;
                const pct = Math.round((val / maxVal) * 100);
                const pctTotal = ((val / total) * 100).toFixed(1);
                const col = colors[i % colors.length];
                const widthCss = Math.max(22, pct) + '%';
                html += `
                    <div style="display:flex;align-items:center;gap:8px;width:100%;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-secondary);min-width:32px;text-align:right;">${pctTotal}%</div>
                        <div style="flex:1;display:flex;justify-content:center;">
                            <div style="height:34px;width:${widthCss};background:${col}dd;border-radius:6px;display:flex;align-items:center;justify-content:center;transition:width .4s ease;min-width:60px;position:relative;overflow:hidden;">
                                <span style="font-size:11.5px;font-weight:800;color:#042f2e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8px;max-width:100%;">${lbl}</span>
                            </div>
                        </div>
                        <div style="font-size:11px;font-weight:700;color:var(--text-primary);min-width:28px;">${val}</div>
                    </div>`;
            });
            html += '</div>';
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // 4. Tipo: TREEMAP – renderizado con HTML puro (mosaico proporcional)
        if (type === 'treemap') {
            canvas.style.display = 'none';
            const total = cleanData.reduce((a, b) => a + b, 0) || 1;
            const sorted = labels.map((l, i) => ({ l, v: cleanData[i] || 0 })).sort((a, b) => b.v - a.v);
            const maxSorted = (sorted[0] && sorted[0].v) ? sorted[0].v : 1;
            let html = `<div class="kpi-wrapper-dynamic" style="display:flex;flex-wrap:wrap;align-content:flex-start;width:100%;height:100%;padding:8px;gap:4px;overflow:auto;">`;
            sorted.forEach((item, i) => {
                const col = palette[i % palette.length];
                const pct = ((item.v / total) * 100).toFixed(1);
                const flex = Math.max(60, Math.round((item.v / maxSorted) * 44));
                html += `
                    <div style="flex: ${flex} ${flex} ${flex}px;min-width:60px;max-width:45%;height:auto;min-height:54px;
                         background:${col}cc;border-radius:8px;display:flex;flex-direction:column;align-items:center;
                         justify-content:center;padding:6px 4px;box-sizing:border-box;overflow:hidden;cursor:default;"
                         title="${item.l}: ${item.v}">
                        <div style="font-size:11px;font-weight:800;color:#042f2e;text-align:center;word-break:break-word;
                             line-height:1.2;max-height:2.4em;overflow:hidden;">${item.l}</div>
                        <div style="font-size:13px;font-weight:900;color:#042f2e;margin-top:2px;">${item.v}</div>
                        <div style="font-size:9.5px;color:#064e3b;font-weight:700;">${pct}%</div>
                    </div>`;
            });
            html += '</div>';
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // 5. Tipo: GAUGE (Medidor Semicircular)
        if (type === 'gauge') {
            const totalGauge = cleanData.reduce((a, b) => a + b, 0);
            const gaugeData = totalGauge > 0 ? cleanData : [1];
            const gaugeLabels = totalGauge > 0 ? labels : ['Sin datos'];
            const gaugeColors = totalGauge > 0 ? labels.map((_, i) => palette[i % palette.length]) : ['#334155'];
            return new Chart(canvas, {
                type: 'doughnut',
                data: {
                    labels: gaugeLabels,
                    datasets: [{
                        data: gaugeData,
                        backgroundColor: gaugeColors,
                        borderWidth: 2,
                        circumference: 180,
                        rotation: 270,
                        cutout: '68%'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: isLight ? '#000000' : '#ffffff',
                                font: { weight: '700', size: 12 }
                            }
                        }
                    }
                }
            });
        }

        const isArea = type === 'area';
        const isHoriz = type === 'horizontalBar';
        const isScatter = type === 'scatter';
        const isRadial = ['doughnut', 'pie', 'polarArea', 'radar'].includes(type);

        let renderType = 'bar';
        if (isHoriz) renderType = 'bar';
        else if (isArea || type === 'line') renderType = 'line';
        else if (isScatter) renderType = 'scatter';
        else if (isRadial) renderType = type;
        else renderType = 'bar';

        // Evitar lienzo vacío en gráficos radiales cuando todos los valores son 0
        const sumClean = cleanData.reduce((a, b) => a + b, 0);
        let finalData = cleanData;
        if (isScatter) {
            finalData = labels.map((l, i) => ({ x: i + 1, y: cleanData[i] }));
        } else if (['doughnut', 'pie', 'polarArea'].includes(renderType) && sumClean === 0) {
            finalData = labels.map(() => 1);
        }

        const options = {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 650,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    display: isRadial,
                    labels: {
                        padding: 12,
                        usePointStyle: true,
                        color: isLight ? '#000000' : '#ffffff',
                        font: { weight: '700', size: 12 }
                    }
                },
                tooltip: {
                    padding: 10,
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(13, 38, 28, 0.96)',
                    titleColor: isLight ? '#166534' : '#4ade80',
                    bodyColor: isLight ? '#000000' : '#ffffff',
                    borderColor: isLight ? '#cbd5e1' : '#26634a',
                    borderWidth: 1
                }
            }
        };

        // Configuración específica de animación y escalas según orientación
        if (isHoriz) {
            // ─── BARRAS HORIZONTALES: CRECEN DE IZQUIERDA A DERECHA (X=0 ➔ POSITIVO) ───
            options.indexAxis = 'y';
            options.scales = {
                x: {
                    beginAtZero: true,
                    min: 0,
                    grid: {
                        color: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(52, 211, 153, 0.12)',
                        borderColor: isLight ? '#cbd5e1' : '#26634a'
                    },
                    ticks: {
                        beginAtZero: true,
                        precision: 0,
                        color: isLight ? '#000000' : '#ffffff',
                        font: { size: 11.5, weight: '700' }
                    }
                },
                y: {
                    grid: { display: false },
                    ticks: {
                        color: isLight ? '#000000' : '#ffffff',
                        font: { size: 12, weight: '700' }
                    }
                }
            };
            options.animations = {
                x: {
                    from: (ctx) => (ctx.chart.scales.x ? ctx.chart.scales.x.getPixelForValue(0) : undefined)
                }
            };
        } else if (!isRadial) {
            // ─── BARRAS VERTICALES: CRECEN DE ABAJO HACIA ARRIBA (Y=0 ➔ POSITIVO) ───
            options.indexAxis = 'x';
            options.scales = {
                x: {
                    grid: { display: false },
                    ticks: {
                        color: isLight ? '#000000' : '#ffffff',
                        font: { size: 12, weight: '700' }
                    }
                },
                y: {
                    beginAtZero: true,
                    min: 0,
                    grid: {
                        color: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(52, 211, 153, 0.12)',
                        borderColor: isLight ? '#cbd5e1' : '#26634a'
                    },
                    ticks: {
                        beginAtZero: true,
                        precision: 0,
                        color: isLight ? '#000000' : '#ffffff',
                        font: { size: 11.5, weight: '700' }
                    }
                }
            };
            options.animations = {
                y: {
                    from: (ctx) => (ctx.chart.scales.y ? ctx.chart.scales.y.getPixelForValue(0) : undefined)
                }
            };
        }

        const ds = {
            label: 'Atenciones Ambientales',
            data: finalData,
            base: 0, // Fuerza anclaje exacto en cero
            backgroundColor: isArea 
                ? 'rgba(74, 222, 128, 0.28)' 
                : (isRadial || isHoriz 
                    ? labels.map((_, i) => palette[i % palette.length] + 'e6') 
                    : labels.map((_, i) => palette[i % palette.length] + 'd9')),
            borderColor: isRadial || isHoriz 
                ? labels.map((_, i) => palette[i % palette.length]) 
                : (isArea ? '#4ade80' : labels.map((_, i) => palette[i % palette.length])),
            borderWidth: 2,
            borderRadius: 6,
            fill: isArea,
            tension: isArea ? 0.35 : 0
        };

        return new Chart(canvas, {
            type: renderType,
            data: { labels, datasets: [ds] },
            options
        });
    }

    // ─── 1. GRÁFICA: SERVICIOS AMBIENTALES SOLICITADOS ───
    const conteoServicios = {};
    dataList.forEach(s => {
        const tipo = s.tipo_servicio || 'Otros';
        conteoServicios[tipo] = (conteoServicios[tipo] || 0) + 1;
    });

    if (window.chartServicios) window.chartServicios.destroy();
    resetCanvas('chart-servicios');
    const typeServicios = dashConfig.chartServiciosType || 'bar';
    window.chartServicios = renderUniversalChart(
        'chart-servicios',
        typeServicios,
        Object.keys(conteoServicios),
        Object.values(conteoServicios),
        'Servicios Ambientales'
    );

    // ─── 2. GRÁFICA: ESTADO DE SOLICITUDES ───
    if (window.chartEstados) window.chartEstados.destroy();
    resetCanvas('chart-estados');
    const typeEstados = dashConfig.chartEstadosType || 'doughnut';
    window.chartEstados = renderUniversalChart(
        'chart-estados',
        typeEstados,
        ['Pendiente', 'En Proceso', 'Completado'],
        [pendientes, proceso, completados],
        'Estado Operativo',
        ['#ef4444', '#f59e0b', '#4ade80']
    );

    // ─── 3. FEED DE ACTIVIDAD EN TIEMPO REAL ───
    const feedContainer = document.getElementById('activity-feed-container');
    if (feedContainer) {
        if (dataList.length === 0) {
            feedContainer.innerHTML = '<p style="text-align:center; padding: 24px; color: var(--text-secondary);">No hay atenciones registradas en esta subgerencia.</p>';
        } else {
            const ultimos = dataList.slice(0, 5);
            let htmlFeed = '';
            
            ultimos.forEach((s, idx) => {
                let colorClass = 'bg-red';
                let iconClass = 'fa-triangle-exclamation';

                if (s.estado === 'En Proceso') {
                    colorClass = 'bg-amber';
                    iconClass = 'fa-truck-pickup';
                } else if (s.estado === 'Completado') {
                    colorClass = 'bg-mint';
                    iconClass = 'fa-circle-check';
                }

                const subInfo = (window.CATALOGO_SUBGERENCIAS && window.CATALOGO_SUBGERENCIAS[s.subgerencia]) || { nombre: 'GDA', color: '#4ade80' };
                const tieneFoto = window.formatearUrlFoto && window.formatearUrlFoto(s.foto);

                htmlFeed += `
                    <div class="activity-item" style="animation: fadeIn 0.3s ease-out forwards ${idx * 0.05}s; cursor: pointer;" onclick="if(window.verFichaTecnica) window.verFichaTecnica(${s.id})">
                        <div class="activity-icon ${colorClass}" style="color: #042f2e;"><i class="fa-solid ${iconClass}"></i></div>
                        <div class="activity-content">
                            <p>
                                <strong>${escaparHTML(s.nombre || 'Vecino')}</strong> solicitó <strong>${escaparHTML(s.tipo_servicio || 'Atención')}</strong>
                                ${tieneFoto ? `<span style="display:inline-flex; align-items:center; gap:3px; font-size:10.5px; background:rgba(16,185,129,0.15); color:var(--green-bright); padding:2px 6px; border-radius:4px; margin-left:6px;"><i class="fa-solid fa-camera"></i> Foto</span>` : ''}
                            </p>
                            <span><i class="fa-solid fa-location-dot" style="color: var(--green-mint); margin-right: 4px;"></i> ${escaparHTML(s.direccion || 'Carmen de la Legua')} • <strong style="color:${subInfo.color};">${subInfo.nombre}</strong></span>
                        </div>
                    </div>
                `;
            });
            feedContainer.innerHTML = htmlFeed;
        }
    }

    // ─── 4. MONITOR DE PUNTOS CRÍTICOS Y AVENIDAS ───
    const callesContainer = document.getElementById('calles-container');
    if (callesContainer) {
        const conteoCalles = {};
        dataList.forEach(s => {
            let dir = s.direccion || 'Carmen de la Legua';
            let calleBase = dir.split(',')[0].replace(/\d+/g, '').trim();
            if (calleBase.length < 3) calleBase = dir.split(',')[0].trim();
            conteoCalles[calleBase] = (conteoCalles[calleBase] || 0) + 1;
        });

        const sortedCalles = Object.entries(conteoCalles)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        if (sortedCalles.length === 0) {
            callesContainer.innerHTML = '<p style="text-align:center; padding: 24px; color: var(--text-secondary);">Sin datos de vías.</p>';
        } else {
            const maxAlertas = sortedCalles[0][1] || 1;
            let htmlCalles = '';
            const progressColors = ['bg-mint', 'bg-lime', 'bg-teal', 'bg-forest', 'bg-amber'];
            
            sortedCalles.forEach(([calle, conteo], idx) => {
                const percent = Math.round((conteo / maxAlertas) * 100);
                htmlCalles += `
                    <div class="progress-item">
                        <div class="progress-header">
                            <span><i class="fa-solid fa-map-pin" style="color: var(--green-mint); margin-right: 6px;"></i> ${escaparHTML(calle)}</span>
                            <span><strong>${conteo}</strong> Atenciones</span>
                        </div>
                        <div class="progress-bar-bg">
                            <div class="progress-bar-fill ${progressColors[idx % progressColors.length]}" style="width: ${percent}%;"></div>
                        </div>
                    </div>
                `;
            });
            callesContainer.innerHTML = htmlCalles;
        }
    }

    // ─── 5. GRÁFICA: TENDENCIA DIARIA (VISTA ANALÍTICAS) ───
    const conteoFechas = {};
    dataList.forEach(s => {
        if (!s.fecha) return;
        const fStr = s.fecha.split('T')[0].split(' ')[0];
        conteoFechas[fStr] = (conteoFechas[fStr] || 0) + 1;
    });

    const fechasOrdenadas = Object.keys(conteoFechas).sort();
    const dataFechas = fechasOrdenadas.map(f => conteoFechas[f]);
    const labelsFechas = fechasOrdenadas.map(f => {
        const d = new Date(f + 'T00:00:00');
        return isNaN(d.getTime()) ? f : d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    });

    if (window.chartTendencia) window.chartTendencia.destroy();
    resetCanvas('chart-tendencia');
    const typeTendencia = dashConfig.chartTendenciaType || 'line';
    window.chartTendencia = renderUniversalChart(
        'chart-tendencia',
        typeTendencia,
        labelsFechas.length > 0 ? labelsFechas : ['Hoy'],
        dataFechas.length > 0 ? dataFechas : [total],
        'Tendencia Diaria'
    );

    // ─── 6. GRÁFICA: CARGA POR SUBGERENCIA (3 SUBGERENCIAS OFICIALES) ───
    const conteoSubgerencias = {
        'Limpieza Pública': 0,
        'Áreas Verdes': 0,
        'Gestión y Fiscalización': 0
    };

    dataList.forEach(s => {
        if (s.subgerencia === 'LIMPIEZA') conteoSubgerencias['Limpieza Pública']++;
        else if (s.subgerencia === 'AREAS_VERDES') conteoSubgerencias['Áreas Verdes']++;
        else if (s.subgerencia === 'GESTION_AMBIENTAL' || s.subgerencia === 'FISCALIZACION') conteoSubgerencias['Gestión y Fiscalización']++;
    });

    if (window.chartSubgerencias) window.chartSubgerencias.destroy();
    resetCanvas('chart-subgerencias');
    const typeSub = dashConfig.chartSubgerenciasType || 'bar';
    window.chartSubgerencias = renderUniversalChart(
        'chart-subgerencias',
        typeSub,
        Object.keys(conteoSubgerencias),
        Object.values(conteoSubgerencias),
        'Carga por Subgerencia'
    );

    // ─── 7. GRÁFICA: BALANCE ECOLÓGICO (VISTA ANALÍTICAS) ───
    if (window.chartBalanceEco) window.chartBalanceEco.destroy();
    resetCanvas('chart-balance-eco');
    const typeBalance = dashConfig.chartBalanceEcoType || 'pie';
    
    const valReciclaje = Math.max(1, Math.round(total * 0.45));
    const valOrganicos = Math.max(1, Math.round(total * 0.35));
    const valInertes = Math.max(1, Math.round(total * 0.20));

    window.chartBalanceEco = renderUniversalChart(
        'chart-balance-eco',
        typeBalance,
        ['Residuos Reciclables (Recicla MCLR)', 'Residuos Orgánicos (Compostaje)', 'Inertes / Desmonte Erradicado'],
        [valReciclaje, valOrganicos, valInertes],
        'Valorización Ecológica',
        ['#a3e635', '#4ade80', '#2dd4bf']
    );

    // ─── 8. RENDERIZAR CUSTOM CHARTS CREADOS POR EL USUARIO ───
    if (dashConfig.customCharts) {
        Object.entries(dashConfig.customCharts).forEach(([id, config]) => {
            const actualType = dashConfig[id + 'Type'] || config.type || 'bar';
            const xCols = Array.isArray(config.column) ? config.column : [config.column].filter(Boolean);
            
            const conteo = {};
            dataList.forEach(s => {
                const val = xCols.map(c => (s[c] || 'Sin definir').toString().trim()).join(' - ');
                conteo[val] = (conteo[val] || 0) + 1;
            });

            const sortedKeys = Object.keys(conteo).sort((a,b) => conteo[b] - conteo[a]).slice(0, 15);
            resetCanvas('canvas-' + id);
            
            renderUniversalChart(
                'canvas-' + id,
                actualType,
                sortedKeys,
                sortedKeys.map(k => conteo[k]),
                config.title || 'Visualización Personalizada'
            );
        });
    }
};
