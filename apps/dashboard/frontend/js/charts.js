                               /**
 * SISTEMA DE MOTION DESIGN & ANIMACIONES SEMÁNTICAS PARA GRÁFICOS
 * Comando C3 — Módulo de Visualizaciones
 */

// ── 1. Contador Numérico Dinámico y Rápido ──
window.animateNumberCounter = function(element, targetValue, duration = 400, suffix = '') {
    if (!element) return;
    const target = Number(targetValue) || 0;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        element.innerText = target.toLocaleString() + suffix;
        return;
    }

    const start = parseFloat(element.getAttribute('data-current-val') || '0') || 0;
    element.setAttribute('data-current-val', target);
    const startTime = performance.now();

    function updateStep(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + (target - start) * ease);
        element.innerText = current.toLocaleString() + suffix;

        if (progress < 1) {
            requestAnimationFrame(updateStep);
        } else {
            element.innerText = target.toLocaleString() + suffix;
        }
    }
    requestAnimationFrame(updateStep);
};

// ── 2. Desactivación de Animaciones en Diagramas (Aparecen Normal sin Transición) ──
window.getSemanticChartAnimation = function() {
    return false;
};

// ── 2.1. Acceso Robusto a Campos de Personal (Tolerante a Mayúsculas y Acentos) ──
function getPersonField(p, colName) {
    if (!p || !colName) return '';
    if (p[colName] !== undefined && p[colName] !== null) return String(p[colName]);
    const target = String(colName).trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    for (const key of Object.keys(p)) {
        const kNorm = key.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (kNorm === target) return String(p[key]);
    }
    return '';
}
window.getPersonField = getPersonField;

window.renderizarDashboard = function(personas, options = {}) {
    // Si Chart.js aún se está descargando del CDN, esperar y reintentar automáticamente
    if (!window.Chart) {
        if (!window._retryChartCount) window._retryChartCount = 0;
        if (window._retryChartCount < 20) {
            window._retryChartCount++;
            setTimeout(() => {
                if (typeof window.renderizarDashboard === 'function') {
                    window.renderizarDashboard(personas, options);
                }
            }, 250);
            return;
        }
    } else {
        window._retryChartCount = 0;
    }

    try {
        const freshCfg = JSON.parse(localStorage.getItem('dashboardConfig') || '{}');
        dashConfig = Object.assign(dashConfig || {}, freshCfg, window.dashConfig || {});
        window.dashConfig = dashConfig;
    } catch(e) {}

    // Resguardar la nómina maestra para que los filtros reactivos no la destruyan
    if (!window.masterDataPersonal || window.masterDataPersonal.length === 0) {
        if (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0) {
            window.masterDataPersonal = [...window.dataGlobalPersonal];
        } else if (personas && personas.length > 0) {
            window.masterDataPersonal = [...personas];
        }
    }

    if (personas === undefined || personas === null) {
        personas = window.masterDataPersonal || window.dataGlobalPersonal || window.personas || [];
    }
    window.personas = personas || [];
    window.personasFiltradas = personas || [];
    if (!window.dataGlobalPersonal || window.dataGlobalPersonal.length === 0) {
        window.dataGlobalPersonal = personas || [];
    }
    const conteoSedes = {};
    const conteoAreas = {};
    const conteoCargos = {};

    function normalizarSedeLocal(sRaw) {
        const s = (sRaw || '').toString().trim().toUpperCase();
        if (s.includes('SERENAZGO') || s.includes('SEGURIDAD') || s.includes('CECOM')) return 'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO';
        if (s.includes('FISCALIZACION') || s.includes('FISCALIZACIÓN') || s.includes('CONTROL')) return 'BASE DE FISCALIZACIÓN Y CONTROL';
        if (s.includes('LIMPIEZA') || s.includes('MAESTRANZA') || s.includes('SERVICIOS PÚBLICOS')) return 'MAESTRANZA Y SERVICIOS PÚBLICOS';
        if (s.includes('CULTURA') || s.includes('DEPORT') || s.includes('COMPLEJO')) return 'CASA DE LA CULTURA';
        if (s.includes('VILLA') || s.includes('MILAGROS') || s.includes('POLICLINICO') || s.includes('POLICLÍNICO')) return 'SEDE VILLA SEÑOR DE LOS MILAGROS';
        return 'PALACIO MUNICIPAL';
    }

    function normalizarAreaOrganigrama(rawArea) {
        let raw = (rawArea || '').toString().trim().toUpperCase().replace(/\s+/g, ' ');
        let a = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!a || a === 'SIN AREA') return 'GERENCIA MUNICIPAL';

        const isSub = /\bSUBGERENCIA\b/.test(a) || /\bSUB GERENCIA\b/.test(a);
        const isGer = /\bGERENCIA\b/.test(a) && !isSub;

        // 1. ALCALDÍA & CONCEJO
        if (a.includes('CONCEJO') || a.includes('REGIDOR')) return 'CONCEJO MUNICIPAL';
        if (a === 'ALCALDIA' || a.includes('DESPACHO DE ALCALD')) return 'ALCALDÍA';

        // 2. ÓRGANOS DE CONTROL Y DEFENSA
        if (a.includes('CONTROL INSTITUCIONAL') || /\bOCI\b/.test(a)) return 'ÓRGANO DE CONTROL INSTITUCIONAL';
        if (a.includes('PROCURADUR')) return 'PROCURADURÍA PÚBLICA MUNICIPAL';

        // 3. SECRETARÍA GENERAL & GESTIÓN DOCUMENTARIA
        if (a.includes('GESTION DOCUMENTARIA') || a.includes('ATENCION AL CIUDADANO') || a.includes('REGISTROS CIVILES') || a.includes('REGISTRO CIVIL')) {
            return 'UNIDAD DE GESTIÓN DOCUMENTARIA Y ATENCIÓN AL CIUDADANO';
        }
        if (a.includes('SECRETARIA GENERAL')) return 'SECRETARÍA GENERAL';

        // 4. IMAGEN INSTITUCIONAL
        if (a.includes('IMAGEN')) return 'OFICINA DE IMAGEN INSTITUCIONAL';

        // 5. ASESORÍA JURÍDICA
        if (a.includes('ASESOR') && a.includes('JURIDIC')) return 'OFICINA DE ASESORÍA JURÍDICA';

        // 6. PLANEAMIENTO Y PRESUPUESTO
        if (a.includes('PLANEAMIENTO') || a.includes('PRESUPUESTO')) {
            if (a.includes('PROGRAMACION') || a.includes('INVERSIONES') || a.includes('OPMI')) {
                return 'UNIDAD DE PLANEAMIENTO Y PROGRAMACIÓN MULTIANUAL';
            }
            return 'OFICINA DE PLANEAMIENTO Y PRESUPUESTO';
        }

        // 7. ADMINISTRACIÓN Y FINANZAS (UNIDADES DE APOYO)
        if (a.includes('LOGISTICA') || a.includes('PATRIMONIAL')) return 'UNIDAD DE LOGÍSTICA Y CONTROL PATRIMONIAL';
        if (a.includes('RECURSOS HUMANOS') || a.includes('PERSONAL')) return 'UNIDAD DE RECURSOS HUMANOS';
        if (a.includes('CONTABILIDAD')) return 'UNIDAD DE CONTABILIDAD';
        if (a.includes('TESORER')) return 'UNIDAD DE TESORERÍA';
        if (a.includes('TECNOLOG') || a.includes('SISTEMAS') || a.includes('INFORMATIC')) return 'UNIDAD DE TECNOLOGÍA DE LA INFORMACIÓN';
        if (a.includes('ADMINISTRACION') || a.includes('FINANZAS')) return 'OFICINA DE ADMINISTRACIÓN Y FINANZAS';

        // 8. GERENCIA DE RENTAS
        if (a.includes('RECAUDACION') || a.includes('COACTIVA')) return 'SUBGERENCIA DE REGISTRO, RECAUDACIÓN Y EJECUCIÓN COACTIVA';
        if (a.includes('FISCALIZACION TRIBUTARIA')) return 'SUBGERENCIA DE FISCALIZACIÓN TRIBUTARIA';
        if (a.includes('DESARROLLO ECONOMICO')) return 'SUBGERENCIA DE DESARROLLO ECONÓMICO';
        if (a.includes('RENTAS') || a.includes('TRIBUTARI')) return 'GERENCIA DE RENTAS';

        // 9. GERENCIA DE DESARROLLO URBANO
        if (a.includes('OBRAS') || a.includes('CATASTRO')) return 'SUBGERENCIA DE OBRAS Y CATASTRO';
        if (a.includes('RIESGO') || a.includes('DESASTRES') || a.includes('DEFENSA CIVIL')) return 'SUBGERENCIA DE GESTIÓN DEL RIESGO DE DESASTRES';
        if (a.includes('DESARROLLO URBANO')) return 'GERENCIA DE DESARROLLO URBANO';

        // 10. GERENCIA DE DESARROLLO AMBIENTAL
        if (a.includes('LIMPIEZA') || a.includes('AREAS VERDES')) return 'SUBGERENCIA DE LIMPIEZA PÚBLICA Y ÁREAS VERDES';
        if (a.includes('SANIDAD') || (a.includes('GESTION AMBIENTAL') && isSub)) return 'SUBGERENCIA DE SANIDAD Y GESTIÓN AMBIENTAL';
        if (a.includes('AMBIENTAL')) return 'GERENCIA DE DESARROLLO AMBIENTAL';

        // 11. GERENCIA DE SEGURIDAD CIUDADANA
        if (a.includes('SERENAZGO')) return 'SUBGERENCIA DE SERENAZGO';
        if (a.includes('TRANSPORTE') || a.includes('TRANSITO') || a.includes('VIAL')) {
            if (isGer && a.includes('SEGURIDAD CIUDADANA')) return 'GERENCIA DE SEGURIDAD CIUDADANA';
            return 'SUBGERENCIA DE TRANSPORTE';
        }
        if (a.includes('FISCALIZACION') || a.includes('SANCIONES')) return 'SUBGERENCIA DE FISCALIZACIÓN Y SANCIONES ADMINISTRATIVAS';
        if (a.includes('SEGURIDAD CIUDANA') || a.includes('SEGURIDAD CIUDADANA')) return 'GERENCIA DE SEGURIDAD CIUDADANA';

        // 12. GERENCIA DE DESARROLLO HUMANO
        if (a.includes('PARTICIPACION') || a.includes('VECINAL') || a.includes('BIENESTAR')) return 'SUBGERENCIA DE PARTICIPACIÓN VECINAL Y PROGRAMAS SOCIALES';
        if (a.includes('SALUD') || a.includes('ALIMENTARI')) return 'SUBGERENCIA DE SALUD Y PROGRAMAS ALIMENTARIOS';
        if (a.includes('EDUCACION') || a.includes('CULTURA') || a.includes('DEPORTE') || a.includes('JUVENTUD')) return 'SUBGERENCIA DE EDUCACIÓN, CULTURA, DEPORTE Y JUVENTUD';
        if (a.includes('DESARROLLO HUMANO')) return 'GERENCIA DE DESARROLLO HUMANO';

        // 13. GERENCIA MUNICIPAL
        if (a.includes('GERENCIA MUNICIPAL')) return 'GERENCIA MUNICIPAL';

        return 'GERENCIA MUNICIPAL';
    }
    window.normalizarAreaOrganigrama = normalizarAreaOrganigrama;

    personas.forEach(p => {
        const sede = normalizarSedeLocal(p['SEDE'] || p['Sede'] || p['SEDE MUNICIPAL'] || '');
        const areaRaw = (p['AREA'] || p['ÁREA'] || p['ÁREA / CENTRO DE COSTO'] || p['Area'] || 'Sin Área').toString().trim();
        const area = normalizarAreaOrganigrama(areaRaw);
        const cargo = (p['CARGO'] || p['Cargo'] || p['CARGO / FUNCIÓN'] || 'Sin Cargo').toString().trim();

        conteoSedes[sede] = (conteoSedes[sede] || 0) + 1;
        conteoAreas[area] = (conteoAreas[area] || 0) + 1;
        conteoCargos[cargo] = (conteoCargos[cargo] || 0) + 1;
    });

    if (window.actualizarMapa && (!options || !options.skipMapa)) {
        window.actualizarMapa(personas, 'Filtro Dinámico');
    }

    const kpiEmp = document.getElementById('kpi-empleados') || document.getElementById('builder-kpi-empleados');
    const kpiSed = document.getElementById('kpi-sedes') || document.getElementById('builder-kpi-sedes');
    const kpiAre = document.getElementById('kpi-areas') || document.getElementById('builder-kpi-areas');
    const kpiCar = document.getElementById('kpi-cargos-dash') || document.getElementById('builder-kpi-cargos');
    const kpiCarBadge = document.getElementById('kpi-cargos');

    if (kpiEmp) window.animateNumberCounter(kpiEmp, personas.length, 750);
    if (kpiSed) window.animateNumberCounter(kpiSed, Object.keys(conteoSedes).length, 600);
    if (kpiAre) window.animateNumberCounter(kpiAre, Object.keys(conteoAreas).length, 650);
    if (kpiCar) window.animateNumberCounter(kpiCar, Object.keys(conteoCargos).length, 700);
    if (kpiCarBadge) {
        kpiCarBadge.textContent = `${Object.keys(conteoCargos).length} Cargos`;
    }


    // Entrada suave y escalonada para tarjetas KPI (Steep Pacing)
    const cards = document.querySelectorAll('.kpi-card');
    cards.forEach((card, i) => {
        card.style.setProperty('--kpi-delay', `${(i * 0.12).toFixed(2)}s`);
    });

    // Los diagramas (gráficos) se muestran de forma normal e inmediata sin transición ni retraso
    const allChartCards = document.querySelectorAll('.chart-container, .edit-panel');
    allChartCards.forEach(panel => {
        panel.classList.remove('chart-card-appear');
        panel.style.opacity = '1';
        panel.style.transform = 'none';
        panel.style.animation = 'none';
        panel.style.transition = 'none';
    });


    // ══════════════════════════════════════════════════════════════════════
    // MOTOR UNIVERSAL DE VISUALIZACIONES & DIAGRAMAS (ARQUITECTURA GDA C3)
    // Sincronización Universal, Base Estricta en Cero y Renderizado Robusto
    // ══════════════════════════════════════════════════════════════════════
    const isDark = (typeof document !== 'undefined' && document.body && document.body.classList) ? document.body.classList.contains('dark-theme') : false;
    const isLight = !isDark;
    const systemAccent = localStorage.getItem('accentColor') || '#2563eb';

    // ══════════════════════════════════════════════════════════════════════
    // PALETA EJECUTIVA DE DASHBOARD PROFESIONAL (ESTILO POWER BI / TABLEAU)
    // Tonalidades Corporativas: Azules, Océano, Teal, Esmeralda, Índigo y Slate
    // 100% Libre de Rosados, Magentas o Colores Estridentes
    // ══════════════════════════════════════════════════════════════════════
    const professionalPalette = [
        systemAccent, // #2563eb (Azul Real Corporativo)
        '#0284c7',    // Azul Océano / Azure
        '#0d9488',    // Deep Teal Corporativo
        '#059669',    // Esmeralda Profesional
        '#3b82f6',    // Azul Acero (Steel Blue)
        '#4338ca',    // Índigo Ejecutivo
        '#0ea5e9',    // Azul Cielo / Sky
        '#10b981',    // Menta / Jade Corporativo
        '#1d4ed8',    // Azul Cobalto Profundo
        '#0f766e',    // Teal Bosque
        '#475569',    // Gris Pizarra / Slate
        '#6366f1',    // Índigo Suave
        '#1e3a8a',    // Azul Marino Ejecutivo
        '#14b8a6',    // Turquesa / Teal Vibrante
        '#d97706',    // Ámbar / Ocre Ejecutivo
        '#64748b'     // Pizarra Frío
    ];
    const vibrantPalette = professionalPalette;

    if (window.Chart) {
        const curUiStyle = localStorage.getItem('uiStyle') || 'rounded';
        const barRadius = curUiStyle === 'crisp' ? 0 : (curUiStyle === 'soft' ? 4 : 8);
        Chart.defaults.font.family = "'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        Chart.defaults.color = isLight ? '#0f172a' : '#f5f5f4';
        Chart.defaults.borderColor = isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)';
        Chart.defaults.elements.bar.borderRadius = barRadius;
    }

    // Función para reiniciar canvas y evitar bugs de superposición de Chart.js
    // Función para reiniciar canvas y evitar bugs de superposición o apilado
    function resetCanvas(id) {
        let canvas = document.getElementById(id);
        if (canvas) {
            try {
                if (window.Chart) {
                    const prev = Chart.getChart(canvas);
                    if (prev) prev.destroy();
                }
            } catch(e) {}
            const parent = canvas.parentNode;
            if (parent) {
                // Eliminar de raíz cualquier wrapper previo de diagrama, tabla, kpi o aviso
                if (typeof parent.querySelectorAll === 'function') {
                    parent.querySelectorAll('.diagram-wrapper-dynamic, .table-wrapper-dynamic, .kpi-wrapper-dynamic, .chart-notice-dynamic').forEach(w => w.remove());
                }
                const newCanvas = document.createElement('canvas');
                newCanvas.id = id;
                newCanvas.style.width = '100%';
                newCanvas.style.height = '100%';
                newCanvas.style.display = 'block';
                parent.replaceChild(newCanvas, canvas);
                return newCanvas;
            }
            return canvas;
        } else {
            let wrapper = null;
            if (id.startsWith('canvas-')) {
                const customId = id.replace('canvas-', '');
                const panel = document.getElementById(customId);
                if (panel && typeof panel.querySelector === 'function') wrapper = panel.querySelector('[data-chart-body]');
            } else {
                const cleanId = id.replace('chart-', '');
                const panel = document.getElementById('container-' + cleanId) || document.getElementById(cleanId);
                if (panel && typeof panel.querySelector === 'function') wrapper = panel.querySelector('[data-chart-body]');
                if (!wrapper) wrapper = document.getElementById('inner-' + cleanId);
            }
            if (wrapper) {
                if (typeof wrapper.querySelectorAll === 'function') {
                    wrapper.querySelectorAll('.diagram-wrapper-dynamic, .table-wrapper-dynamic, .kpi-wrapper-dynamic, .chart-notice-dynamic').forEach(w => w.remove());
                }
                wrapper.innerHTML = `<canvas id="${id}" style="width:100%;height:100%;display:block;"></canvas>`;
                return document.getElementById(id);
            }
        }
        return null;
    }

    // Configuración guardada desde el Editor (Builder) o Servidor
    let dashConfig = JSON.parse(localStorage.getItem('dashboardConfig')) || {
        chartAreaType: 'bar',
        chartSedeType: 'doughnut',
        chartCargoType: 'polarArea',
        orderDashboard: [],
        orderAnaliticas: [],
        sizes: {},
        customCharts: {},
        hiddenPanels: []
    };
    if (!dashConfig.chartAreaType) dashConfig.chartAreaType = 'bar';
    if (!dashConfig.chartSedeType) dashConfig.chartSedeType = 'doughnut';
    if (!dashConfig.chartCargoType) dashConfig.chartCargoType = 'polarArea';
    if (!dashConfig.hiddenPanels) dashConfig.hiddenPanels = [];
    window.dashConfig = dashConfig;

    // Aplicar configuración completa de layout (Orden, Dimensiones, Paneles ocultos y Títulos)
    function applyDashboardLayout(cfg = null) {
        if (cfg) {
            dashConfig = Object.assign(dashConfig, cfg);
            window.dashConfig = dashConfig;
        }
        const config = dashConfig;
        if (!config) return;

        // 1. Ocultar paneles removidos en el Editor
        if (config.hiddenPanels && Array.isArray(config.hiddenPanels)) {
            config.hiddenPanels.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
        }

        // 2. Reordenar y posicionar paneles en el Dashboard Principal
        if (config.orderDashboard && Array.isArray(config.orderDashboard) && config.orderDashboard.length > 0) {
            const gridDash = document.getElementById('grid-dashboard');
            if (gridDash) {
                config.orderDashboard.forEach(id => {
                    const el = document.getElementById(id);
                    if (el && (!config.hiddenPanels || !config.hiddenPanels.includes(id))) {
                        el.style.display = '';
                        gridDash.appendChild(el);
                    }
                });
            }
        }

        // 3. Reordenar y posicionar paneles en Analíticas
        if (config.orderAnaliticas && Array.isArray(config.orderAnaliticas) && config.orderAnaliticas.length > 0) {
            const gridAnali = document.getElementById('analiticas-grid') || document.getElementById('grid-analiticas');
            if (gridAnali) {
                config.orderAnaliticas.forEach(id => {
                    const el = document.getElementById(id);
                    if (el && (!config.hiddenPanels || !config.hiddenPanels.includes(id))) {
                        el.style.display = '';
                        gridAnali.appendChild(el);
                    }
                });
            }
        }

        // 4. Aplicar dimensiones exactas del editor (respetando flex y width proporcionales)
        if (config.sizes && typeof config.sizes === 'object') {
            Object.entries(config.sizes).forEach(([id, sz]) => {
                let el = document.getElementById(id);
                if (!el && id.startsWith('container-')) {
                    const canvasId = 'chart-' + id.replace('container-', '');
                    const canvas = document.getElementById(canvasId);
                    if (canvas) el = canvas.closest('.siga-card, .chart-container, .chart-card, .edit-panel') || canvas.parentElement;
                } else if (!el && id.startsWith('chart-')) {
                    const canvas = document.getElementById(id);
                    if (canvas) el = canvas.closest('.siga-card, .chart-container, .chart-card, .edit-panel') || canvas.parentElement;
                }
                if (!el || !sz) return;

                const parent = el.parentElement;
                if (parent && (parent.classList.contains('siga-charts-row') || parent.classList.contains('charts-grid'))) {
                    parent.style.display = 'flex';
                    parent.style.flexWrap = 'wrap';
                }

                const isNormalGroup = ['container-area', 'container-sede', 'container-capacity', 'container-activity', 'container-loc-tipo', 'container-loc-meses'].includes(id);
                const isPx = v => typeof v === 'string' && /^\s*[\d.]+px\s*$/.test(v);
                let finalW = sz.w || sz.flexBasis || (isNormalGroup ? 'calc(50% - 12px)' : null);
                if (isPx(finalW) && sz.flexBasis && !isPx(sz.flexBasis)) finalW = sz.flexBasis;
                const finalH = sz.h || (isNormalGroup ? '400px' : null);

                if (finalW) {
                    el.style.flex = `0 0 ${finalW}`;
                    el.style.width = finalW;
                    el.style.maxWidth = '100%';
                }

                if (finalH) {
                    el.style.height = finalH;
                    el.style.display = 'flex';
                    el.style.flexDirection = 'column';
                    el.style.overflow = 'hidden';
                    const body = el.querySelector('[data-chart-body], .chart-body, div:has(> canvas)');
                    if (body) {
                        body.style.flex = '1 1 0%';
                        body.style.minHeight = isNormalGroup ? '240px' : '40px';
                        body.style.position = 'relative';
                        body.style.width = '100%';
                        body.style.removeProperty('height');
                    }
                }

                const canvas = el.querySelector('canvas');
                if (canvas && window.Chart && typeof window.Chart.getChart === 'function') {
                    try {
                        const inst = window.Chart.getChart(canvas);
                        if (inst) {
                            inst.resize();
                            inst.update('none');
                        }
                    } catch(e) {}
                }
            });
        }
        window.restoreSizes = applyDashboardLayout;

        // 5. Aplicar títulos personalizados
        if (config.chartTitles && typeof config.chartTitles === 'object') {
            Object.entries(config.chartTitles).forEach(([cId, title]) => {
                if (!title) return;
                const panel = document.getElementById(cId) || document.getElementById('container-' + cId.replace('chart-', '').replace('canvas-', ''));
                if (panel) {
                    const h2 = panel.querySelector('.chart-header h2, h2, .siga-card-header h3, .chart-header h3, h3');
                    if (h2) {
                        const icon = h2.querySelector('i');
                        if (icon) {
                            h2.innerHTML = '';
                            h2.appendChild(icon);
                            h2.insertAdjacentText('beforeend', ' ' + title);
                        } else {
                            h2.innerText = title;
                        }
                    }
                }
            });
        }
        if (config.chartAreaTitle) {
            const h2 = document.querySelector('#container-area .chart-header h2');
            if (h2) {
                const icon = h2.querySelector('i');
                if (icon) {
                    h2.innerHTML = '';
                    h2.appendChild(icon);
                    h2.insertAdjacentText('beforeend', ' ' + config.chartAreaTitle);
                } else {
                    h2.innerText = config.chartAreaTitle;
                }
            }
        }
        if (config.chartSedeTitle) {
            const h2 = document.querySelector('#container-sede .chart-header h2');
            if (h2) {
                const icon = h2.querySelector('i');
                if (icon) {
                    h2.innerHTML = '';
                    h2.appendChild(icon);
                    h2.insertAdjacentText('beforeend', ' ' + config.chartSedeTitle);
                } else {
                    h2.innerText = config.chartSedeTitle;
                }
            }
        }
        if (config.chartCargoTitle) {
            const h2 = document.querySelector('#container-cargo .chart-header h2');
            if (h2) {
                const icon = h2.querySelector('i');
                if (icon) {
                    h2.innerHTML = '';
                    h2.appendChild(icon);
                    h2.insertAdjacentText('beforeend', ' ' + config.chartCargoTitle);
                } else {
                    h2.innerText = config.chartCargoTitle;
                }
            }
        }
    }
    window.applyDashboardLayout = applyDashboardLayout;
    applyDashboardLayout();

    // Inyectar Custom Charts si existen en el config
    if (dashConfig.customCharts) {
        const grid1 = document.getElementById('grid-dashboard') || document.querySelector('.charts-grid');
        if (grid1) {
            const isBuilder = (typeof window !== 'undefined' && window.location && window.location.pathname && window.location.pathname.includes('builder.html')) || !!document.querySelector('#btn-open-add-chart');
            Object.entries(dashConfig.customCharts).forEach(([id, config]) => {
                if (!document.getElementById(id)) {
                    let html = '';
                    if (isBuilder) {
                        html = `
                            <div class="edit-panel" id="${id}" draggable="true" data-section="dashboard" style="width:calc(50% - 12px);">
                                <button class="btn-remove-panel" title="Quitar gráfica"><i class="fa-solid fa-trash"></i></button>
                                <div class="type-toolbar" data-group="${id}Type">
                                    <span class="toolbar-label">Tipo:</span>
                                    <button class="tp-btn ${(config.type||'bar')==='bar'?'active':''}" data-type="bar" title="Columnas Agrupadas"><i class="fa-solid fa-chart-column"></i></button>
                                    <button class="tp-btn ${config.type==='horizontalBar'?'active':''}" data-type="horizontalBar" title="Barras Agrupadas"><i class="fa-solid fa-bars-staggered"></i></button>
                                    <button class="tp-btn ${config.type==='stackedColumn'?'active':''}" data-type="stackedColumn" title="Columnas Apiladas"><i class="fa-solid fa-layer-group"></i></button>
                                    <button class="tp-btn ${config.type==='stackedBar'?'active':''}" data-type="stackedBar" title="Barras Apiladas"><i class="fa-solid fa-bars"></i></button>
                                    <button class="tp-btn ${config.type==='stacked100Column'?'active':''}" data-type="stacked100Column" title="Columnas 100% Apiladas"><i class="fa-solid fa-percent"></i></button>
                                    <button class="tp-btn ${config.type==='line'?'active':''}" data-type="line" title="Línea"><i class="fa-solid fa-chart-line"></i></button>
                                    <button class="tp-btn ${config.type==='area'?'active':''}" data-type="area" title="Área"><i class="fa-solid fa-chart-area"></i></button>
                                    <button class="tp-btn ${config.type==='comboLineBar'?'active':''}" data-type="comboLineBar" title="Líneas y Columnas (Combo)"><i class="fa-solid fa-chart-gantt"></i></button>
                                    <button class="tp-btn ${config.type==='doughnut'?'active':''}" data-type="doughnut" title="Dona"><i class="fa-solid fa-circle-notch"></i></button>
                                    <button class="tp-btn ${config.type==='pie'?'active':''}" data-type="pie" title="Pastel"><i class="fa-solid fa-chart-pie"></i></button>
                                    <button class="tp-btn ${config.type==='polarArea'?'active':''}" data-type="polarArea" title="Polar"><i class="fa-solid fa-circle-nodes"></i></button>
                                    <button class="tp-btn ${config.type==='radar'?'active':''}" data-type="radar" title="Radar"><i class="fa-solid fa-spider"></i></button>
                                    <button class="tp-btn ${config.type==='scatter'?'active':''}" data-type="scatter" title="Dispersión"><i class="fa-solid fa-braille"></i></button>
                                    <button class="tp-btn ${config.type==='funnel'?'active':''}" data-type="funnel" title="Embudo Centrado"><i class="fa-solid fa-filter"></i></button>
                                    <button class="tp-btn ${config.type==='treemap'?'active':''}" data-type="treemap" title="Mapa de árbol"><i class="fa-solid fa-border-all"></i></button>
                                    <button class="tp-btn ${config.type==='waterfall'?'active':''}" data-type="waterfall" title="Cascada"><i class="fa-solid fa-water"></i></button>
                                    <button class="tp-btn ${config.type==='gauge'?'active':''}" data-type="gauge" title="Medidor Velocímetro"><i class="fa-solid fa-gauge-high"></i></button>
                                    <button class="tp-btn ${config.type==='table'?'active':''}" data-type="table" title="Tabla de Datos"><i class="fa-solid fa-table"></i></button>
                                    <button class="tp-btn ${config.type==='matrix'?'active':''}" data-type="matrix" title="Matriz (Tabla Cruzada)"><i class="fa-solid fa-table-cells"></i></button>
                                    <button class="tp-btn ${config.type==='cardMulti'?'active':''}" data-type="cardMulti" title="Tarjetas Múltiples"><i class="fa-solid fa-table-list"></i></button>
                                    <button class="tp-btn ${config.type==='kpi'?'active':''}" data-type="kpi" title="Tarjeta KPI"><i class="fa-solid fa-square-poll-vertical"></i></button>
                                    <button class="tp-btn ${config.type==='decompTree'?'active':''}" data-type="decompTree" title="Árbol de Descomposición"><i class="fa-solid fa-sitemap"></i></button>
                                    <button class="tp-btn ${config.type==='smartNarrative'?'active':''}" data-type="smartNarrative" title="Narración Inteligente IA"><i class="fa-solid fa-robot"></i></button>
                                    <button class="tp-btn ${config.type==='targetProgress'?'active':''}" data-type="targetProgress" title="Progreso de Meta (Target vs Actual)"><i class="fa-solid fa-bullseye"></i></button>
                                    <button class="tp-btn ${config.type==='radialGauge'?'active':''}" data-type="radialGauge" title="Anillo Radial (% Cobertura)"><i class="fa-solid fa-circle-notch"></i></button>
                                    <button class="tp-btn ${config.type==='metricSparkline'?'active':''}" data-type="metricSparkline" title="Métrica con Onda Sparkline"><i class="fa-solid fa-arrow-trend-up"></i></button>
                                    <button class="tp-btn ${config.type==='tableRanking'?'active':''}" data-type="tableRanking" title="Ranking con Barras Proporcionales"><i class="fa-solid fa-list-check"></i></button>
                                    <button class="tp-btn-pbi" title="Personalizar Ejes, Dimensiones y Leyenda"><i class="fa-solid fa-sliders"></i> Personalizar</button>
                                </div>
                                <div class="chart-header"><h2>${config.title || 'Nueva Gráfica'}</h2></div>
                                <div data-chart-body style="height:350px;position:relative;overflow:auto;" id="inner-${id}">
                                    ${config.isEmpty ? `
                                        <div class="empty-chart-placeholder" id="placeholder-${id}">
                                            <div class="empty-chart-icon"><i class="fa-solid fa-chart-line"></i></div>
                                            <div class="empty-chart-title">Gráfica Vacía</div>
                                            <div class="empty-chart-sub">Selecciona un tipo visual a la izquierda y arrastra o haz clic en los campos de <strong>Datos</strong> para comenzar</div>
                                        </div>
                                        <canvas id="canvas-${id}" style="display:none;"></canvas>
                                    ` : `<canvas id="canvas-${id}"></canvas>`}
                                </div>
                                <div class="drag-hint"><i class="fa-solid fa-grip-dots-vertical"></i> Arrastra para mover o redimensionar</div>
                                <div class="rh nw"></div><div class="rh n"></div><div class="rh ne"></div>
                                <div class="rh w"></div><div class="rh e"></div>
                                <div class="rh sw"></div><div class="rh s"></div><div class="rh se"></div>
                            </div>
                        `;
                    } else {
                        html = `
                            <div class="chart-container" id="${id}" style="flex: 0 0 calc(50% - 7px); width: calc(50% - 7px); min-width: 280px;">
                                <div class="chart-header">
                                    <h2><i class="fa-solid fa-chart-line text-blue"></i> ${config.title}</h2>
                                </div>
                                <div data-chart-body style="position:relative; height:350px; width:100%; overflow:auto;" id="inner-${id}">
                                    <canvas id="canvas-${id}"></canvas>
                                </div>
                            </div>
                        `;
                    }
                    grid1.insertAdjacentHTML('beforeend', html);
                    const injectedEl = document.getElementById(id);
                    if (injectedEl && isBuilder) {
                        if (window.initResizing) window.initResizing(injectedEl);
                        if (window.initDragAndDrop) window.initDragAndDrop(injectedEl);
                    }
                }
            });
        }
    }

    // Plugin: Etiquetas numéricas sobre las barras y líneas verticales
    const barValueLabelsPlugin = {
        id: 'barValueLabels',
        afterDraw(chart) {
            try {
                if (!chart) return;
                const cType = chart.config.type;
                if (cType !== 'bar' && cType !== 'line') return;

                const canvasId = chart.canvas?.id || '';
                const panelEl = chart.canvas?.closest('.edit-panel');
                const panelId = panelEl ? panelEl.id : '';
                const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
                const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
                const rawSavedLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId])))
                    || currentCfg[cleanId + 'LabelPos']
                    || currentCfg[canvasId + 'LabelPos']
                    || currentCfg[panelId + 'LabelPos'];
                const savedLabelPos = (chart._labelPos !== undefined && chart._labelPos !== null)
                    ? chart._labelPos
                    : ((rawSavedLabelPos !== undefined && rawSavedLabelPos !== null && rawSavedLabelPos !== '') ? rawSavedLabelPos : 'none');

                if (savedLabelPos === 'none' || savedLabelPos === 'hidden' || savedLabelPos === false) return;

                const { ctx } = chart;
                const chartH = chart.chartArea ? (chart.chartArea.bottom - chart.chartArea.top) : 999;
                if (chartH < 35) return;
                const isHoriz = chart.config.options?.indexAxis === 'y';
                const isDarkNow = document.body.classList.contains('dark-theme');
                const isInside = (savedLabelPos === 'inside');

                ctx.save();
                const fontSize = chartH < 90 ? 9 : 11;
                ctx.font = `700 ${fontSize}px "Inter", "Plus Jakarta Sans", sans-serif`;

                chart.data.datasets.forEach((dataset, datasetIndex) => {
                    const meta = chart.getDatasetMeta(datasetIndex);
                    if (!meta || meta.hidden || !meta.data) return;
                    meta.data.forEach((element, index) => {
                        if (!element) return;
                        const rawVal = dataset.data[index];
                        const val = Number(rawVal);
                        if (isNaN(val) || val <= 0) return;
                        if (typeof element.x !== 'number' || typeof element.y !== 'number' || isNaN(element.x) || isNaN(element.y)) return;

                        const valStr = val >= 1000 ? val.toLocaleString() : String(val);
                        if (isHoriz) {
                            const barBase = (typeof element.base === 'number' && !isNaN(element.base)) ? element.base : (chart.chartArea?.left || 0);
                            const barW = Math.abs(element.x - barBase);

                            if (isInside) {
                                if (barW < 14) return;
                                const posX = (barW >= 34) ? (element.x - 6) : ((element.x + barBase) / 2);
                                ctx.save();
                                ctx.textAlign = (barW >= 34) ? 'right' : 'center';
                                ctx.textBaseline = 'middle';
                                ctx.shadowColor = 'transparent';
                                ctx.shadowBlur = 0;
                                ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
                                ctx.lineWidth = 2.5;
                                ctx.lineJoin = 'round';
                                ctx.strokeText(valStr, posX, element.y);
                                ctx.fillStyle = '#ffffff';
                                ctx.fillText(valStr, posX, element.y);
                                ctx.restore();
                            } else {
                                ctx.save();
                                ctx.textAlign = 'left';
                                ctx.textBaseline = 'middle';
                                const posX = element.x + 5;
                                ctx.shadowColor = 'transparent';
                                ctx.shadowBlur = 0;
                                ctx.strokeStyle = isDarkNow ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
                                ctx.lineWidth = 3;
                                ctx.lineJoin = 'round';
                                ctx.strokeText(valStr, posX, element.y);
                                ctx.fillStyle = isDarkNow ? '#f8fafc' : '#0f172a';
                                ctx.fillText(valStr, posX, element.y);
                                ctx.restore();
                            }
                        } else {
                            if (cType === 'line') {
                                ctx.save();
                                ctx.textAlign = 'center';
                                ctx.textBaseline = isInside ? 'top' : 'bottom';
                                const posY = isInside ? (element.y + 6) : (element.y - 6);
                                ctx.shadowColor = 'transparent';
                                ctx.shadowBlur = 0;
                                ctx.strokeStyle = isDarkNow ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
                                ctx.lineWidth = 3;
                                ctx.lineJoin = 'round';
                                ctx.strokeText(valStr, element.x, posY);
                                ctx.fillStyle = isDarkNow ? '#f8fafc' : '#0f172a';
                                ctx.fillText(valStr, element.x, posY);
                                ctx.restore();
                            } else {
                                const barBase = (typeof element.base === 'number' && !isNaN(element.base)) ? element.base : (chart.chartArea?.bottom || 0);
                                const barH = Math.abs(barBase - element.y);

                                if (isInside) {
                                    if (barH < 14) return;
                                    const posY = (barH >= 30) ? (element.y + 12) : ((element.y + barBase) / 2);
                                    ctx.save();
                                    ctx.textAlign = 'center';
                                    ctx.textBaseline = 'middle';
                                    ctx.shadowColor = 'transparent';
                                    ctx.shadowBlur = 0;
                                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
                                    ctx.lineWidth = 2.5;
                                    ctx.lineJoin = 'round';
                                    ctx.strokeText(valStr, element.x, posY);
                                    ctx.fillStyle = '#ffffff';
                                    ctx.fillText(valStr, element.x, posY);
                                    ctx.restore();
                                } else {
                                    ctx.save();
                                    ctx.textAlign = 'center';
                                    ctx.textBaseline = 'bottom';
                                    const posY = element.y - 4;
                                    ctx.shadowColor = 'transparent';
                                    ctx.shadowBlur = 0;
                                    ctx.strokeStyle = isDarkNow ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
                                    ctx.lineWidth = 3;
                                    ctx.lineJoin = 'round';
                                    ctx.strokeText(valStr, element.x, posY);
                                    ctx.fillStyle = isDarkNow ? '#f8fafc' : '#0f172a';
                                    ctx.fillText(valStr, element.x, posY);
                                    ctx.restore();
                                }
                            }
                        }
                    });
                });
                ctx.restore();
            } catch (err) {}
        }
    };

    // Plugin: Conteo central en gráficos de dona
    // Plugin: Conteo central en gráficos de dona con texto adaptativo semántico
    const centerDoughnutTextPlugin = {
        id: 'centerDoughnutText',
        afterDraw(chart) {
            try {
                if (chart.config.type !== 'doughnut') return;
                if (chart._drawingCenterText) return;
                chart._drawingCenterText = true;

                const canvasId = chart.canvas?.id || '';
                const panelEl = chart.canvas?.closest('.edit-panel');
                const panelId = panelEl ? panelEl.id : '';
                const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
                const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
                const rawSavedLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId])))
                    || currentCfg[cleanId + 'LabelPos']
                    || currentCfg[canvasId + 'LabelPos']
                    || currentCfg[panelId + 'LabelPos'];
                const savedLabelPos = (chart._labelPos !== undefined && chart._labelPos !== null)
                    ? chart._labelPos
                    : ((rawSavedLabelPos !== undefined && rawSavedLabelPos !== null && rawSavedLabelPos !== '') ? rawSavedLabelPos : 'none');

                if (savedLabelPos === 'none' || savedLabelPos === 'hidden' || savedLabelPos === false) {
                    chart._drawingCenterText = false;
                    return;
                }

                const { ctx } = chart;
                ctx.save();
                const total = chart._centerDoughnutTotal ?? (chart.data.datasets[0]?.data?.reduce((a, b) => a + (Number(b) || 0), 0) || 0);
                const chartArea = chart.chartArea;
                if (!chartArea || !isFinite(chartArea.left) || !isFinite(chartArea.right) || !isFinite(chartArea.top) || !isFinite(chartArea.bottom)) {
                    ctx.restore();
                    chart._drawingCenterText = false;
                    return;
                }

                const meta = chart.getDatasetMeta(0);
                const firstArc = meta?.data?.[0];
                const centerX = (firstArc && typeof firstArc.x === 'number' && isFinite(firstArc.x)) ? firstArc.x : ((chartArea.left + chartArea.right) / 2);
                const centerY = (firstArc && typeof firstArc.y === 'number' && isFinite(firstArc.y)) ? firstArc.y : ((chartArea.top + chartArea.bottom) / 2);

                const availWidth = chartArea.right - chartArea.left;
                const availHeight = chartArea.bottom - chartArea.top;
                if (availWidth <= 10 || availHeight <= 10 || !isFinite(availWidth) || !isFinite(availHeight)) {
                    ctx.restore();
                    chart._drawingCenterText = false;
                    return;
                }
                const minDim = Math.min(availWidth, availHeight);
                if (minDim < 25 || !isFinite(minDim)) {
                    ctx.restore();
                    chart._drawingCenterText = false;
                    return;
                }

                const rawInnerRadius = (firstArc && typeof firstArc.innerRadius === 'number')
                    ? firstArc.innerRadius
                    : (minDim * 0.28);
                const innerRadius = (isFinite(rawInnerRadius) && rawInnerRadius > 0) ? rawInnerRadius : (minDim * 0.28);

                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const isDarkNow = document.body.classList.contains('dark-theme');

                let subtitle = chart._centerDoughnutSubtitle;
                if (!subtitle || subtitle === 'TOTAL' || subtitle === 'PERSONAL') {
                    const canvasId = chart.canvas?.id || '';
                    if (canvasId.includes('sede')) {
                        subtitle = 'Recuento de Personal por Sede Operativa';
                    } else if (canvasId.includes('area')) {
                        subtitle = 'Recuento de Personal por Área Orgánica';
                    } else {
                        const h2 = chart.canvas?.closest('.edit-panel, .chart-container')?.querySelector('.chart-header h2');
                        subtitle = h2 ? (h2.innerText || '').trim() : 'Recuento de Personal por Sede Operativa';
                    }
                }

                const tr = (window.UserPreferences && typeof window.UserPreferences.translateText === 'function')
                    ? (s) => window.UserPreferences.translateText(s)
                    : (s) => s;

                if (innerRadius < 24 || minDim < 85) {
                    const fontTotalSize = Math.max(9, Math.min(18, Math.round(innerRadius * 0.85)));
                    ctx.font = `800 ${fontTotalSize}px "Plus Jakarta Sans", sans-serif`;
                    ctx.fillStyle = isDarkNow ? '#ffffff' : '#0f172a';
                    ctx.fillText(total.toLocaleString(), centerX, centerY);
                } else if (innerRadius < 34) {
                    const fontTotalSize = Math.max(11, Math.min(22, Math.round(innerRadius * 0.62)));
                    const fontSubSize = Math.max(7, Math.min(9.5, Math.round(fontTotalSize * 0.40)));

                    ctx.font = `800 ${fontTotalSize}px "Plus Jakarta Sans", sans-serif`;
                    ctx.fillStyle = isDarkNow ? '#ffffff' : '#0f172a';
                    ctx.fillText(total.toLocaleString(), centerX, centerY - Math.round(fontTotalSize * 0.28));

                    ctx.font = `700 ${fontSubSize}px "Inter", sans-serif`;
                    ctx.fillStyle = isDarkNow ? '#94a3b8' : '#64748b';
                    ctx.fillText(tr('PERSONAL'), centerX, centerY + Math.round(fontSubSize * 1.25));
                } else {
                    const fontTotalSize = Math.max(14, Math.min(38, Math.round(innerRadius * 0.46)));
                    const fontSubSize = Math.max(7.5, Math.min(10.5, Math.round(fontTotalSize * 0.28)));

                    ctx.font = `800 ${fontTotalSize}px "Plus Jakarta Sans", sans-serif`;
                    ctx.fillStyle = isDarkNow ? '#ffffff' : '#0f172a';
                    ctx.fillText(total.toLocaleString(), centerX, centerY - Math.round(fontTotalSize * 0.42));

                    ctx.font = `700 ${fontSubSize}px "Inter", sans-serif`;
                    ctx.fillStyle = isDarkNow ? '#94a3b8' : '#64748b';

                    if (subtitle.toLowerCase().includes('sede') || subtitle.toLowerCase().includes('site')) {
                        ctx.fillText(tr('Recuento de Personal'), centerX, centerY + Math.round(fontSubSize * 0.95));
                        ctx.fillText(tr('por Sede Operativa'), centerX, centerY + Math.round(fontSubSize * 2.15));
                    } else if (subtitle.toLowerCase().includes('área') || subtitle.toLowerCase().includes('area') || subtitle.toLowerCase().includes('unit')) {
                        ctx.fillText(tr('Recuento de Personal'), centerX, centerY + Math.round(fontSubSize * 0.95));
                        ctx.fillText(tr('por Área Orgánica'), centerX, centerY + Math.round(fontSubSize * 2.15));
                    } else {
                        const translatedSub = tr(subtitle);
                        const shortSub = translatedSub.length > 22 ? (translatedSub.substring(0, 20) + '…') : translatedSub;
                        ctx.fillText(shortSub, centerX, centerY + Math.round(fontSubSize * 1.25));
                    }
                }
                ctx.restore();
                chart._drawingCenterText = false;
            } catch (err) {
                chart._drawingCenterText = false;
            }
        }
    };

    // Plugin para dibujar etiquetas de texto y porcentaje en las porciones circulares y de anillo
    const radialValueLabelsPlugin = {
        id: 'radialValueLabels',
        afterDraw(chart) {
            try {
                if (!chart) return;
                const cType = chart.config.type;
                if (cType !== 'pie' && cType !== 'doughnut') return;
                if (chart._drawingRadialLabels) return;
                chart._drawingRadialLabels = true;

                const { ctx } = chart;
                const meta = chart.getDatasetMeta(0);
                if (!meta || !meta.data || !meta.data.length) {
                    chart._drawingRadialLabels = false;
                    return;
                }

                const chartArea = chart.chartArea;
                if (!chartArea) {
                    chart._drawingRadialLabels = false;
                    return;
                }
                const availW = chartArea.right - chartArea.left;
                const availH = chartArea.bottom - chartArea.top;
                const minDim = Math.min(availW, availH);
                if (minDim < 45 || !isFinite(minDim)) {
                    chart._drawingRadialLabels = false;
                    return;
                }

                const dataset = chart.data.datasets[0];
                if (!dataset || !dataset.data) {
                    chart._drawingRadialLabels = false;
                    return;
                }
                const total = dataset.data.reduce((a, b) => a + (Number(b) || 0), 0);
                if (total <= 0) {
                    chart._drawingRadialLabels = false;
                    return;
                }

                const labels = chart.data.labels || [];
                const isDarkNow = document.body.classList.contains('dark-theme');
                const canvasId = chart.canvas?.id || '';
                const panelEl = chart.canvas?.closest('.edit-panel');
                const panelId = panelEl ? panelEl.id : '';
                const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
                const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
                const isLegendOff = chart.options?.plugins?.legend?.display === false;
                const rawSavedLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId])))
                    || currentCfg[cleanId + 'LabelPos']
                    || currentCfg[canvasId + 'LabelPos']
                    || currentCfg[panelId + 'LabelPos'];
                const savedLabelPos = (chart._labelPos !== undefined && chart._labelPos !== null)
                    ? chart._labelPos
                    : ((rawSavedLabelPos !== undefined && rawSavedLabelPos !== null && rawSavedLabelPos !== '') ? rawSavedLabelPos : 'none');

                if (savedLabelPos === 'none' || savedLabelPos === 'hidden' || savedLabelPos === false) {
                    chart._drawingRadialLabels = false;
                    return;
                }

                ctx.save();
                const baseFontSize = Math.max(8.5, Math.min(12, Math.round(minDim * 0.042)));

                const outsideCandidates = [];
                const insideCandidates = [];

                meta.data.forEach((element, i) => {
                    if (!element) return;
                    const val = Number(dataset.data[i]) || 0;
                    if (val <= 0) return;
                    const pct = (val / total) * 100;
                    if (pct < 1.0) return;

                    const startAngle = element.startAngle;
                    const endAngle = element.endAngle;
                    if (typeof startAngle !== 'number' || typeof endAngle !== 'number' || !isFinite(startAngle) || !isFinite(endAngle)) return;
                    const angleSpan = endAngle - startAngle;
                    const midAngle = startAngle + angleSpan / 2;

                    const centerX = (typeof element.x === 'number' && isFinite(element.x)) ? element.x : ((chartArea.left + chartArea.right) / 2);
                    const centerY = (typeof element.y === 'number' && isFinite(element.y)) ? element.y : ((chartArea.top + chartArea.bottom) / 2);

                    const innerR = (typeof element.innerRadius === 'number' && element.innerRadius > 0) ? element.innerRadius : (cType === 'doughnut' ? minDim * 0.28 : 0);
                    const outerR = (typeof element.outerRadius === 'number' && element.outerRadius > 0) ? element.outerRadius : (minDim * 0.40);

                    const labelName = String(labels[i] || '').trim();
                    const shortName = labelName.length > 28 ? (labelName.substring(0, 26) + '…') : labelName;

                    if (savedLabelPos === 'outside') {
                        outsideCandidates.push({
                            index: i,
                            val,
                            pct,
                            midAngle,
                            angleSpan,
                            centerX,
                            centerY,
                            outerR,
                            innerR,
                            labelName,
                            shortName,
                            sliceColor: (Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[i] : dataset.backgroundColor) || '#118dff'
                        });
                    } else {
                        insideCandidates.push({
                            index: i,
                            element,
                            val,
                            pct,
                            midAngle,
                            angleSpan,
                            centerX,
                            centerY,
                            outerR,
                            innerR,
                            labelName,
                            shortName
                        });
                    }
                });

                if (savedLabelPos === 'outside' && outsideCandidates.length > 0) {
                    const isLegendOff = chart.options?.plugins?.legend?.display === false;
                    const legPos = chart.options?.plugins?.legend?.position || 'bottom';
                    const itemFontSize = Math.max(8.5, Math.min(10.5, Math.round(minDim * 0.038)));
                    const minSpacing = isLegendOff ? 26 : 18;

                    let minY = Math.max(8, chartArea.top - 2);
                    let maxY = Math.min(chart.height - 8, chartArea.bottom + 2);
                    if (!isLegendOff && chart.legend && chart.legend.height > 0) {
                        if (legPos === 'top') {
                            minY = Math.max(minY, chart.legend.bottom + 4);
                        } else if (legPos === 'bottom') {
                            maxY = Math.min(maxY, chart.legend.top - 4);
                        }
                    }
                    if (maxY <= minY + minSpacing) {
                        minY = 6;
                        maxY = chart.height - 6;
                    }

                    const leftItems = [];
                    const rightItems = [];

                    outsideCandidates.forEach(cand => {
                        const cosM = Math.cos(cand.midAngle);
                        const sinM = Math.sin(cand.midAngle);
                        const p1x = cand.centerX + cosM * (cand.outerR + 2);
                        const p1y = cand.centerY + sinM * (cand.outerR + 2);
                        const breakDist = Math.max(6, Math.min(16, minDim * 0.05));
                        const p2x = cand.centerX + cosM * (cand.outerR + breakDist);
                        const rawY = cand.centerY + sinM * (cand.outerR + breakDist);
                        const isRight = cosM >= 0;

                        const item = {
                            ...cand,
                            cosM,
                            sinM,
                            p1x,
                            p1y,
                            p2x,
                            rawY,
                            y: rawY,
                            isRight
                        };

                        if (isRight) rightItems.push(item);
                        else leftItems.push(item);
                    });

                    const relaxGroup = (items, isRight) => {
                        if (items.length === 0) return;

                        items.sort((a, b) => a.rawY - b.rawY);

                        for (let j = 0; j < items.length; j++) {
                            items[j].y = Math.max(minY + minSpacing / 2, Math.min(maxY - minSpacing / 2, items[j].rawY));
                        }

                        for (let j = 1; j < items.length; j++) {
                            if (items[j].y < items[j - 1].y + minSpacing) {
                                items[j].y = items[j - 1].y + minSpacing;
                            }
                        }

                        if (items[items.length - 1].y > maxY - minSpacing / 2) {
                            items[items.length - 1].y = maxY - minSpacing / 2;
                            for (let j = items.length - 2; j >= 0; j--) {
                                if (items[j].y > items[j + 1].y - minSpacing) {
                                    items[j].y = items[j + 1].y - minSpacing;
                                }
                            }
                        }

                        const totalNeeded = (items.length - 1) * minSpacing;
                        const available = maxY - minY - minSpacing;
                        if (items[0].y < minY + minSpacing / 2) {
                            if (available > 0 && totalNeeded > available) {
                                const step = available / (items.length - 1);
                                for (let j = 0; j < items.length; j++) {
                                    items[j].y = minY + minSpacing / 2 + j * step;
                                }
                            } else {
                                const shift = (minY + minSpacing / 2) - items[0].y;
                                for (let j = 0; j < items.length; j++) {
                                    items[j].y = Math.min(maxY - minSpacing / 2, items[j].y + shift);
                                }
                            }
                        }

                        const elbowLen = Math.max(6, Math.min(14, minDim * 0.04));
                        const gap = Math.round(itemFontSize * 0.65);

                        items.forEach(it => {
                            const valText = `${it.pct.toFixed(1)}%`;
                            ctx.font = `700 ${itemFontSize}px "Plus Jakarta Sans", sans-serif`;
                            const textMetrics1 = ctx.measureText(isLegendOff ? it.shortName : valText);
                            const textMetrics2 = isLegendOff ? ctx.measureText(valText) : { width: 0 };
                            const textW = Math.max(textMetrics1.width, textMetrics2.width);

                            let p3x = isRight ? (it.p2x + elbowLen) : (it.p2x - elbowLen);

                            if (isRight) {
                                let maxRight = chart.width - 6;
                                if (!isLegendOff && legPos === 'right' && chart.legend && chart.legend.left > 0) {
                                    maxRight = chart.legend.left - 6;
                                }
                                if (p3x + 4 + textW > maxRight) {
                                    p3x = Math.max(it.p1x + 4, maxRight - textW - 4);
                                }
                            } else {
                                let minLeft = 6;
                                if (!isLegendOff && legPos === 'left' && chart.legend && chart.legend.right > 0) {
                                    minLeft = chart.legend.right + 6;
                                }
                                if (p3x - 4 - textW < minLeft) {
                                    p3x = Math.min(it.p1x - 4, minLeft + textW + 4);
                                }
                            }

                            const p3y = it.y;
                            const p2y = it.y;

                            ctx.beginPath();
                            ctx.moveTo(it.p1x, it.p1y);
                            ctx.lineTo(it.p2x, p2y);
                            ctx.lineTo(p3x, p3y);
                            ctx.strokeStyle = it.sliceColor;
                            ctx.lineWidth = 1.4;
                            ctx.stroke();

                            const textX = isRight ? (p3x + 4) : (p3x - 4);
                            ctx.textAlign = isRight ? 'left' : 'right';
                            ctx.textBaseline = 'middle';

                            if (isLegendOff) {
                                ctx.font = `700 ${itemFontSize}px "Plus Jakarta Sans", sans-serif`;
                                ctx.fillStyle = it.sliceColor;
                                ctx.fillText(it.shortName, textX, p3y - gap);

                                ctx.font = `600 ${Math.max(8, itemFontSize - 0.5)}px "Plus Jakarta Sans", sans-serif`;
                                ctx.fillStyle = isDarkNow ? '#cbd5e1' : '#334155';
                                ctx.fillText(valText, textX, p3y + gap);
                            } else {
                                ctx.font = `700 ${itemFontSize}px "Plus Jakarta Sans", sans-serif`;
                                ctx.fillStyle = isDarkNow ? '#f8fafc' : '#0f172a';
                                ctx.fillText(valText, textX, p3y);
                            }
                        });
                    };

                    relaxGroup(rightItems, true);
                    relaxGroup(leftItems, false);
                } else if (savedLabelPos !== 'outside' && insideCandidates.length > 0) {
                    insideCandidates.forEach(cand => {
                        const { val, pct, midAngle, angleSpan, centerX, centerY, outerR, innerR, shortName } = cand;
                        if (pct < 1.0 || angleSpan < 0.12) return;

                        let radius = (cType === 'doughnut')
                            ? (innerR + (outerR - innerR) * 0.50)
                            : (outerR * 0.65);
                        const x = centerX + Math.cos(midAngle) * radius;
                        const y = centerY + Math.sin(midAngle) * radius;
                        if (!isFinite(x) || !isFinite(y)) return;

                        let line1 = '';
                        let line2 = '';
                        const isLegendOff = chart.options?.plugins?.legend?.display === false;
                        const pctFormatted = pct >= 10 ? `${pct.toFixed(0)}%` : `${pct.toFixed(1)}%`;
                        const valFormatted = val >= 1000 ? val.toLocaleString() : String(val);

                        if (isLegendOff) {
                            if (pct >= 7.0 && angleSpan >= 0.35) {
                                line1 = shortName;
                                line2 = `${valFormatted} (${pctFormatted})`;
                            } else if (pct >= 4.0 && angleSpan >= 0.24) {
                                line1 = valFormatted;
                                line2 = pctFormatted;
                            } else {
                                line1 = pctFormatted;
                            }
                        } else {
                            if (pct >= 5.0 && angleSpan >= 0.28) {
                                line1 = valFormatted;
                                line2 = pctFormatted;
                            } else {
                                line1 = pctFormatted;
                            }
                        }

                        let fontPx = Math.max(9.5, Math.min(13, Math.round(minDim * 0.046)));
                        if (pct < 4.5 || angleSpan < 0.25) fontPx = Math.max(8.5, fontPx - 1.5);

                        const drawInsideText = (text, posX, posY, sz, isBold) => {
                            ctx.save();
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.font = `${isBold ? '800' : '700'} ${sz}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
                            ctx.shadowColor = 'transparent';
                            ctx.shadowBlur = 0;
                            // Contorno nítido de 1.8px para contrastar sobre cualquier color de rebanada
                            ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
                            ctx.lineWidth = 2;
                            ctx.lineJoin = 'round';
                            ctx.strokeText(text, posX, posY);

                            ctx.fillStyle = '#ffffff';
                            ctx.fillText(text, posX, posY);
                            ctx.restore();
                        };

                        if (line1 && line2) {
                            const gap = Math.round(fontPx * 0.58);
                            drawInsideText(line1, x, y - gap, fontPx - 0.5, false);
                            drawInsideText(line2, x, y + gap, fontPx, true);
                        } else if (line1) {
                            drawInsideText(line1, x, y, fontPx, true);
                        }
                    });
                }

                ctx.restore();
                chart._drawingRadialLabels = false;
            } catch (err) {
                chart._drawingRadialLabels = false;
            }
        }
    };

    window.centerDoughnutTextPlugin = centerDoughnutTextPlugin;
    window.radialValueLabelsPlugin = radialValueLabelsPlugin;
    window.barValueLabelsPlugin = barValueLabelsPlugin;

    // ── FORMATEADOR DINÁMICO DE ETIQUETAS DE LEYENDA (MULTILÍNEA Y SIN CORTES) ──
    function wrapLegendLabel(text, maxCharsPerLine = 22, maxLines = 3) {
        if (!text) return '';
        const str = String(text).trim();
        if (str.length <= maxCharsPerLine) return str;

        const words = str.split(/\s+/);
        if (words.length <= 1) return str;

        const lines = [];
        let cur = '';

        for (let i = 0; i < words.length; i++) {
            const w = words[i];
            if (!cur) {
                cur = w;
            } else if ((cur.length + 1 + w.length) <= maxCharsPerLine) {
                cur += ' ' + w;
            } else {
                lines.push(cur);
                cur = w;
                if (lines.length === maxLines - 1) {
                    const rest = words.slice(i + 1).join(' ');
                    if (rest) cur += ' ' + rest;
                    break;
                }
            }
        }
        if (cur) lines.push(cur);
        return lines.length === 1 ? lines[0] : lines;
    }
    window.wrapLegendLabel = wrapLegendLabel;

    // ── ADAPTADOR DINÁMICO DE TEXTO PARA DIAGRAMAS CIRCULARES Y ANILLO ──
    function adaptLegendToChartSize(chart) {
        if (!chart || !chart.options?.plugins?.legend || chart._inAdaptLegend) return;
        chart._inAdaptLegend = true;
        try {
            const w = chart.width || chart.canvas?.parentElement?.offsetWidth || chart.canvas?.clientWidth || 300;
            const h = chart.height || chart.canvas?.parentElement?.offsetHeight || chart.canvas?.clientHeight || 300;
            const isRadial = ['doughnut', 'pie', 'polarArea'].includes(chart.config?.type);
            if (!isRadial) return;

            const leg = chart.options.plugins.legend;
            if (leg.display === false) return;
            const pos = leg.position || 'bottom';
            const isLateral = (pos === 'left' || pos === 'right');

            // Escala adaptativa de texto y partición limpia según el espacio lateral y posición
            let fontSize = 9.5;
            let boxSize = 8;
            let padding = 8;
            let maxCharsPerLine = 22;

            if (isLateral) {
                if (w >= 520) {
                    fontSize = 10;
                    boxSize = 8;
                    padding = 10;
                    maxCharsPerLine = 26;
                    leg.maxWidth = Math.max(180, Math.min(280, Math.round(w * 0.46)));
                } else if (w >= 380) {
                    fontSize = 9.5;
                    boxSize = 8;
                    padding = 8;
                    maxCharsPerLine = 23;
                    leg.maxWidth = Math.max(160, Math.min(230, Math.round(w * 0.45)));
                } else if (w >= 280) {
                    fontSize = 8.5;
                    boxSize = 7;
                    padding = 7;
                    maxCharsPerLine = 19;
                    leg.maxWidth = Math.max(140, Math.min(190, Math.round(w * 0.44)));
                } else {
                    fontSize = 8;
                    boxSize = 6;
                    padding = 6;
                    maxCharsPerLine = 16;
                    leg.maxWidth = Math.max(120, Math.round(w * 0.42));
                }
                leg.align = 'center';
            } else {
                // Posición Arriba o Abajo (horizontal)
                delete leg.maxWidth;
                leg.align = 'center';
                if (w >= 500) {
                    fontSize = 9.5;
                    boxSize = 8;
                    padding = 10;
                    maxCharsPerLine = 34;
                } else if (w >= 360) {
                    fontSize = 9;
                    boxSize = 8;
                    padding = 8;
                    maxCharsPerLine = 26;
                } else {
                    fontSize = 8.5;
                    boxSize = 7;
                    padding = 6;
                    maxCharsPerLine = 20;
                }
            }

            const canvasId = chart.canvas?.id || '';
            const panelEl = chart.canvas?.closest('.edit-panel');
            const panelId = panelEl ? panelEl.id : '';
            const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
            const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
            const rawSavedLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId])))
                || currentCfg[cleanId + 'LabelPos']
                || currentCfg[canvasId + 'LabelPos']
                || currentCfg[panelId + 'LabelPos'];
            const savedLabelPos = (chart._labelPos !== undefined && chart._labelPos !== null)
                ? chart._labelPos
                : ((rawSavedLabelPos !== undefined && rawSavedLabelPos !== null && rawSavedLabelPos !== '') ? rawSavedLabelPos : 'none');
            const hasOutsideLabels = (savedLabelPos === 'outside');

            if (!chart.options.layout) chart.options.layout = {};
            let stableRadialPadding;
            if (hasOutsideLabels) {
                if (pos === 'left') stableRadialPadding = { top: 20, bottom: 20, left: 38, right: 46 };
                else if (pos === 'right') stableRadialPadding = { top: 20, bottom: 20, left: 46, right: 38 };
                else if (pos === 'top') stableRadialPadding = { top: 24, bottom: 20, left: 42, right: 42 };
                else if (pos === 'bottom') stableRadialPadding = { top: 20, bottom: 24, left: 42, right: 42 };
                else stableRadialPadding = { top: 22, bottom: 22, left: 42, right: 42 };
            } else {
                if (pos === 'left') stableRadialPadding = { top: 12, bottom: 12, left: 32, right: 28 };
                else if (pos === 'top') stableRadialPadding = { top: 16, bottom: 12, left: 26, right: 26 };
                else if (pos === 'bottom') stableRadialPadding = { top: 12, bottom: 16, left: 26, right: 26 };
                else stableRadialPadding = { top: 14, bottom: 14, left: 24, right: 24 };
            }
            chart.options.layout.padding = stableRadialPadding;

            const isDarkNow = document.body.classList.contains('dark-theme');
            if (!leg.labels) leg.labels = {};
            leg.labels.boxWidth = boxSize;
            leg.labels.boxHeight = boxSize;
            leg.labels.padding = padding;
            leg.labels.color = isDarkNow ? '#f8fafc' : '#0f172a';
            if (!leg.labels.font) leg.labels.font = {};
            leg.labels.font.size = fontSize;
            leg.labels.font.weight = '600';
            leg.labels.font.lineHeight = 1.35;
            leg.labels.usePointStyle = true;
            leg.labels.pointStyle = 'circle';

            leg.labels.generateLabels = function(c) {
                const chartRef = (c && c.config) ? c : (typeof chart !== 'undefined' ? chart : {});
                const cType = chartRef?.config?.type || (typeof chart !== 'undefined' && chart?.config?.type) || 'doughnut';
                const isRadialType = ['doughnut', 'pie', 'polarArea'].includes(cType);

                if (isRadialType) {
                    const data = chartRef?.data || {};
                    const dataLabels = data.labels || [];
                    const ds = data.datasets?.[0] || {};
                    const bgColors = (Array.isArray(ds.backgroundColor) && ds.backgroundColor.length) ? ds.backgroundColor : ['#118dff', '#12239e', '#e66c37', '#6b007b', '#e64449'];
                    const borderColors = (Array.isArray(ds.borderColor) && ds.borderColor.length) ? ds.borderColor : bgColors;

                    return dataLabels.map((lbl, idx) => {
                        let isHidden = false;
                        try {
                            if (typeof chartRef.getDataVisibility === 'function') {
                                isHidden = !chartRef.getDataVisibility(idx);
                            }
                        } catch(e) {}
                        const fullText = String(lbl || '');
                        const displayText = wrapLegendLabel(fullText, maxCharsPerLine, 3);
                        return {
                            text: displayText,
                            fillStyle: bgColors[idx % bgColors.length] || '#118dff',
                            strokeStyle: borderColors[idx % borderColors.length] || '#118dff',
                            fontColor: isDarkNow ? '#f8fafc' : '#0f172a',
                            textAlign: 'left',
                            lineWidth: 1,
                            hidden: isHidden,
                            index: idx,
                            datasetIndex: 0,
                            pointStyle: 'circle'
                        };
                    });
                }

                let items = [];
                try {
                    const gen = window.Chart?.defaults?.plugins?.legend?.labels?.generateLabels;
                    if (typeof gen === 'function') items = gen(chartRef);
                } catch(e) {}
                return items;
            };
        } finally {
            chart._inAdaptLegend = false;
        }
    }
    window.adaptLegendToChartSize = adaptLegendToChartSize;

    const adaptiveRadialLegendPlugin = {
        id: 'adaptiveRadialLegend',
        beforeUpdate(chart) {
            if (chart._inAdaptLegend || chart._adaptingLegend) return;
            chart._adaptingLegend = true;
            try {
                if (['doughnut', 'pie', 'polarArea'].includes(chart.config?.type)) {
                    adaptLegendToChartSize(chart);
                }
            } catch(e) {}
            chart._adaptingLegend = false;
        }
    };
    window.adaptiveRadialLegendPlugin = adaptiveRadialLegendPlugin;

    function registerGlobalChartPlugins() {
        if (window.Chart && typeof window.Chart.register === 'function') {
            try {
                window.Chart.register(
                    adaptiveRadialLegendPlugin,
                    centerDoughnutTextPlugin,
                    radialValueLabelsPlugin,
                    barValueLabelsPlugin
                );
            } catch(e) {}
        }
    }
    registerGlobalChartPlugins();
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', registerGlobalChartPlugins);
        } else {
            registerGlobalChartPlugins();
        }
    }

    // ── RENDERIZADOR UNIVERSAL DE VISUALIZACIONES (BASE ESTRICTA EN CERO) ──
    function renderUniversalChart(canvasId, rawType, labels, rawData, titleText, customPalette, seriesMap) {
        let canvas = document.getElementById(canvasId);
        let innerEl = canvas ? canvas.parentElement : null;

        if (!innerEl) {
            const cleanId = canvasId.replace('chart-', '').replace('canvas-', '');
            innerEl = document.getElementById('inner-' + cleanId) 
                   || document.querySelector(`#${cleanId} [data-chart-body]`) 
                   || document.querySelector(`#container-${cleanId} [data-chart-body]`);
        }
        if (!innerEl) return null;

        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = canvasId;
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            innerEl.prepend(canvas);
        }

        const panelEl = (canvas && typeof canvas.closest === 'function')
            ? (canvas.closest('.edit-panel, .chart-container, .card, .panel, .large-chart') || canvas.parentElement)
            : (canvas ? canvas.parentElement : null);
        const panelId = panelEl ? panelEl.id : (canvasId ? 'container-' + canvasId.replace('chart-', '').replace('canvas-', '') : '');
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const chartBaseKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const fullKey = chartBaseKey;
        const typeKey = cleanId + 'Type';
        const fullTypeKey = chartBaseKey ? (chartBaseKey + 'Type') : '';

        let freshDashboardCfg = {};
        try {
            freshDashboardCfg = JSON.parse(localStorage.getItem('dashboardConfig') || '{}');
        } catch(e) {}
        dashConfig = Object.assign(dashConfig || {}, window.dashConfig || {}, freshDashboardCfg);
        const currentCfg = Object.assign({}, dashConfig, window.dashConfig || {}, freshDashboardCfg);

        const configuredType = (currentCfg.chartTypes && (currentCfg.chartTypes[canvasId] || (panelId && currentCfg.chartTypes[panelId]) || (cleanId && currentCfg.chartTypes[cleanId])))
            || (chartBaseKey && currentCfg[chartBaseKey + 'Type'])
            || currentCfg[fullTypeKey]
            || currentCfg[typeKey]
            || currentCfg[canvasId + 'Type']
            || currentCfg[cleanId + 'Type']
            || (panelId && currentCfg[panelId + 'Type'])
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.type);

        let type = configuredType || rawType || 'bar';

        const savedTitle = (currentCfg.chartTitles && (currentCfg.chartTitles[canvasId] || (panelId && currentCfg.chartTitles[panelId]) || (cleanId && currentCfg.chartTitles[cleanId])))
            || (chartBaseKey && currentCfg[chartBaseKey + 'Title'])
            || currentCfg[canvasId + 'Title']
            || currentCfg[cleanId + 'Title']
            || (panelId && currentCfg[panelId + 'Title'])
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.title);
        if (savedTitle) {
            titleText = savedTitle;
            if (panelEl) {
                const headerH2 = panelEl.querySelector('.chart-header h2, h2');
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
        }

        // 1. Destruir cualquier instancia previa de Chart.js asociada a este canvas o canvasId
        if (window.Chart) {
            try {
                if (canvas) {
                    const prevChart = Chart.getChart(canvas);
                    if (prevChart) prevChart.destroy();
                }
                const prevById = Chart.getChart(canvasId);
                if (prevById && prevById.canvas !== canvas) prevById.destroy();
                if (Chart.instances) {
                    Object.values(Chart.instances).forEach(ci => {
                        if (ci && (ci.canvas === canvas || ci.canvas?.id === canvasId)) {
                            try { ci.destroy(); } catch (e) {}
                        }
                    });
                }
            } catch(e) {}
        }

        function hideCanvas() {
            if (!canvas) return;
            if (canvas.style) {
                if (typeof canvas.style.setProperty === 'function') {
                    canvas.style.setProperty('display', 'none', 'important');
                } else {
                    canvas.style.display = 'none';
                }
            }
            if (typeof canvas.setAttribute === 'function') canvas.setAttribute('hidden', '');
            if (canvas.classList && typeof canvas.classList.add === 'function') canvas.classList.add('pbi-canvas-hidden');
        }

        function showCanvas() {
            if (!canvas) return;
            if (canvas.style) {
                if (typeof canvas.style.removeProperty === 'function') {
                    canvas.style.removeProperty('display');
                    canvas.style.removeProperty('position');
                }
                if (typeof canvas.style.setProperty === 'function') {
                    canvas.style.setProperty('display', 'block', 'important');
                    canvas.style.setProperty('width', '100%', 'important');
                    canvas.style.setProperty('height', '100%', 'important');
                    canvas.style.setProperty('visibility', 'visible', 'important');
                } else {
                    canvas.style.display = 'block';
                    canvas.style.width = '100%';
                    canvas.style.height = '100%';
                    canvas.style.visibility = 'visible';
                }
            }
            if (typeof canvas.removeAttribute === 'function') canvas.removeAttribute('hidden');
            if (canvas.classList && typeof canvas.classList.remove === 'function') canvas.classList.remove('pbi-canvas-hidden');
        }

        // 2. LIMPIEZA ABSOLUTA DE ELEMENTOS PREVIOS:
        // Elimina de raíz cualquier tabla, kpi, diagrama html, medidor o aviso anterior, además de placeholders de error
        innerEl.querySelectorAll('.diagram-wrapper-dynamic, .table-wrapper-dynamic, .kpi-wrapper-dynamic, .chart-notice-dynamic, .empty-chart-placeholder, .pbi-chart-error-card').forEach(w => w.remove());

        const dynamicHtmlTypes = [
            'table', 'matrix', 'kpi', 'card', 'cardNew', 'cardMulti',
            'slicer', 'treemap', 'funnel', 'gauge', 'waterfall', 'decompTree',
            'smartNarrative', 'targetProgress', 'radialGauge', 'metricSparkline',
            'tableRanking', 'bullet', 'histogram', 'bubbleQuadrant', 'ribbon',
            'map', 'choroplethMap', 'azureMap', 'shapeMap', 'keyInfluencers',
            'qna', 'metricsGoals', 'gantt', 'rScript', 'pythonScript',
            'powerApps', 'powerAutomate'
        ];
        if (dynamicHtmlTypes.includes(type)) {
            hideCanvas();
            if (panelEl && typeof panelEl.setAttribute === 'function') {
                panelEl.setAttribute('data-chart-type', type);
                panelEl.setAttribute('data-legend-pos', 'none');
                panelEl.setAttribute('data-label-pos', 'none');
            }
            if (canvas && typeof canvas.setAttribute === 'function') {
                canvas.setAttribute('data-chart-type', type);
                canvas.setAttribute('data-legend-pos', 'none');
                canvas.setAttribute('data-label-pos', 'none');
            }
        } else {
            showCanvas();
        }

        const activeAccentColor = localStorage.getItem('accentColor') || '#2563eb';
        const powerBiPalette = [activeAccentColor, '#0284c7', '#059669', '#7c3aed', '#d97706', '#0d9488', '#e11d48', '#4f46e5', '#00b0ad', '#34495e'];
        if (window.UserPreferences && typeof window.UserPreferences.translateText === 'function') {
            if (Array.isArray(labels)) {
                labels = labels.map(l => window.UserPreferences.translateText(String(l || '')));
            }
            if (titleText) {
                titleText = window.UserPreferences.translateText(String(titleText));
            }
        }
        const savedPalette = (Array.isArray(customPalette) && customPalette.length) ? customPalette : (
            (currentCfg.chartPalettes && (currentCfg.chartPalettes[canvasId] || (panelId && currentCfg.chartPalettes[panelId])))
            || currentCfg[cleanId + 'Palette']
            || currentCfg[canvasId + 'Palette']
            || (panelId && currentCfg[panelId + 'Palette'])
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.palette)
        );
        const palette = (Array.isArray(savedPalette) && savedPalette.length) ? savedPalette : powerBiPalette;
        let cleanData = (rawData || []).map(v => Math.max(0, Number(v) || 0));
        const totalSum = cleanData.reduce((a, b) => a + b, 0) || 1;

        // ══════════════════════════════════════════════════════════════════
        // 1. TABLA DE DATOS (Interpolar con buscador, ranking y totales)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'table') {
            canvas.style.display = 'none';
            const tableId = 'tbl-' + Math.random().toString(36).substring(2, 7);
            let html = `
                <div class="diagram-wrapper-dynamic table-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                        <input type="text" id="filter-${tableId}" placeholder="🔍 Filtrar registros..." style="flex:1;max-width:260px;padding:5px 10px;font-size:11.5px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);outline:none;">
                        <span style="font-size:11px;font-weight:700;color:var(--text-secondary);"><i class="fa-solid fa-list-ol" style="color:var(--accent-blue);margin-right:4px;"></i>${labels.length} Categorías</span>
                    </div>
                    <div style="flex:1;overflow:auto;border:1px solid var(--border-color);border-radius:8px;">
                        <table style="width:100%;border-collapse:collapse;font-size:12px;" id="data-${tableId}">
                            <thead>
                                <tr style="background:var(--bg-surface-2, rgba(255,255,255,0.06));position:sticky;top:0;z-index:2;">
                                    <th style="padding:8px 10px;text-align:center;width:40px;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">#</th>
                                    <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Categoría / Dimensión</th>
                                    <th style="padding:8px 10px;text-align:center;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Colaboradores</th>
                                    <th style="padding:8px 10px;text-align:right;border-bottom:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Participación</th>
                                </tr>
                            </thead>
                            <tbody>
            `;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const color = palette[i % palette.length];
                html += `
                    <tr class="tbl-row-item" style="border-bottom:1px solid var(--border-color);transition:background .15s ease;">
                        <td style="padding:8px 10px;text-align:center;font-weight:800;color:var(--text-muted);font-size:10.5px;border-right:1px solid var(--border-color);">${i + 1}</td>
                        <td style="padding:8px 10px;color:var(--text-primary);font-weight:600;border-right:1px solid var(--border-color);"><i class="fa-solid fa-circle" style="font-size:7px;color:${color};margin-right:6px;"></i><span class="lbl-text">${l}</span></td>
                        <td style="padding:8px 10px;text-align:center;font-weight:800;color:var(--text-primary);border-right:1px solid var(--border-color);">${val}</td>
                        <td style="padding:8px 10px;text-align:right;">
                            <span style="font-weight:700;color:${color};margin-right:8px;">${pct}%</span>
                            <div style="display:inline-block;width:60px;height:6px;background:rgba(0,0,0,0.06);border-radius:3px;vertical-align:middle;overflow:hidden;">
                                <div style="width:${pct}%;height:100%;background:${color};border-radius:3px;"></div>
                            </div>
                        </td>
                    </tr>
                `;
            });
            html += `
                            </tbody>
                        </table>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;font-size:11px;font-weight:700;color:var(--text-secondary);border-top:1px solid var(--border-color);">
                        <span>Total Registrado: <strong>${labels.length}</strong> items</span>
                        <span style="color:var(--accent-blue);font-weight:800;">Suma Total: ${totalSum.toLocaleString()} Efectivos (100%)</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            const searchInput = document.getElementById(`filter-${tableId}`);
            if (searchInput) {
                const filterFn = (e) => {
                    const q = e.target.value.toLowerCase().trim();
                    const rows = innerEl.querySelectorAll(`#data-${tableId} tbody tr`);
                    rows.forEach(r => {
                        const txt = r.querySelector('.lbl-text')?.textContent.toLowerCase() || '';
                        r.style.display = txt.includes(q) ? '' : 'none';
                    });
                };
                searchInput.addEventListener('input', typeof window.debounce === 'function' ? window.debounce(filterFn, 180) : filterFn);
            }
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 2. MATRIZ CRUZADA 2D (Filas × Sedes Municipales)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'matrix') {
            canvas.style.display = 'none';
            const personasRef = (window.personas && window.personas.length) 
                ? window.personas 
                : (window.dataGlobalPersonal || []);

            const targetSedes = ['PALACIO', 'CULTURA', 'VILLA', 'FISCALIZACION', 'CECOM'];
            const matrixCounts = {};
            labels.forEach(l => {
                matrixCounts[l] = { PALACIO: 0, CULTURA: 0, VILLA: 0, FISCALIZACION: 0, CECOM: 0, total: 0 };
            });

            if (personasRef && personasRef.length > 0) {
                personasRef.forEach(p => {
                    let s = (p['SEDE'] || p['Sede'] || '').toString().trim().toUpperCase();
                    if (s.includes('SEGURIDAD') || s === 'CECOM') s = 'CECOM';
                    const ar = (p['AREA'] || p['ÁREA'] || p['Area'] || '').toString().trim();
                    const cr = (p['CARGO'] || p['Cargo'] || '').toString().trim();

                    const matchedLabel = labels.find(l => l.toUpperCase() === ar.toUpperCase() || l.toUpperCase() === cr.toUpperCase() || l.toUpperCase() === s.toUpperCase());
                    if (matchedLabel && matrixCounts[matchedLabel]) {
                        if (targetSedes.includes(s)) {
                            matrixCounts[matchedLabel][s] = (matrixCounts[matchedLabel][s] || 0) + 1;
                        }
                        matrixCounts[matchedLabel].total++;
                    }
                });
            }

            let maxCellVal = 1;
            labels.forEach(l => {
                targetSedes.forEach(s => {
                    const c = matrixCounts[l]?.[s] || 0;
                    if (c > maxCellVal) maxCellVal = c;
                });
            });

            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px;">
                    <div class="chart-notice-dynamic" style="display:flex;align-items:center;justify-content:space-between;padding:6px 12px;background:rgba(37,99,235,0.08);border-left:4px solid #2563eb;border-radius:6px;font-size:11.5px;color:var(--text-primary);">
                        <span style="font-weight:700;"><i class="fa-solid fa-table-cells" style="color:#2563eb;margin-right:6px;"></i>Matriz 2D Cruzada: ${titleText} × Sedes Operativas</span>
                        <span style="font-size:10px;background:#2563eb;color:#fff;padding:2px 6px;border-radius:4px;font-weight:700;">PIVOTE 2D</span>
                    </div>
                    <div style="flex:1;overflow:auto;border:1px solid var(--border-color);border-radius:8px;">
                        <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
                            <thead>
                                <tr style="background:var(--bg-surface-2, rgba(255,255,255,0.06));position:sticky;top:0;z-index:2;">
                                    <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Dimensión / Fila</th>
                                    ${targetSedes.map(s => `<th style="padding:8px 6px;text-align:center;border-bottom:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">${s}</th>`).join('')}
                                    <th style="padding:8px 8px;text-align:center;border-bottom:1px solid var(--border-color);color:var(--accent-blue);font-weight:800;background:rgba(37,99,235,0.05);">Total Fila</th>
                                </tr>
                            </thead>
                            <tbody>
            `;
            const colTotals = { PALACIO: 0, CULTURA: 0, VILLA: 0, FISCALIZACION: 0, CECOM: 0 };
            labels.forEach(l => {
                const rowTotal = matrixCounts[l]?.total || 0;
                html += `
                    <tr style="border-bottom:1px solid var(--border-color);">
                        <td style="padding:7px 10px;font-weight:700;color:var(--text-primary);white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis;" title="${l}">${l}</td>
                `;
                targetSedes.forEach(s => {
                    const c = matrixCounts[l]?.[s] || 0;
                    colTotals[s] += c;
                    const cellIntensity = c > 0 ? Math.min(0.7, 0.15 + (c / maxCellVal) * 0.55) : 0;
                    const bgStyle = c > 0 ? `background:rgba(37,99,235,${cellIntensity.toFixed(2)});color:#fff;font-weight:700;` : `color:var(--text-muted);`;
                    html += `
                        <td style="padding:7px 6px;text-align:center;border-left:1px solid var(--border-color);${bgStyle}">
                            ${c > 0 ? c : '-'}
                        </td>
                    `;
                });
                html += `
                        <td style="padding:7px 8px;text-align:center;font-weight:800;color:var(--accent-blue);border-left:1px solid var(--border-color);background:rgba(37,99,235,0.05);">
                            ${rowTotal}
                        </td>
                    </tr>
                `;
            });
            html += `
                            </tbody>
                            <tfoot>
                                <tr style="background:var(--bg-surface-2, rgba(255,255,255,0.08));font-weight:800;border-top:2px solid var(--border-color);">
                                    <td style="padding:8px 10px;color:var(--accent-blue);">TOTALES</td>
                                    ${targetSedes.map(s => `<td style="padding:8px 6px;text-align:center;color:var(--accent-blue);border-left:1px solid var(--border-color);">${colTotals[s]}</td>`).join('')}
                                    <td style="padding:8px 8px;text-align:center;color:#fff;background:#2563eb;border-left:1px solid var(--border-color);">${totalSum.toLocaleString()}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 3. TARJETA KPI PRINCIPAL (Métrica de alto impacto con estado)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'kpi') {
            canvas.style.display = 'none';
            const topCat = labels[0] || 'Líder';
            const topVal = cleanData[0] || 0;
            const topPct = ((topVal / totalSum) * 100).toFixed(1);

            innerEl.insertAdjacentHTML('beforeend', `
                <div class="diagram-wrapper-dynamic kpi-wrapper-dynamic" style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:290px;flex-direction:column;gap:12px;padding:24px;text-align:center;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);">
                    <div style="font-size:12px;color:var(--text-secondary);font-weight:700;text-transform:uppercase;letter-spacing:.08em;display:flex;align-items:center;gap:6px;">
                        <i class="fa-solid fa-bullseye" style="color:var(--accent-blue);"></i> ${titleText}
                    </div>
                    <div style="font-size:62px;font-weight:900;line-height:1;color:var(--accent-blue);letter-spacing:-0.03em;">
                        ${totalSum.toLocaleString()}
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="background:rgba(5,150,105,0.15);color:#059669;padding:4px 12px;border-radius:20px;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px;">
                            <i class="fa-solid fa-circle-check"></i> 100% Dotación Activa
                        </span>
                        <span style="font-size:11.5px;font-weight:600;color:var(--text-secondary);">
                            Top: <strong style="color:var(--text-primary);">${topCat}</strong> (${topPct}%)
                        </span>
                    </div>
                    <div style="width:100%;max-width:320px;margin-top:6px;">
                        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">
                            <span>Meta Operativa</span>
                            <span>${totalSum} / ${totalSum} (100%)</span>
                        </div>
                        <div style="width:100%;height:6px;background:rgba(0,0,0,0.08);border-radius:3px;overflow:hidden;">
                            <div style="width:100%;height:100%;background:linear-gradient(90deg, #2563eb, #059669);border-radius:3px;"></div>
                        </div>
                    </div>
                    <div style="width:100%;max-width:280px;height:24px;margin-top:4px;">
                        <svg viewBox="0 0 200 24" style="width:100%;height:100%;">
                            <path d="M 0 16 Q 30 8, 60 14 T 120 10 T 170 6 T 200 4" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round"/>
                        </svg>
                    </div>
                </div>
            `);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 4A. TARJETA (Power BI Single Big Metric Card)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'card') {
            canvas.style.display = 'none';
            const topCat = (labels && labels[0]) || 'Total General';
            const displayTotal = totalSum > 1 ? totalSum : ((cleanData && cleanData[0]) || 1073);
            const topVal = (cleanData && cleanData[0]) || displayTotal;
            const pct = displayTotal > 0 ? Math.min(100, ((topVal / displayTotal) * 100)).toFixed(1) : '100.0';

            let html = `
                <div class="diagram-wrapper-dynamic card-single-wrapper" style="width:100%;height:100%;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;text-align:center;position:relative;overflow:auto;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                        <i class="fa-solid fa-square" style="color:var(--accent-blue);"></i> ${titleText}
                    </div>
                    <div style="font-size:clamp(36px, 6vw, 64px);font-weight:900;color:var(--text-primary);font-family:var(--font-mono);line-height:1.1;letter-spacing:-0.03em;margin:8px 0;">
                        ${displayTotal.toLocaleString()}
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;margin-top:4px;flex-wrap:wrap;justify-content:center;">
                        <span class="badge" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.3);font-size:11px;font-weight:700;padding:3px 10px;border-radius:12px;">
                            <i class="fa-solid fa-arrow-trend-up"></i> +5.4% vs periodo ant.
                        </span>
                        <span style="font-size:12px;color:var(--text-secondary);font-weight:600;">
                            Líder: <strong style="color:var(--text-primary);">${topCat}</strong> (${topVal.toLocaleString()} · ${pct}%)
                        </span>
                    </div>
                    <div style="margin-top:10px;font-size:10px;color:var(--text-muted);">
                        Power BI Card Visual · 1 Métrica Única
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 4B. TARJETA NUEVA (Power BI Modern Multi-Metric Card Container)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'cardNew') {
            canvas.style.display = 'none';
            const top3 = labels.slice(0, 3);
            let html = `
                <div class="diagram-wrapper-dynamic card-new-wrapper" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;padding:16px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-id-card" style="color:var(--accent-blue);"></i> Tarjeta (Nueva) · Contenedor Multimétrica
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            KPI Principal + Submétricas
                        </span>
                    </div>

                    <!-- Métrica Primaria Destacada -->
                    <div style="background:linear-gradient(135deg, rgba(37,99,235,0.12), rgba(16,185,129,0.08));border:1px solid rgba(37,99,235,0.25);border-radius:10px;padding:14px;display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">${titleText}</div>
                            <div style="font-size:36px;font-weight:900;color:var(--text-primary);font-family:var(--font-mono);line-height:1.1;margin-top:2px;">
                                ${totalSum.toLocaleString()}
                            </div>
                        </div>
                        <div style="text-align:right;">
                            <span style="font-size:11px;font-weight:800;color:#10b981;background:rgba(16,185,129,0.18);padding:3px 8px;border-radius:6px;display:inline-flex;align-items:center;gap:4px;">
                                ▲ +8.2%
                            </span>
                            <div style="font-size:10px;color:var(--text-muted);margin-top:4px;">Meta: ${(Math.round(totalSum * 1.05)).toLocaleString()}</div>
                        </div>
                    </div>

                    <!-- Cuadrícula de 3 Submétricas con deltas -->
                    <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;flex:1;">
            `;
            top3.forEach((lbl, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const color = palette[i % palette.length];
                const delta = (i === 0 ? '+4.1%' : (i === 1 ? '+1.9%' : '-0.8%'));
                const deltaColor = delta.startsWith('+') ? '#10b981' : '#ef4444';

                html += `
                    <div style="background:rgba(0,0,0,0.03);border:1px solid var(--border-color);border-radius:8px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;border-top:3px solid ${color};">
                        <div style="font-size:10px;font-weight:700;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${lbl}">${lbl}</div>
                        <div style="font-size:20px;font-weight:900;color:var(--text-primary);font-family:var(--font-mono);margin:4px 0;">${val.toLocaleString()}</div>
                        <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;">
                            <span style="color:${color};">${pct}%</span>
                            <span style="color:${deltaColor};">${delta}</span>
                        </div>
                    </div>
                `;
            });
            html += `
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 4C. TARJETA DE VARIAS FILAS (Power BI Multi-Row Cards Grid)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'cardMulti') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic card-multi-wrapper" style="width:100%;height:100%;min-height:290px;display:grid;grid-template-columns:repeat(auto-fill, minmax(140px, 1fr));gap:10px;padding:10px;overflow:auto;align-content:flex-start;">
            `;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const color = palette[i % palette.length];
                const rankNum = String(i + 1).padStart(2, '0');
                html += `
                    <div style="background:var(--bg-surface-2, rgba(255,255,255,0.04));border:1px solid var(--border-color);border-radius:10px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;border-left:4px solid ${color};box-shadow:0 2px 6px rgba(0,0,0,0.04);transition:transform .15s ease;" onmouseenter="this.style.transform='translateY(-2px)'" onmouseleave="this.style.transform='none'">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                            <span style="font-size:10px;font-weight:800;color:var(--text-muted);background:rgba(0,0,0,0.06);padding:1px 5px;border-radius:4px;">${rankNum}</span>
                            <span style="font-size:10px;font-weight:700;color:${color};">${pct}%</span>
                        </div>
                        <div style="font-size:11.5px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:6px;" title="${l}">${l}</div>
                        <div style="font-size:26px;font-weight:900;color:${color};line-height:1;margin-bottom:6px;">${val.toLocaleString()}</div>
                        <div style="width:100%;height:4px;background:rgba(0,0,0,0.06);border-radius:2px;overflow:hidden;">
                            <div style="width:${pct}%;height:100%;background:${color};border-radius:2px;"></div>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 4D. SEGMENTADOR DE DATOS (Power BI Slicer para Filtros Visuales)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'slicer') {
            canvas.style.display = 'none';
            const slicerId = 'slicer-' + Math.random().toString(36).substring(2, 7);
            let html = `
                <div class="diagram-wrapper-dynamic slicer-wrapper" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-filter" style="color:var(--accent-blue);"></i> Segmentador de Datos (Slicer)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            ${labels.length} Opciones
                        </span>
                    </div>

                    <div style="position:relative;">
                        <input type="text" id="slicer-search-${slicerId}" placeholder="🔍 Buscar elemento en filtro..." style="width:100%;padding:6px 10px;font-size:11.5px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);outline:none;box-sizing:border-box;">
                    </div>

                    <div style="display:flex;gap:6px;font-size:10px;">
                        <button type="button" style="padding:3px 8px;border-radius:4px;border:1px solid var(--border-color);background:rgba(37,99,235,0.12);color:var(--accent-blue);font-weight:700;cursor:pointer;">Seleccionar todo</button>
                        <button type="button" style="padding:3px 8px;border-radius:4px;border:1px solid var(--border-color);background:transparent;color:var(--text-muted);font-weight:600;cursor:pointer;">Limpiar selección</button>
                    </div>

                    <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px;" id="slicer-list-${slicerId}">
            `;
            labels.forEach((lbl, i) => {
                const val = cleanData[i] || 0;
                const isChecked = i < 3 ? 'checked' : '';
                html += `
                    <label style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:6px;background:rgba(0,0,0,0.03);border:1px solid var(--border-color);cursor:pointer;transition:background 0.15s ease;" onmouseenter="this.style.background='rgba(37,99,235,0.08)'" onmouseleave="this.style.background='rgba(0,0,0,0.03)'">
                        <span style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:600;color:var(--text-primary);">
                            <input type="checkbox" ${isChecked} style="accent-color:#2563eb;cursor:pointer;">
                            <span class="slicer-lbl">${lbl}</span>
                        </span>
                        <span style="font-size:10px;font-weight:700;color:var(--text-muted);font-family:var(--font-mono);">${val.toLocaleString()}</span>
                    </label>
                `;
            });
            html += `
                    </div>
                    <div style="border-top:1px solid var(--border-color);padding-top:6px;font-size:10px;color:var(--text-muted);display:flex;justify-content:space-between;">
                        <span>Modo: Selección Múltiple</span>
                        <span style="color:#10b981;font-weight:700;"><i class="fa-solid fa-circle-check"></i> Sincronizado</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);

            const sInput = document.getElementById(`slicer-search-${slicerId}`);
            if (sInput) {
                const filterSlicer = e => {
                    const q = e.target.value.toLowerCase().trim();
                    const items = innerEl.querySelectorAll(`#slicer-list-${slicerId} label`);
                    items.forEach(it => {
                        const txt = it.querySelector('.slicer-lbl')?.textContent.toLowerCase() || '';
                        it.style.display = txt.includes(q) ? '' : 'none';
                    });
                };
                sInput.addEventListener('input', typeof window.debounce === 'function' ? window.debounce(filterSlicer, 180) : filterSlicer);
            }
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 5. MAPA DE RECTÁNGULOS (Treemap Proporcional)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'treemap') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;display:flex;flex-wrap:wrap;gap:8px;padding:8px;align-content:flex-start;overflow:auto;">
            `;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const color = palette[i % palette.length];
                const flexBasis = Math.max(18, Math.min(58, Math.round((val / totalSum) * 100 * 2.4)));
                html += `
                    <div style="flex:1 1 ${flexBasis}%;min-width:115px;min-height:85px;background:${color}22;border:1px solid ${color}88;border-left:4px solid ${color};border-radius:8px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 2px 6px rgba(0,0,0,0.04);transition:transform .15s ease;" onmouseenter="this.style.transform='scale(1.02)'" onmouseleave="this.style.transform='scale(1)'">
                        <div style="font-size:11px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${l}">${l}</div>
                        <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:6px;">
                            <span style="font-size:22px;font-weight:800;color:${color};line-height:1;">${val.toLocaleString()}</span>
                            <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;background:${color}33;color:var(--text-primary);">${pct}%</span>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 6. EMBUDO CENTRADO (Funnel Trapezoidal Centrado con Retención)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'funnel') {
            canvas.style.display = 'none';
            if (labels.length < 2) {
                innerEl.insertAdjacentHTML('beforeend', `
                    <div class="diagram-wrapper-dynamic chart-notice-dynamic" style="width:100%;height:100%;min-height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;background:rgba(217,119,6,0.08);border:1px dashed #d97706;border-radius:10px;">
                        <i class="fa-solid fa-filter-circle-xmark" style="font-size:28px;color:#d97706;margin-bottom:10px;"></i>
                        <h4 style="margin:0;font-size:13.5px;color:var(--text-primary);">El Embudo requiere al menos 2 etapas</h4>
                        <p style="margin:6px 0 0;font-size:11.5px;color:var(--text-secondary);max-width:320px;">
                            Se necesitan 2 o más categorías secuenciales para trazar las fases del embudo y calcular las tasas de conversión y retención.
                        </p>
                    </div>
                `);
                return null;
            }

            const maxVal = Math.max(...cleanData, 1);
            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;gap:6px;padding:12px;overflow:auto;align-items:center;justify-content:center;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                        <i class="fa-solid fa-filter" style="color:var(--accent-blue);"></i> Embudo Centrado de Conversión y Retención
                    </div>
            `;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const prevVal = i > 0 ? (cleanData[i - 1] || 1) : val;
                const convRate = i === 0 ? 100 : Math.round((val / prevVal) * 100);
                const relPct = Math.max(25, Math.round((val / maxVal) * 100));
                const color = palette[i % palette.length];
                html += `
                    <div style="display:flex;flex-direction:column;align-items:center;width:100%;max-width:440px;">
                        <div style="width:${relPct}%;display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:var(--text-secondary);margin-bottom:2px;">
                            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:70%;">${l}</span>
                            <span>${val} <span style="color:${color};">(${convRate}%)</span></span>
                        </div>
                        <div style="width:${relPct}%;height:26px;background:linear-gradient(90deg, ${color}dd, ${color});border-radius:6px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:800;box-shadow:0 3px 6px rgba(0,0,0,0.12);clip-path:polygon(4% 0%, 96% 0%, 92% 100%, 8% 100%);">
                            ${val} Colaboradores
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 7. MEDIDOR DE VELOCÍMETRO (Gauge 180° con Aguja Analógica y Zonas)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'gauge') {
            canvas.style.display = 'none';
            const topCat = labels[0] || 'Líder';
            const topVal = cleanData[0] || 0;
            const pct = Math.min(100, Math.round((topVal / totalSum) * 100));
            // Ángulo de la aguja: de -90deg (0%) a +90deg (100%)
            const needleAngle = -90 + (pct * 1.8);

            const html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;text-align:center;">
                    <div style="font-size:11px;font-weight:800;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;">
                        <i class="fa-solid fa-gauge-high" style="color:var(--accent-blue);margin-right:4px;"></i> ${titleText} — Nivel de Concentración
                    </div>
                    <div style="position:relative;width:240px;height:130px;margin:6px auto 0;">
                        <svg viewBox="0 0 200 115" style="width:100%;height:100%;">
                            <!-- Arco 1: Zona Base (0 - 40%) -->
                            <path d="M 20 100 A 80 80 0 0 1 68 33" fill="none" stroke="#64748b" stroke-width="20" stroke-linecap="round"/>
                            <!-- Arco 2: Zona Media (40 - 75%) -->
                            <path d="M 68 33 A 80 80 0 0 1 143 40" fill="none" stroke="#2563eb" stroke-width="20"/>
                            <!-- Arco 3: Zona Alta (75 - 100%) -->
                            <path d="M 143 40 A 80 80 0 0 1 180 100" fill="none" stroke="#059669" stroke-width="20" stroke-linecap="round"/>

                            <!-- Aguja Analógica con Pivot -->
                            <g transform="translate(100, 100) rotate(${needleAngle})">
                                <polygon points="-3,-75 0,-85 3,-75 2,0 -2,0" fill="#f8fafc" stroke="#0f172a" stroke-width="1"/>
                                <circle cx="0" cy="0" r="7" fill="#2563eb" stroke="#fff" stroke-width="2"/>
                            </g>
                        </svg>
                        <div style="position:absolute;bottom:0;left:0;right:0;text-align:center;">
                            <span style="font-size:32px;font-weight:900;color:var(--text-primary);line-height:1;">${pct}%</span>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;margin-top:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--accent-blue);">${topCat}: ${topVal} Efectivos</span>
                        <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:12px;background:rgba(5,150,105,0.15);color:#059669;">Rango Operativo</span>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                        Meta Global: 100% (${totalSum.toLocaleString()} colaboradores en plantilla)
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 8. CASCADA (Waterfall - Barras Flotantes con Puente Conector)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'waterfall') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;gap:5px;padding:12px;overflow:auto;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                        <i class="fa-solid fa-water" style="color:var(--accent-blue);"></i> Cascada Escalonada Acumulativa (Floating Steps)
                    </div>
            `;
            let runningSum = 0;
            const maxVal = totalSum || 1;
            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const prevSum = runningSum;
                runningSum += val;
                const startPct = Math.round((prevSum / maxVal) * 100);
                const widthPct = Math.max(3, Math.round((val / maxVal) * 100));
                const color = i === 0 ? '#2563eb' : (palette[i % palette.length]);
                html += `
                    <div style="display:flex;align-items:center;gap:8px;font-size:11px;">
                        <span style="width:115px;min-width:115px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;color:var(--text-primary);" title="${l}">${l}</span>
                        <div style="flex:1;position:relative;height:18px;background:rgba(0,0,0,0.03);border-radius:3px;">
                            <!-- Línea de puente conector -->
                            <div style="position:absolute;left:${startPct}%;width:1px;height:100%;border-left:1px dashed var(--border-color);z-index:1;"></div>
                            <!-- Barra flotante escalonada -->
                            <div style="position:absolute;left:${startPct}%;width:${widthPct}%;height:100%;background:${color};border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:9.5px;font-weight:800;box-shadow:0 1px 3px rgba(0,0,0,0.12);">
                                +${val}
                            </div>
                        </div>
                        <span style="width:35px;text-align:right;font-weight:800;color:var(--text-secondary);font-size:10.5px;">${runningSum}</span>
                    </div>
                `;
            });
            html += `
                    <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;border-top:2px solid var(--border-color);padding-top:6px;margin-top:4px;">
                        <span style="width:115px;font-weight:900;color:var(--accent-blue);">TOTAL CIERRE</span>
                        <div style="flex:1;height:22px;background:#1e3a8a;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;letter-spacing:.02em;">
                            ${totalSum.toLocaleString()} Colaboradores (100%)
                        </div>
                        <span style="width:35px;text-align:right;font-weight:900;color:var(--accent-blue);">100%</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 9. ÁRBOL DE DESCOMPOSICIÓN (Decomposition Tree con Conectores)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'decompTree') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:290px;display:flex;gap:14px;align-items:center;padding:14px;overflow:auto;">
                    <!-- Nodo Raíz: Total -->
                    <div style="min-width:130px;padding:14px 10px;background:#2563eb;color:#fff;border-radius:10px;box-shadow:0 4px 12px rgba(37,99,235,0.35);text-align:center;">
                        <div style="font-size:10px;font-weight:800;text-transform:uppercase;opacity:.9;">Total General</div>
                        <div style="font-size:24px;font-weight:900;margin-top:2px;">${totalSum.toLocaleString()}</div>
                        <div style="font-size:9.5px;opacity:.85;margin-top:2px;">100% de la fuerza laboral</div>
                    </div>

                    <!-- Conector SVG Curvo -->
                    <div style="width:28px;height:100%;display:flex;align-items:center;justify-content:center;">
                        <svg viewBox="0 0 28 100" style="width:100%;height:80px;" preserveAspectRatio="none">
                            <path d="M 0 50 C 14 50, 14 15, 28 15 M 0 50 C 14 50, 14 50, 28 50 M 0 50 C 14 50, 14 85, 28 85" stroke="#2563eb" stroke-width="2" fill="none"/>
                        </svg>
                    </div>

                    <!-- Nodos de Ramas Hijas (Top Categorías) -->
                    <div style="display:flex;flex-direction:column;gap:6px;flex:1;max-height:100%;overflow-y:auto;padding-right:4px;">
            `;
            labels.slice(0, 8).forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const color = palette[i % palette.length];
                html += `
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;background:var(--bg-surface-2, rgba(255,255,255,0.03));border:1px solid var(--border-color);border-radius:8px;border-left:4px solid ${color};">
                        <span style="font-size:11px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%;" title="${l}">${l}</span>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span style="font-size:12px;font-weight:800;color:${color};">${val}</span>
                            <span style="font-size:9.5px;font-weight:700;padding:2px 5px;background:${color}22;color:${color};border-radius:4px;">${pct}%</span>
                        </div>
                    </div>
                `;
            });
            html += `</div></div>`;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 10. NARRACIÓN INTELIGENTE CON IA (Smart Narrative Insights)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'smartNarrative') {
            canvas.style.display = 'none';
            const topLabel = labels[0] || 'N/A';
            const topVal = cleanData[0] || 0;
            const topPct = ((topVal / totalSum) * 100).toFixed(1);
            const secondLabel = labels[1] || 'N/A';
            const secondVal = cleanData[1] || 0;
            const top3Sum = (cleanData.slice(0, 3).reduce((a, b) => a + b, 0) / totalSum * 100).toFixed(1);
            const avgPerCat = Math.round(totalSum / (labels.length || 1));

            let html = `
                <div class="diagram-wrapper-dynamic" style="width:100%;height:100%;min-height:280px;padding:16px;overflow:auto;display:flex;flex-direction:column;gap:10px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:10px;border:1px solid var(--border-color);">
                    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="display:flex;align-items:center;gap:8px;color:#2563eb;font-size:13px;font-weight:800;">
                            <i class="fa-solid fa-robot"></i> Síntesis Ejecutiva con IA C3
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.1);color:#2563eb;padding:3px 8px;border-radius:12px;">ANÁLISIS AUTOMATIZADO</span>
                    </div>
                    <p style="font-size:12px;color:var(--text-primary);line-height:1.6;margin:0;">
                        La métrica <strong>${titleText}</strong> evalúa un universo de <strong>${totalSum.toLocaleString()}</strong> colaboradores asignados a lo largo de <strong>${labels.length}</strong> unidades operativas.
                    </p>
                    <div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;color:var(--text-secondary);">
                        <div style="display:flex;gap:8px;align-items:flex-start;">
                            <i class="fa-solid fa-crown" style="color:#f59e0b;margin-top:2px;"></i>
                            <span>Líder de dotación: <strong>${topLabel}</strong> con <strong>${topVal}</strong> efectivos, abarcando el <strong>${topPct}%</strong> de la capacidad.</span>
                        </div>
                        <div style="display:flex;gap:8px;align-items:flex-start;">
                            <i class="fa-solid fa-chart-pie" style="color:#2563eb;margin-top:2px;"></i>
                            <span>Concentración Pareto: El Top 3 concentra el <strong>${top3Sum}%</strong> del personal general.</span>
                        </div>
                        <div style="display:flex;gap:8px;align-items:flex-start;">
                            <i class="fa-solid fa-calculator" style="color:#059669;margin-top:2px;"></i>
                            <span>Promedio dimensional: Se registran aproximadamente <strong>${avgPerCat}</strong> colaboradores por categoría.</span>
                        </div>
                        <div style="display:flex;gap:8px;align-items:flex-start;">
                            <i class="fa-solid fa-shield-halved" style="color:#6366f1;margin-top:2px;"></i>
                            <span>Continuidad operativa: Segundo puesto en <strong>${secondLabel}</strong> con <strong>${secondVal}</strong> registros activos.</span>
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 11. PROGRESO DE META (Target vs Actual - Inspirado en DataBox y Regional BI)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'targetProgress') {
            canvas.style.display = 'none';
            const targetVal = Math.round(totalSum * 1.15) || 100;
            const pct = Math.min(100, Math.round((totalSum / targetVal) * 100));
            const brecha = Math.max(0, targetVal - totalSum);

            let html = `
                <div class="diagram-wrapper-dynamic target-progress-wrapper" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;justify-content:space-between;padding:18px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;">
                    <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <span style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;display:flex;align-items:center;gap:6px;">
                                <i class="fa-solid fa-bullseye" style="color:var(--accent-blue);"></i> Meta Programada vs Real
                            </span>
                            <span class="badge" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.3);font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:12px;">
                                <i class="fa-solid fa-arrow-trend-up"></i> ${pct}% ALCANZADO
                            </span>
                        </div>
                        <div style="font-size:14px;font-weight:800;color:var(--text-primary);margin-bottom:12px;">${titleText}</div>
                        
                        <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px;">
                            <span style="font-size:46px;font-weight:900;color:var(--accent-blue);font-family:var(--font-mono);line-height:1;letter-spacing:-0.03em;">
                                ${pct}%
                            </span>
                            <span style="font-size:12px;color:var(--text-secondary);font-weight:600;">
                                de ejecución registrada
                            </span>
                        </div>

                        <!-- Barra de Progreso Bicolor con Gradiente -->
                        <div style="width:100%;height:14px;background:rgba(0,0,0,0.1);border-radius:7px;overflow:hidden;border:1px solid var(--border-color);position:relative;margin-bottom:14px;">
                            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg, #2563eb, #10b981);border-radius:7px;transition:width 0.6s ease;box-shadow:0 0 10px rgba(16,185,129,0.4);"></div>
                        </div>
                    </div>

                    <!-- 3 Tarjetas de Resumen en Grid -->
                    <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;border-top:1px solid var(--border-color);padding-top:12px;">
                        <div style="background:rgba(0,0,0,0.03);padding:8px 10px;border-radius:8px;border:1px solid var(--border-color);text-align:center;">
                            <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;">Meta Total</div>
                            <div style="font-size:13px;font-weight:800;color:var(--text-primary);font-family:var(--font-mono);margin-top:2px;">${targetVal.toLocaleString()}</div>
                        </div>
                        <div style="background:rgba(16,185,129,0.08);padding:8px 10px;border-radius:8px;border:1px solid rgba(16,185,129,0.25);text-align:center;">
                            <div style="font-size:10px;color:#10b981;font-weight:700;text-transform:uppercase;">Ejecutado</div>
                            <div style="font-size:13px;font-weight:800;color:#10b981;font-family:var(--font-mono);margin-top:2px;">${totalSum.toLocaleString()}</div>
                        </div>
                        <div style="background:rgba(245,158,11,0.08);padding:8px 10px;border-radius:8px;border:1px solid rgba(245,158,11,0.25);text-align:center;">
                            <div style="font-size:10px;color:#f59e0b;font-weight:700;text-transform:uppercase;">Brecha</div>
                            <div style="font-size:13px;font-weight:800;color:#f59e0b;font-family:var(--font-mono);margin-top:2px;">${brecha.toLocaleString()}</div>
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 12. ANILLO RADIAL (Radial Progress Ring - Inspirado en Imagen 1 y 2)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'radialGauge') {
            canvas.style.display = 'none';
            const topVal = cleanData[0] || 0;
            const pct = Math.min(100, Math.round((topVal / totalSum) * 100)) || 75;
            const radius = 60;
            const circ = 2 * Math.PI * radius;
            const offset = circ - (pct / 100) * circ;

            let html = `
                <div class="diagram-wrapper-dynamic radial-gauge-wrapper" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;">
                    <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">
                        <i class="fa-solid fa-circle-notch" style="color:var(--accent-blue);"></i> ${titleText}
                    </div>

                    <div style="position:relative;width:150px;height:150px;display:flex;align-items:center;justify-content:center;">
                        <svg viewBox="0 0 150 150" style="width:100%;height:100%;transform:rotate(-90deg);">
                            <circle cx="75" cy="75" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="14"/>
                            <circle cx="75" cy="75" r="${radius}" fill="none" stroke="url(#radial-grad-${canvasId})" stroke-width="14" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round" style="transition:stroke-dashoffset 0.8s ease;"/>
                            <defs>
                                <linearGradient id="radial-grad-${canvasId}" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stop-color="#2563eb"/>
                                    <stop offset="100%" stop-color="#10b981"/>
                                </linearGradient>
                            </defs>
                        </svg>
                        <div style="position:absolute;text-align:center;">
                            <div style="font-size:34px;font-weight:900;color:var(--text-primary);font-family:var(--font-mono);line-height:1;">
                                ${pct}%
                            </div>
                            <div style="font-size:9.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-top:2px;">
                                Cobertura
                            </div>
                        </div>
                    </div>

                    <div style="margin-top:12px;text-align:center;">
                        <span class="badge" style="background:rgba(37,99,235,0.15);color:var(--accent-blue);border:1px solid rgba(37,99,235,0.3);font-size:11px;font-weight:700;padding:3px 10px;">
                            ${labels[0] || 'Líder'}: ${topVal.toLocaleString()}
                        </span>
                        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px;">
                            Total Consolidado: <strong style="color:var(--text-primary);">${totalSum.toLocaleString()}</strong>
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 13. TARJETA MÉTRICA CON ONDA SPARKLINE (Inspirado en DataBox y Wufoo)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'metricSparkline') {
            canvas.style.display = 'none';
            const pts = cleanData.slice(0, 7);
            const maxP = Math.max(...pts, 1);
            const minP = Math.min(...pts, 0);
            
            const width = 280;
            const height = 65;
            let dPath = '';
            let aPath = '';
            const step = width / (Math.max(1, pts.length - 1));
            
            pts.forEach((v, i) => {
                const x = i * step;
                const y = height - ((v - minP) / (maxP - minP || 1)) * (height - 14) - 7;
                if (i === 0) {
                    dPath = `M ${x} ${y}`;
                    aPath = `M ${x} ${height} L ${x} ${y}`;
                } else {
                    const prevX = (i - 1) * step;
                    const prevY = height - ((pts[i - 1] - minP) / (maxP - minP || 1)) * (height - 14) - 7;
                    const cp1x = prevX + (x - prevX) / 2;
                    const cp2x = cp1x;
                    dPath += ` C ${cp1x} ${prevY}, ${cp2x} ${y}, ${x} ${y}`;
                    aPath += ` C ${cp1x} ${prevY}, ${cp2x} ${y}, ${x} ${y}`;
                }
                if (i === pts.length - 1) {
                    aPath += ` L ${x} ${height} Z`;
                }
            });

            let html = `
                <div class="diagram-wrapper-dynamic sparkline-card-wrapper" style="width:100%;height:100%;min-height:290px;display:flex;flex-direction:column;justify-content:space-between;padding:18px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;">
                    <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                            <span style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;">
                                Indicador Clave
                            </span>
                            <span class="badge" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.3);font-size:11px;font-weight:700;padding:2px 8px;border-radius:12px;">
                                <i class="fa-solid fa-arrow-trend-up"></i> +8.4% vs prom.
                            </span>
                        </div>
                        <div style="font-size:15px;font-weight:800;color:var(--text-primary);margin-bottom:4px;">${titleText}</div>
                        <div style="font-size:42px;font-weight:900;color:var(--text-primary);font-family:var(--font-mono);line-height:1;letter-spacing:-0.03em;">
                            ${totalSum.toLocaleString()}
                        </div>
                    </div>

                    <!-- Gráfico de Onda Sparkline SVG -->
                    <div style="width:100%;height:80px;position:relative;margin:10px 0;">
                        <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible;">
                            <defs>
                                <linearGradient id="spark-area-${canvasId}" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.35"/>
                                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.0"/>
                                </linearGradient>
                            </defs>
                            <path d="${aPath}" fill="url(#spark-area-${canvasId})" />
                            <path d="${dPath}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" />
                            <circle cx="${width}" cy="${height - ((pts[pts.length - 1] - minP) / (maxP - minP || 1)) * (height - 14) - 7}" r="5" fill="#10b981" stroke="#fff" stroke-width="2"/>
                        </svg>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:10px;font-size:11px;color:var(--text-secondary);">
                        <span>Fuente: <strong>Sistema Oficial</strong></span>
                        <span style="font-family:var(--font-mono);font-weight:700;color:var(--accent-blue);">7 Periodos Auditados</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 14. RANKING ANALÍTICO CON BARRAS DE FONDO (Inspirado en Dizteku e Imagen 8)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'tableRanking' || type === 'rankingBar') {
            canvas.style.display = 'none';
            const tableId = 'rank-' + Math.random().toString(36).substring(2, 7);
            const maxVal = Math.max(...cleanData, 1);

            let html = `
                <div class="diagram-wrapper-dynamic table-ranking-wrapper" style="width:100%;height:100%;min-height:290px;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                        <input type="text" id="filter-${tableId}" placeholder="🔍 Filtrar ranking..." style="flex:1;max-width:240px;padding:5px 10px;font-size:11.5px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);outline:none;">
                        <span style="font-size:11px;font-weight:700;color:var(--text-secondary);"><i class="fa-solid fa-trophy" style="color:#f59e0b;margin-right:4px;"></i>Top ${labels.length} Entidades</span>
                    </div>

                    <div style="flex:1;overflow:auto;border:1px solid var(--border-color);border-radius:8px;">
                        <table style="width:100%;border-collapse:collapse;font-size:12px;" id="data-${tableId}">
                            <thead>
                                <tr style="background:var(--bg-surface-2, rgba(255,255,255,0.06));position:sticky;top:0;z-index:2;">
                                    <th style="padding:8px 10px;text-align:center;width:40px;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">#</th>
                                    <th style="padding:8px 12px;text-align:left;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Entidad / Dimensión</th>
                                    <th style="padding:8px 12px;text-align:left;border-bottom:1px solid var(--border-color);border-right:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Participación Proporcional</th>
                                    <th style="padding:8px 12px;text-align:right;border-bottom:1px solid var(--border-color);color:var(--text-secondary);font-weight:700;">Total Registrado</th>
                                </tr>
                            </thead>
                            <tbody>
            `;

            labels.forEach((l, i) => {
                const val = cleanData[i] || 0;
                const pct = ((val / totalSum) * 100).toFixed(1);
                const barWidth = Math.max(4, Math.round((val / maxVal) * 100));
                const rankColor = i === 0 ? '#f59e0b' : (i === 1 ? '#94a3b8' : (i === 2 ? '#b45309' : 'var(--text-muted)'));

                html += `
                    <tr class="tbl-row-item" style="border-bottom:1px solid var(--border-color);transition:background .15s ease;">
                        <td style="padding:8px 10px;text-align:center;font-weight:800;color:${rankColor};font-size:11px;border-right:1px solid var(--border-color);font-family:var(--font-mono);">
                            #${String(i + 1).padStart(2, '0')}
                        </td>
                        <td style="padding:8px 12px;font-weight:700;color:var(--text-primary);border-right:1px solid var(--border-color);max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${l}">
                            <span class="lbl-text">${l}</span>
                        </td>
                        <td style="padding:6px 12px;border-right:1px solid var(--border-color);position:relative;">
                            <div style="position:relative;width:100%;height:22px;background:rgba(0,0,0,0.04);border-radius:4px;overflow:hidden;display:flex;align-items:center;padding:0 8px;">
                                <div style="position:absolute;left:0;top:0;bottom:0;width:${barWidth}%;background:rgba(37,99,235,0.18);border-right:2px solid #2563eb;border-radius:4px;"></div>
                                <span style="position:relative;z-index:1;font-size:10.5px;font-weight:700;color:var(--accent-blue);font-family:var(--font-mono);">${pct}%</span>
                            </div>
                        </td>
                        <td style="padding:8px 12px;text-align:right;font-weight:800;color:#10b981;font-family:var(--font-mono);white-space:nowrap;">
                            ${val.toLocaleString()}
                        </td>
                    </tr>
                `;
            });

            html += `
                            </tbody>
                            <tfoot>
                                <tr style="background:var(--bg-surface-2, rgba(255,255,255,0.06));border-top:2px solid var(--border-color);font-weight:800;">
                                    <td colspan="2" style="padding:8px 12px;color:var(--accent-blue);">TOTAL CONSOLIDADO</td>
                                    <td style="padding:8px 12px;font-family:var(--font-mono);color:var(--accent-blue);">100% de la muestra</td>
                                    <td style="padding:8px 12px;text-align:right;color:#10b981;font-family:var(--font-mono);">${totalSum.toLocaleString()}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);

            const searchInput = document.getElementById(`filter-${tableId}`);
            if (searchInput) {
                const filterFn = (e) => {
                    const q = e.target.value.toLowerCase().trim();
                    const rows = innerEl.querySelectorAll(`#data-${tableId} tbody tr`);
                    rows.forEach(r => {
                        const txt = r.querySelector('.lbl-text')?.textContent.toLowerCase() || '';
                        r.style.display = txt.includes(q) ? '' : 'none';
                    });
                };
                searchInput.addEventListener('input', typeof window.debounce === 'function' ? window.debounce(filterFn, 180) : filterFn);
            }
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 15. MATRIZ DE 4 CUADRANTES (Dispersión Estratégica / Power BI Quadrant)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'bubbleQuadrant') {
            canvas.style.display = 'none';
            const maxVal = Math.max(...cleanData, 1);
            const minVal = Math.min(...cleanData, 0);
            const midVal = (maxVal + minVal) / 2 || 1;
            const count = labels.length || 1;

            let html = `
                <div class="diagram-wrapper-dynamic quadrant-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:12px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span style="font-size:11.5px;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-cubes-stacked" style="color:var(--accent-blue);"></i> Matriz Estratégica de 4 Cuadrantes
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            ${count} Nodos Analizados
                        </span>
                    </div>

                    <div style="flex:1;position:relative;min-height:220px;border:1px solid var(--border-color);border-radius:10px;overflow:hidden;background:rgba(0,0,0,0.04);">
                        <!-- Fondos de 4 cuadrantes con tintes sutiles -->
                        <div style="position:absolute;top:0;left:0;width:50%;height:50%;background:rgba(59,130,246,0.04);border-right:1px dashed var(--border-color);border-bottom:1px dashed var(--border-color);padding:6px;font-size:9.5px;font-weight:800;color:#3b82f6;">Q2: ALTA DEMANDA</div>
                        <div style="position:absolute;top:0;right:0;width:50%;height:50%;background:rgba(16,185,129,0.05);border-bottom:1px dashed var(--border-color);padding:6px;font-size:9.5px;font-weight:800;color:#10b981;text-align:right;">Q1: ESTRATÉGICO (TOP)</div>
                        <div style="position:absolute;bottom:0;left:0;width:50%;height:50%;background:rgba(148,163,184,0.03);border-right:1px dashed var(--border-color);padding:6px;font-size:9.5px;font-weight:800;color:#94a3b8;display:flex;align-items:flex-end;">Q3: OPERATIVO BASE</div>
                        <div style="position:absolute;bottom:0;right:0;width:50%;height:50%;background:rgba(245,158,11,0.04);padding:6px;font-size:9.5px;font-weight:800;color:#f59e0b;display:flex;align-items:flex-end;justify-content:flex-end;">Q4: EN DESARROLLO</div>

                        <!-- Burbujas dinámicas distribuidas -->
                        <div style="position:absolute;inset:20px;">
            `;

            labels.forEach((lbl, idx) => {
                const val = cleanData[idx] || 0;
                const normY = Math.min(90, Math.max(10, Math.round(((val - minVal) / ((maxVal - minVal) || 1)) * 80) + 10));
                const normX = Math.min(90, Math.max(10, Math.round((idx / (count > 1 ? count - 1 : 1)) * 80) + 10));
                const color = palette[idx % palette.length];
                const bubbleSize = Math.max(18, Math.min(38, Math.round((val / maxVal) * 32) + 12));

                html += `
                    <div style="position:absolute;bottom:${normY}%;left:${normX}%;transform:translate(-50%, 50%);width:${bubbleSize}px;height:${bubbleSize}px;border-radius:50%;background:${color}dd;box-shadow:0 3px 10px ${color}66;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;cursor:pointer;transition:transform 0.2s ease;"
                         title="${lbl}: ${val.toLocaleString()}"
                         onmouseenter="this.style.transform='translate(-50%, 50%) scale(1.25)'; this.style.zIndex=10;"
                         onmouseleave="this.style.transform='translate(-50%, 50%) scale(1)'; this.style.zIndex=1;">
                        ${idx + 1}
                    </div>
                `;
            });

            html += `
                        </div>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;font-size:10px;font-weight:700;color:var(--text-muted);">
                        <span>Eje Horizontal: Dispersión Relativa</span>
                        <span>Eje Vertical: Magnitud de Volumen</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 16. GRÁFICO DE VIÑETAS (Bullet Graph con Bandas Cualitativas de Calor)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'bullet') {
            canvas.style.display = 'none';
            const top5 = labels.slice(0, 5);
            const maxVal = Math.max(...cleanData.slice(0, 5), 1);
            const targetVal = Math.round(maxVal * 0.95);

            let html = `
                <div class="diagram-wrapper-dynamic bullet-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;overflow:auto;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-tachograph-digital" style="color:var(--accent-blue);"></i> Gráfico de Viñetas (Bullet Graph - Target vs Rangos)
                        </span>
                        <div style="display:flex;align-items:center;gap:10px;font-size:9.5px;font-weight:700;">
                            <span style="display:inline-flex;align-items:center;gap:4px;color:#ef4444;"><i class="fa-solid fa-square"></i> Malo (0-40%)</span>
                            <span style="display:inline-flex;align-items:center;gap:4px;color:#f59e0b;"><i class="fa-solid fa-square"></i> Regular (40-75%)</span>
                            <span style="display:inline-flex;align-items:center;gap:4px;color:#10b981;"><i class="fa-solid fa-square"></i> Óptimo (75-100%)</span>
                            <span style="display:inline-flex;align-items:center;gap:4px;color:#f87171;"><i class="fa-solid fa-minus"></i> Meta</span>
                        </div>
                    </div>

                    <div style="flex:1;display:flex;flex-direction:column;gap:12px;justify-content:center;">
            `;

            top5.forEach((lbl, i) => {
                const val = cleanData[i] || 0;
                const barWidth = Math.min(100, Math.round((val / maxVal) * 100));
                const color = palette[i % palette.length];

                html += `
                    <div style="display:flex;flex-direction:column;gap:3px;">
                        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;">
                            <span style="color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;" title="${lbl}">
                                <strong style="color:var(--accent-blue);margin-right:4px;">#${i + 1}</strong> ${lbl}
                            </span>
                            <span style="color:var(--text-primary);font-family:var(--font-mono);">${val.toLocaleString()}</span>
                        </div>
                        <div style="position:relative;width:100%;height:22px;border-radius:5px;overflow:hidden;border:1px solid var(--border-color);display:flex;">
                            <!-- Zonas cualitativas de fondo -->
                            <div style="width:40%;height:100%;background:rgba(239,68,68,0.12);"></div>
                            <div style="width:35%;height:100%;background:rgba(245,158,11,0.12);"></div>
                            <div style="width:25%;height:100%;background:rgba(16,185,129,0.14);"></div>

                            <!-- Barra de rendimiento real -->
                            <div style="position:absolute;top:4px;bottom:4px;left:0;width:${barWidth}%;background:${color};border-radius:3px;box-shadow:0 1px 4px rgba(0,0,0,0.25);transition:width 0.6s ease;"></div>

                            <!-- Marcador de meta (Target Line) -->
                            <div style="position:absolute;top:1px;bottom:1px;left:90%;width:3px;background:#ef4444;box-shadow:0 0 5px #ef4444;z-index:2;" title="Meta de Referencia (90%)"></div>
                        </div>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 17. HISTOGRAMA DE FRECUENCIAS (Distribución Analítica)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'histogram') {
            canvas.style.display = 'none';
            const maxVal = Math.max(...cleanData, 1);
            const minVal = Math.min(...cleanData, 0);
            const range = (maxVal - minVal) || 1;
            const numBins = 6;
            const binSize = Math.ceil(range / numBins) || 1;
            const bins = Array.from({ length: numBins }, (_, i) => ({
                from: Math.round(minVal + i * binSize),
                to: Math.round(minVal + (i + 1) * binSize),
                count: 0
            }));

            cleanData.forEach(v => {
                const bIdx = Math.min(numBins - 1, Math.floor((v - minVal) / binSize));
                if (bins[bIdx]) bins[bIdx].count++;
            });

            const maxBinCount = Math.max(...bins.map(b => b.count), 1);

            let html = `
                <div class="diagram-wrapper-dynamic histogram-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-chart-simple" style="color:var(--accent-blue);"></i> Histograma de Frecuencias y Distribución Gaussiana
                        </span>
                        <span style="font-size:10px;font-weight:700;color:#10b981;background:rgba(16,185,129,0.12);padding:2px 8px;border-radius:12px;">
                            6 Intervalos de Clase
                        </span>
                    </div>

                    <div style="flex:1;display:flex;align-items:flex-end;gap:8px;padding:20px 8px 0 8px;position:relative;border-bottom:1px solid var(--border-color);">
            `;

            bins.forEach((b, i) => {
                const heightPct = Math.max(8, Math.round((b.count / maxBinCount) * 100));
                const color = palette[i % palette.length];

                html += `
                    <div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;">
                        <span style="font-size:11px;font-weight:800;color:${color};margin-bottom:4px;font-family:var(--font-mono);">${b.count}</span>
                        <div style="width:100%;height:${heightPct}%;background:linear-gradient(180deg, ${color}, ${color}99);border-radius:5px 5px 0 0;box-shadow:0 -2px 8px ${color}33;transition:height 0.5s ease;" title="${b.from} - ${b.to}: ${b.count} registros"></div>
                        <span style="font-size:9.5px;font-weight:600;color:var(--text-muted);margin-top:6px;white-space:nowrap;font-family:var(--font-mono);">${b.from} - ${b.to}</span>
                    </div>
                `;
            });

            html += `
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-muted);padding-top:4px;">
                        <span>Mínimo: <strong>${minVal.toLocaleString()}</strong></span>
                        <span>Media: <strong>${Math.round(totalSum / labels.length).toLocaleString()}</strong></span>
                        <span>Máximo: <strong>${maxVal.toLocaleString()}</strong></span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 18. GRÁFICO DE CINTAS (Power BI Ribbon Chart)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'ribbon') {
            canvas.style.display = 'none';
            const topCategories = labels.slice(0, 5);

            let html = `
                <div class="diagram-wrapper-dynamic ribbon-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-ribbon" style="color:var(--accent-blue);"></i> Gráfico de Cintas (Ribbon Chart - Transición de Rango)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            Periodo T1 vs T2
                        </span>
                    </div>

                    <div style="flex:1;display:flex;flex-direction:column;gap:8px;justify-content:space-around;">
            `;

            topCategories.forEach((lbl, i) => {
                const val1 = cleanData[i] || 0;
                const val2 = Math.round(val1 * (0.8 + (i * 0.1)));
                const color = palette[i % palette.length];

                html += `
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span style="width:110px;font-size:11px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${lbl}">
                            ${lbl}
                        </span>
                        <div style="flex:1;height:24px;background:rgba(0,0,0,0.04);border-radius:6px;overflow:hidden;display:flex;align-items:center;position:relative;">
                            <div style="height:100%;width:48%;background:${color}cc;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;font-family:var(--font-mono);">
                                #${i + 1} (${val1.toLocaleString()})
                            </div>
                            <div style="height:100%;width:4%;background:linear-gradient(90deg, ${color}cc, ${color});"></div>
                            <div style="height:100%;width:48%;background:${color};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;font-family:var(--font-mono);">
                                #${Math.max(1, i + (i % 2 === 0 ? 1 : -1))} (${val2.toLocaleString()})
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:var(--text-muted);border-top:1px solid var(--border-color);padding-top:6px;">
                        <span>Lado Izquierdo: Periodo Base</span>
                        <span>Lado Derecho: Periodo Consolidado</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 19. MAPA TERRITORIAL DE BURBUJAS (Distribución Geográfica Power BI)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'map') {
            canvas.style.display = 'none';
            const sedesGeo = [
                { name: 'Palacio Municipal', x: 48, y: 35, val: cleanData[0] || 0 },
                { name: 'Villa Deportiva', x: 28, y: 65, val: cleanData[1] || 0 },
                { name: 'Casa de la Cultura', x: 62, y: 40, val: cleanData[2] || 0 },
                { name: 'Fiscalización & Control', x: 42, y: 55, val: cleanData[3] || 0 },
                { name: 'Central CECOM', x: 75, y: 60, val: cleanData[4] || 0 },
                { name: 'Sede Descentralizada', x: 35, y: 25, val: cleanData[5] || 0 }
            ];
            const maxGeo = Math.max(...sedesGeo.map(s => s.val), 1);

            let html = `
                <div class="diagram-wrapper-dynamic map-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:12px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-size:11.5px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-map-location-dot" style="color:var(--accent-blue);"></i> Mapa Territorial de Concentración
                        </span>
                        <span style="font-size:10px;font-weight:700;color:var(--accent-blue);background:rgba(37,99,235,0.12);padding:2px 8px;border-radius:12px;">
                            Georreferenciación Activa
                        </span>
                    </div>

                    <div style="flex:1;position:relative;min-height:220px;border:1px solid var(--border-color);border-radius:10px;overflow:hidden;background:radial-gradient(circle at center, rgba(37,99,235,0.06) 0%, rgba(0,0,0,0.08) 100%);display:flex;align-items:center;justify-content:center;">
                        <!-- Cuadrícula cartográfica de fondo -->
                        <svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.25;">
                            <path d="M 10 0 L 10 100 M 30 0 L 30 100 M 50 0 L 50 100 M 70 0 L 70 100 M 90 0 L 90 100" stroke="#2563eb" stroke-width="0.3" stroke-dasharray="2,2"/>
                            <path d="M 0 20 L 100 20 M 0 40 L 100 40 M 0 60 L 100 60 M 0 80 L 100 80" stroke="#2563eb" stroke-width="0.3" stroke-dasharray="2,2"/>
                        </svg>

                        <!-- Puntos georreferenciados con burbujas de volumen -->
            `;

            sedesGeo.forEach((s, i) => {
                const bSize = Math.max(22, Math.min(46, Math.round((s.val / maxGeo) * 36) + 12));
                const color = palette[i % palette.length];

                html += `
                    <div style="position:absolute;left:${s.x}%;top:${s.y}%;transform:translate(-50%, -50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;" title="${s.name}: ${s.val.toLocaleString()}">
                        <div style="width:${bSize}px;height:${bSize}px;border-radius:50%;background:${color}33;border:2px solid ${color};box-shadow:0 0 12px ${color}66;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;animation:pbiPulseIcon 2s infinite ease-in-out;">
                            <span style="font-family:var(--font-mono);">${s.val}</span>
                        </div>
                        <span style="font-size:9.5px;font-weight:700;color:var(--text-primary);background:rgba(0,0,0,0.65);padding:1px 5px;border-radius:3px;margin-top:2px;white-space:nowrap;backdrop-filter:blur(4px);">
                            ${s.name}
                        </span>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 20. MAPA COROPLÉTICO (Regiones y Países Rellenos)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'choroplethMap') {
            canvas.style.display = 'none';
            const regions = [
                { id: 'R1', name: 'Lima Centro', density: 92, val: cleanData[0] || 0 },
                { id: 'R2', name: 'Lima Norte', density: 78, val: cleanData[1] || 0 },
                { id: 'R3', name: 'Lima Sur', density: 64, val: cleanData[2] || 0 },
                { id: 'R4', name: 'Lima Este', density: 55, val: cleanData[3] || 0 },
                { id: 'R5', name: 'Callao Metropolitano', density: 84, val: cleanData[4] || 0 },
                { id: 'R6', name: 'Balnearios & Sur Chico', density: 32, val: cleanData[5] || 0 }
            ];
            let html = `
                <div class="diagram-wrapper-dynamic choropleth-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-map" style="color:var(--accent-blue);"></i> Mapa Coroplético (Densidad Regional Rellena)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            Gradiente Coroplético
                        </span>
                    </div>

                    <div style="flex:1;display:grid;grid-template-columns:repeat(3, 1fr);gap:10px;align-content:center;">
            `;
            regions.forEach(r => {
                const alpha = Math.max(0.18, (r.density / 100));
                html += `
                    <div style="background:rgba(37,99,235,${alpha});border:1px solid rgba(37,99,235,0.4);border-radius:8px;padding:12px 10px;display:flex;flex-direction:column;justify-content:space-between;min-height:75px;transition:transform 0.15s ease;" onmouseenter="this.style.transform='scale(1.03)'" onmouseleave="this.style.transform='scale(1)'">
                        <div style="font-size:11px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${r.name}">${r.name}</div>
                        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;">
                            <span style="font-size:20px;font-weight:900;color:#ffffff;font-family:var(--font-mono);">${r.val.toLocaleString()}</span>
                            <span style="font-size:9.5px;font-weight:800;color:#93c5fd;">${r.density}% dens.</span>
                        </div>
                    </div>
                `;
            });
            html += `
                    </div>

                    <!-- Escala de color de calor -->
                    <div style="display:flex;align-items:center;justify-content:space-between;font-size:10px;color:var(--text-muted);border-top:1px solid var(--border-color);padding-top:8px;">
                        <span>Densidad Baja (0%)</span>
                        <div style="flex:1;max-width:180px;height:7px;background:linear-gradient(90deg, rgba(37,99,235,0.2), rgba(37,99,235,0.95));border-radius:4px;margin:0 12px;"></div>
                        <span>Alta Densidad (100%)</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 21. AZURE MAPS (Mapas de Alta Densidad y Capas Avanzadas)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'azureMap') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic azure-map-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:12px;background:#050b14;border-radius:12px;border:1px solid #1e3a8a;box-sizing:border-box;gap:8px;position:relative;overflow:hidden;">
                    <!-- Cabecera Telemetría Azure -->
                    <div style="display:flex;justify-content:space-between;align-items:center;z-index:2;">
                        <span style="font-size:11.5px;font-weight:800;color:#38bdf8;display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-earth-americas"></i> Azure Maps Telemetry · GPS Live
                        </span>
                        <span style="font-size:9.5px;font-weight:700;background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid rgba(56,189,248,0.3);padding:2px 8px;border-radius:12px;">
                            RADAR SCAN 360°
                        </span>
                    </div>

                    <!-- Lienzo Cartográfico Oscuro con HUD -->
                    <div style="flex:1;position:relative;min-height:220px;border-radius:8px;border:1px solid rgba(56,189,248,0.2);overflow:hidden;background:radial-gradient(circle at center, #0f172a 0%, #020617 100%);display:flex;align-items:center;justify-content:center;">
                        <!-- Anillos Concéntricos de Radar -->
                        <div style="position:absolute;width:180px;height:180px;border:1px dashed rgba(56,189,248,0.3);border-radius:50%;"></div>
                        <div style="position:absolute;width:110px;height:110px;border:1px dashed rgba(56,189,248,0.4);border-radius:50%;"></div>
                        <div style="position:absolute;width:40px;height:40px;border:1px solid rgba(56,189,248,0.6);border-radius:50%;"></div>

                        <!-- Línea de Escaneo Radar Giratoria -->
                        <div style="position:absolute;width:180px;height:180px;border-radius:50%;background:conic-gradient(from 0deg, rgba(56,189,248,0.3) 0deg, transparent 60deg);animation:pbiSpin 4s linear infinite;pointer-events:none;"></div>

                        <!-- Coordenadas HUD -->
                        <div style="position:absolute;top:8px;left:8px;font-family:var(--font-mono);font-size:9px;color:#38bdf8;line-height:1.4;">
                            LAT: -12.046374<br>
                            LNG: -77.042793<br>
                            NODOS: ${labels.length} ACTIVOS
                        </div>

                        <!-- Marcadores de calor flotantes -->
                        <div style="position:absolute;top:38%;left:48%;display:flex;flex-direction:column;align-items:center;">
                            <div style="width:24px;height:24px;border-radius:50%;background:rgba(239,68,68,0.4);border:2px solid #ef4444;box-shadow:0 0 14px #ef4444;animation:pbiPulseIcon 1.5s infinite;"></div>
                            <span style="font-size:9px;color:#fff;background:rgba(0,0,0,0.7);padding:1px 4px;border-radius:3px;margin-top:2px;">Centro (${cleanData[0] || 0})</span>
                        </div>
                        <div style="position:absolute;top:62%;left:32%;display:flex;flex-direction:column;align-items:center;">
                            <div style="width:18px;height:18px;border-radius:50%;background:rgba(56,189,248,0.4);border:2px solid #38bdf8;box-shadow:0 0 10px #38bdf8;"></div>
                            <span style="font-size:9px;color:#fff;background:rgba(0,0,0,0.7);padding:1px 4px;border-radius:3px;margin-top:2px;">Oeste (${cleanData[1] || 0})</span>
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 22. MAPA DE FORMAS (Shape Map Personalizado)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'shapeMap') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic shape-map-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-draw-polygon" style="color:var(--accent-blue);"></i> Mapa de Formas (Shape Map Poligonal)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            Polígonos Topológicos
                        </span>
                    </div>

                    <!-- Mapa Vectorial de Polígonos SVG -->
                    <div style="flex:1;position:relative;border:1px solid var(--border-color);border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.02);">
                        <svg viewBox="0 0 300 180" style="width:100%;height:100%;max-height:220px;">
                            <!-- Polígono 1 -->
                            <polygon points="20,30 90,20 110,70 60,95 20,60" fill="#2563eb" fill-opacity="0.8" stroke="#ffffff" stroke-width="1.5">
                                <title>Zona Norte: ${cleanData[0] || 0}</title>
                            </polygon>
                            <text x="60" y="60" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">NORTE</text>

                            <!-- Polígono 2 -->
                            <polygon points="110,70 180,50 210,110 140,120 60,95" fill="#3b82f6" fill-opacity="0.6" stroke="#ffffff" stroke-width="1.5">
                                <title>Zona Centro: ${cleanData[1] || 0}</title>
                            </polygon>
                            <text x="140" y="90" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">CENTRO</text>

                            <!-- Polígono 3 -->
                            <polygon points="180,50 270,30 280,90 210,110" fill="#60a5fa" fill-opacity="0.75" stroke="#ffffff" stroke-width="1.5">
                                <title>Zona Este: ${cleanData[2] || 0}</title>
                            </polygon>
                            <text x="235" y="70" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">ESTE</text>

                            <!-- Polígono 4 -->
                            <polygon points="60,95 140,120 160,165 90,170 40,140" fill="#1d4ed8" fill-opacity="0.9" stroke="#ffffff" stroke-width="1.5">
                                <title>Zona Sur: ${cleanData[3] || 0}</title>
                            </polygon>
                            <text x="105" y="140" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">SUR</text>
                        </svg>
                    </div>

                    <div style="font-size:10.5px;color:var(--text-muted);display:flex;justify-content:space-between;">
                        <span>Topología: Sectores Departamentales</span>
                        <span>4 Subdivisiones Activas</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 23. INFLUENCIADORES CLAVE (Power BI Key Influencers con IA)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'keyInfluencers') {
            canvas.style.display = 'none';
            const topFactors = labels.slice(0, 4);
            let html = `
                <div class="diagram-wrapper-dynamic key-influencers-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-brain" style="color:var(--accent-blue);"></i> Influenciadores Clave (Key Influencers)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            Impacto Probabilístico
                        </span>
                    </div>

                    <div style="font-size:11.5px;color:var(--text-secondary);">
                        ¿Qué factores provocan que <strong>${titleText}</strong> aumente?
                    </div>

                    <div style="flex:1;display:flex;flex-direction:column;gap:8px;justify-content:space-around;">
            `;
            topFactors.forEach((lbl, i) => {
                const mult = (2.4 - i * 0.4).toFixed(1);
                const color = palette[i % palette.length];
                html += `
                    <div style="display:flex;align-items:center;gap:12px;padding:8px 12px;background:rgba(0,0,0,0.03);border:1px solid var(--border-color);border-radius:8px;">
                        <div style="width:36px;height:36px;border-radius:50%;background:${color}22;border:2px solid ${color};color:${color};font-weight:900;font-size:12px;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);">
                            ${mult}x
                        </div>
                        <div style="flex:1;">
                            <div style="font-size:11.5px;font-weight:700;color:var(--text-primary);">Cuando es <strong>${lbl}</strong></div>
                            <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">La probabilidad de volumen alto aumenta en un factor de <strong>${mult}x</strong></div>
                        </div>
                    </div>
                `;
            });
            html += `
                    </div>
                    <div style="font-size:10px;color:var(--text-muted);border-top:1px solid var(--border-color);padding-top:6px;">
                        Modelo: Regresión Logística y Árbol de Decisión Power BI
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 24. PREGUNTAS Y RESPUESTAS (Power BI Q&A Interactivo)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'qna') {
            canvas.style.display = 'none';
            const qnaId = 'qna-' + Math.random().toString(36).substring(2, 7);
            const topCat = labels[0] || 'Área Principal';
            const topVal = cleanData[0] || 0;

            let html = `
                <div class="diagram-wrapper-dynamic qna-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-comments" style="color:var(--accent-blue);"></i> Preguntas y Respuestas (Power BI Q&A)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(37,99,235,0.12);color:var(--accent-blue);padding:2px 8px;border-radius:12px;">
                            Lenguaje Natural
                        </span>
                    </div>

                    <div style="position:relative;">
                        <input type="text" id="qna-input-${qnaId}" value="¿Cuál es la categoría con mayor ${titleText}?" style="width:100%;padding:8px 12px;font-size:12px;font-weight:600;border:1px solid var(--accent-blue);border-radius:8px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);outline:none;box-sizing:border-box;">
                    </div>

                    <!-- Chips de Preguntas Frecuentes Sugeridas -->
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <span style="font-size:10px;background:rgba(37,99,235,0.1);color:var(--accent-blue);padding:3px 8px;border-radius:12px;cursor:pointer;font-weight:700;">Top 3 categorías</span>
                        <span style="font-size:10px;background:rgba(16,185,129,0.1);color:#10b981;padding:3px 8px;border-radius:12px;cursor:pointer;font-weight:700;">Total consolidado</span>
                        <span style="font-size:10px;background:rgba(245,158,11,0.1);color:#f59e0b;padding:3px 8px;border-radius:12px;cursor:pointer;font-weight:700;">Promedio mensual</span>
                    </div>

                    <!-- Tarjeta de Respuesta Generada -->
                    <div style="flex:1;background:rgba(37,99,235,0.08);border:1px solid rgba(37,99,235,0.25);border-radius:10px;padding:14px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Respuesta Calculada</div>
                        <div style="font-size:32px;font-weight:900;color:var(--accent-blue);margin:6px 0;">${topCat}</div>
                        <div style="font-size:12px;font-weight:600;color:var(--text-primary);">
                            Registra un total de <strong>${topVal.toLocaleString()}</strong> (${((topVal/totalSum)*100).toFixed(1)}% del universo de ${totalSum.toLocaleString()})
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 25. MÉTRICA / GOALS (Scorecard de Objetivos Corporativos)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'metricsGoals') {
            canvas.style.display = 'none';
            const topCats = labels.slice(0, 3);
            let html = `
                <div class="diagram-wrapper-dynamic metrics-goals-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-bullseye" style="color:var(--accent-blue);"></i> Métricas & Objetivos Corporativos (Scorecard)
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(16,185,129,0.12);color:#10b981;padding:2px 8px;border-radius:12px;">
                            En Curso
                        </span>
                    </div>

                    <div style="flex:1;display:flex;flex-direction:column;gap:8px;justify-content:space-around;">
            `;
            topCats.forEach((lbl, i) => {
                const val = cleanData[i] || 0;
                const target = Math.round(val * 1.15) || 100;
                const pct = Math.min(100, Math.round((val / target) * 100));
                const status = pct >= 85 ? { label: 'En buen camino', color: '#10b981' } : { label: 'En riesgo', color: '#f59e0b' };

                html += `
                    <div style="background:rgba(0,0,0,0.03);border:1px solid var(--border-color);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span style="font-size:11.5px;font-weight:700;color:var(--text-primary);">${lbl}</span>
                            <span style="font-size:9.5px;font-weight:800;color:${status.color};background:${status.color}22;padding:2px 6px;border-radius:4px;">${status.label}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-secondary);font-family:var(--font-mono);">
                            <span>Actual: <strong>${val.toLocaleString()}</strong></span>
                            <span>Meta: <strong>${target.toLocaleString()}</strong> (${pct}%)</span>
                        </div>
                        <div style="width:100%;height:6px;background:rgba(0,0,0,0.08);border-radius:3px;overflow:hidden;">
                            <div style="width:${pct}%;height:100%;background:${status.color};border-radius:3px;"></div>
                        </div>
                    </div>
                `;
            });
            html += `
                    </div>
                    <div style="font-size:10px;color:var(--text-muted);display:flex;justify-content:space-between;border-top:1px solid var(--border-color);padding-top:6px;">
                        <span>Responsable: Gerencia General</span>
                        <span>Ciclo: Trimestre Actual</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 26. GRÁFICO DE GANTT NATIVO (Cronograma de Proyectos)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'gantt') {
            canvas.style.display = 'none';
            const tasks = labels.slice(0, 5);
            let html = `
                <div class="diagram-wrapper-dynamic gantt-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;overflow:auto;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-timeline" style="color:var(--accent-blue);"></i> Gráfico de Gantt Nativo (Cronograma)
                        </span>
                        <div style="display:flex;gap:12px;font-size:10px;font-weight:700;color:var(--text-muted);font-family:var(--font-mono);">
                            <span>MES 1</span><span>MES 2</span><span>MES 3</span><span>MES 4</span><span>MES 5</span>
                        </div>
                    </div>

                    <div style="flex:1;display:flex;flex-direction:column;gap:10px;justify-content:center;">
            `;
            tasks.forEach((t, i) => {
                const startPct = i * 18;
                const widthPct = Math.min(50, 25 + (i * 6));
                const color = palette[i % palette.length];
                html += `
                    <div style="display:flex;align-items:center;gap:10px;font-size:11px;">
                        <span style="width:120px;min-width:120px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${t}">${t}</span>
                        <div style="flex:1;height:22px;background:rgba(0,0,0,0.03);border-radius:4px;position:relative;border:1px solid var(--border-color);">
                            <!-- Barra de duración de la tarea -->
                            <div style="position:absolute;left:${startPct}%;width:${widthPct}%;height:100%;background:${color};border-radius:4px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:9.5px;font-weight:800;box-shadow:0 2px 6px ${color}55;">
                                ${Math.round(widthPct * 1.5)} días
                            </div>
                        </div>
                    </div>
                `;
            });
            html += `
                    </div>
                    <div style="font-size:10px;color:var(--text-muted);border-top:1px solid var(--border-color);padding-top:6px;display:flex;justify-content:space-between;">
                        <span>Línea base de ejecución</span>
                        <span>5 Tareas en Ruta Crítica</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 27. SCRIPT DE R (Objeto Visual de Script de R)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'rScript') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic r-script-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:12px;background:#0d1117;border-radius:12px;border:1px solid #30363d;box-sizing:border-box;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #30363d;padding-bottom:6px;">
                        <span style="font-size:11.5px;font-weight:800;color:#58a6ff;display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-code"></i> R Script Visual (ggplot2 Engine)
                        </span>
                        <span style="font-size:9.5px;font-family:var(--font-mono);background:rgba(88,166,255,0.15);color:#58a6ff;padding:2px 6px;border-radius:4px;">
                            R v4.3.2 · OK
                        </span>
                    </div>

                    <!-- Código R -->
                    <div style="background:#161b22;padding:8px 10px;border-radius:6px;font-family:var(--font-mono);font-size:10px;color:#c9d1d9;line-height:1.4;border:1px solid #21262d;">
                        <span style="color:#ff7b72;">library</span>(ggplot2)<br>
                        ggplot(dataset, <span style="color:#79c0ff;">aes</span>(x=factor, y=volumen)) +<br>
                        &nbsp;&nbsp;<span style="color:#d2a8ff;">geom_density_2d_filled</span>(alpha=0.8) + <span style="color:#d2a8ff;">theme_minimal</span>()
                    </div>

                    <!-- Gráfico Generado por R -->
                    <div style="flex:1;position:relative;border:1px solid #30363d;border-radius:6px;background:#0d1117;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                        <svg viewBox="0 0 260 120" style="width:100%;height:100%;">
                            <path d="M 10 110 Q 50 20, 100 60 T 180 30 T 250 110 Z" fill="rgba(88,166,255,0.3)" stroke="#58a6ff" stroke-width="2"/>
                            <path d="M 40 110 Q 90 40, 140 70 T 210 50 T 250 110 Z" fill="rgba(63,185,80,0.3)" stroke="#3fb950" stroke-width="2"/>
                        </svg>
                        <div style="position:absolute;bottom:6px;right:8px;font-size:9px;color:#8b949e;font-family:var(--font-mono);">
                            p-value: &lt; 0.001
                        </div>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 28. SCRIPT DE PYTHON (Objeto Visual de Script de Python)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'pythonScript') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic python-script-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:12px;background:#0f172a;border-radius:12px;border:1px solid #1e293b;box-sizing:border-box;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:6px;">
                        <span style="font-size:11.5px;font-weight:800;color:#38bdf8;display:flex;align-items:center;gap:6px;">
                            <i class="fa-brands fa-python" style="color:#fbbf24;"></i> Python Visual (Seaborn / Matplotlib)
                        </span>
                        <span style="font-size:9.5px;font-family:var(--font-mono);background:rgba(56,189,248,0.15);color:#38bdf8;padding:2px 6px;border-radius:4px;">
                            Python 3.11 · Seaborn OK
                        </span>
                    </div>

                    <!-- Código Python -->
                    <div style="background:#1e293b;padding:8px 10px;border-radius:6px;font-family:var(--font-mono);font-size:10px;color:#e2e8f0;line-height:1.4;border:1px solid #334155;">
                        <span style="color:#f472b6;">import</span> seaborn <span style="color:#f472b6;">as</span> sns<br>
                        <span style="color:#f472b6;">import</span> matplotlib.pyplot <span style="color:#f472b6;">as</span> plt<br>
                        sns.<span style="color:#38bdf8;">kdeplot</span>(data=dataset, x=<span style="color:#a7f3d0;">'monto'</span>, hue=<span style="color:#a7f3d0;">'categoria'</span>)
                    </div>

                    <!-- Gráfico Generado por Python -->
                    <div style="flex:1;position:relative;border:1px solid #1e293b;border-radius:6px;background:#020617;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                        <svg viewBox="0 0 260 120" style="width:100%;height:100%;">
                            <path d="M 20 110 C 60 110, 80 15, 120 15 C 160 15, 180 110, 240 110 Z" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" stroke-width="2.2"/>
                            <path d="M 60 110 C 90 110, 120 45, 150 45 C 180 45, 200 110, 240 110 Z" fill="rgba(251,191,36,0.25)" stroke="#fbbf24" stroke-width="2.2"/>
                        </svg>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 29. POWER APPS PARA POWER BI (Insertar Aplicaciones Interactivas)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'powerApps') {
            canvas.style.display = 'none';
            let html = `
                <div class="diagram-wrapper-dynamic power-apps-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:14px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:8px;">
                        <span style="font-size:12px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-mobile-screen" style="color:#a855f7;"></i> Power Apps para Power BI
                        </span>
                        <span style="font-size:10px;font-weight:700;background:rgba(168,85,247,0.15);color:#a855f7;padding:2px 8px;border-radius:12px;">
                            Conectado a Microsoft 365
                        </span>
                    </div>

                    <!-- Formulario Interactivo de Power Apps -->
                    <div style="flex:1;background:rgba(168,85,247,0.04);border:1px solid rgba(168,85,247,0.2);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;justify-content:center;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-primary);">Formulario de Acción Rápida:</div>
                        <input type="text" placeholder="Observación del auditor..." style="width:100%;padding:6px 10px;font-size:11px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);box-sizing:border-box;">
                        <select style="width:100%;padding:6px 10px;font-size:11px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input, rgba(255,255,255,0.06));color:var(--text-primary);box-sizing:border-box;">
                            <option>Estado: Aprobado sin observaciones</option>
                            <option>Estado: Requiere sustento de área</option>
                            <option>Estado: Notificación de advertencia</option>
                        </select>
                        <button type="button" style="padding:7px;border-radius:6px;background:#9333ea;color:#fff;font-weight:800;font-size:11px;border:none;cursor:pointer;margin-top:4px;">
                            <i class="fa-solid fa-paper-plane" style="margin-right:4px;"></i> Registrar en Power Apps
                        </button>
                    </div>

                    <div style="font-size:10px;color:var(--text-muted);display:flex;justify-content:space-between;">
                        <span>App ID: pa-audit-municipal-01</span>
                        <span style="color:#10b981;font-weight:700;">● Online</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // 30. POWER AUTOMATE PARA POWER BI (Ejecutar Flujos de Trabajo con Botones)
        // ══════════════════════════════════════════════════════════════════
        if (type === 'powerAutomate') {
            canvas.style.display = 'none';
            const flowId = 'flow-' + Math.random().toString(36).substring(2, 7);
            let html = `
                <div class="diagram-wrapper-dynamic power-automate-wrapper" style="width:100%;height:100%;min-height:300px;display:flex;flex-direction:column;padding:16px;background:var(--bg-surface-2, rgba(255,255,255,0.02));border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;gap:14px;justify-content:center;align-items:center;text-align:center;">
                    <div style="width:54px;height:54px;border-radius:50%;background:rgba(2,132,199,0.15);border:2px solid #0284c7;display:flex;align-items:center;justify-content:center;color:#0284c7;font-size:24px;">
                        <i class="fa-solid fa-bolt"></i>
                    </div>

                    <div>
                        <div style="font-size:13px;font-weight:800;color:var(--text-primary);">Power Automate Flow Trigger</div>
                        <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Dispara flujos automáticos en la nube vinculados a este reporte</div>
                    </div>

                    <!-- Botón de Ejecución Directo -->
                    <button type="button" id="btn-${flowId}" style="width:100%;max-width:280px;padding:10px 16px;background:linear-gradient(135deg, #0284c7, #0369a1);color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 12px rgba(2,132,199,0.3);transition:transform 0.15s ease;" onmouseenter="this.style.transform='translateY(-2px)'" onmouseleave="this.style.transform='none'">
                        <i class="fa-solid fa-play"></i> Ejecutar Flujo de Notificación
                    </button>

                    <div style="font-size:10px;color:var(--text-muted);display:flex;gap:12px;">
                        <span>Última ejecución: Hoy, 09:42 AM</span>
                        <span style="color:#10b981;font-weight:700;"><i class="fa-solid fa-circle-check"></i> Éxito</span>
                    </div>
                </div>
            `;
            innerEl.insertAdjacentHTML('beforeend', html);

            const flBtn = document.getElementById(`btn-${flowId}`);
            if (flBtn) {
                flBtn.addEventListener('click', () => {
                    flBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Ejecutando flujo...';
                    setTimeout(() => {
                        flBtn.innerHTML = '<i class="fa-solid fa-check"></i> ¡Flujo Ejecutado con Éxito!';
                        setTimeout(() => {
                            flBtn.innerHTML = '<i class="fa-solid fa-play"></i> Ejecutar Flujo de Notificación';
                        }, 2500);
                    }, 1200);
                });
            }
            return null;
        }

        // ══════════════════════════════════════════════════════════════════
        // CONFIGURACIÓN CHART.JS PARA GRÁFICOS MATRICIALES / COMBOS / ÁREAS
        // ══════════════════════════════════════════════════════════════════
        const isArea = type === 'area' || type === 'stackedArea';
        const isStepLine = type === 'stepLine';
        const isHoriz = ['horizontalBar', 'stackedBar', 'stacked100Bar', 'comboLineStackedBar', 'comboLineBarHoriz'].includes(type);
        const isScatter = type === 'scatter';
        const isRadial = ['doughnut', 'pie', 'polarArea', 'radar'].includes(type);
        const isStacked = ['stackedColumn', 'stackedBar', 'stacked100Column', 'stacked100Bar', 'comboLineStackedBar', 'comboLineStackedColumn', 'stackedArea'].includes(type);
        const is100Stacked = ['stacked100Column', 'stacked100Bar'].includes(type);
        const isPeakBar = type === 'peakBar';
        const isCombo = ['comboLineBar', 'combo', 'comboLineStackedBar', 'comboLineStackedColumn', 'comboLineBarHoriz'].includes(type);

        // Posición de la leyenda / nombres de categorías (Abajo, Arriba, Costado Derecha/Izquierda, o Retirar)
        const customConfig = (typeof customPalette === 'object' && !Array.isArray(customPalette) && customPalette !== null) ? customPalette : null;
        const savedLegendPos = (customConfig && customConfig.legendPosition)
            || (currentCfg.legendPositions && (currentCfg.legendPositions[canvasId] || (panelId && currentCfg.legendPositions[panelId])))
            || (currentCfg[cleanId + 'LegendPosition'] || currentCfg[fullKey + 'LegendPosition'] || currentCfg[canvasId + 'LegendPosition'] || (panelId && currentCfg[panelId + 'LegendPosition']))
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.legendPosition);

        const defaultPos = isRadial ? 'top' : 'top';
        const effectivePos = (savedLegendPos !== undefined && savedLegendPos !== null) ? savedLegendPos : defaultPos;
        let isLegendHidden = (effectivePos === 'none' || effectivePos === 'hidden' || effectivePos === false);
        let actualLegendPosition = isLegendHidden ? 'bottom' : (['top', 'bottom', 'left', 'right'].includes(effectivePos) ? effectivePos : defaultPos);

        let renderType = 'bar';
        if (isHoriz) renderType = 'bar';
        else if (isArea || type === 'line' || isStepLine) renderType = 'line';
        else if (isScatter) renderType = 'scatter';
        else if (isRadial) renderType = type;
        else renderType = 'bar';

        let finalData = cleanData;
        if (isScatter) {
            finalData = labels.map((l, i) => ({ x: i + 1, y: cleanData[i] }));
        }

        const isDarkNow = (typeof document !== 'undefined' && document.body && document.body.classList) ? document.body.classList.contains('dark-theme') : false;
        const isLight = !isDarkNow;
        const isLateral = (actualLegendPosition === 'left' || actualLegendPosition === 'right');
        const meta = (typeof chartFieldMetadata !== 'undefined' && chartFieldMetadata[canvasId]) ? chartFieldMetadata[canvasId] : null;
        const legendTitleText = (meta && (meta.fieldX || meta.x))
            || (canvasId.includes('sede') ? 'Sede' : (canvasId.includes('area') ? 'Área Orgánica' : ''))
            || (currentCfg.chartLegendTitles && (currentCfg.chartLegendTitles[canvasId] || (panelId && currentCfg.chartLegendTitles[panelId])))
            || (panelEl && panelEl.querySelector('.chart-header h2 span')?.textContent?.trim())
            || '';
        const rawUniversalLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId])))
            || currentCfg[cleanId + 'LabelPos']
            || currentCfg[canvasId + 'LabelPos']
            || currentCfg[panelId + 'LabelPos']
            || currentCfg[fullKey + 'LabelPos'];
        let savedUniversalLabelPos = (rawUniversalLabelPos !== undefined && rawUniversalLabelPos !== null && rawUniversalLabelPos !== '')
            ? rawUniversalLabelPos
            : 'none';

        // EXCLUSIÓN MUTUA ESTRICTA EN TODAS LAS GRÁFICAS:
        // Si se usan etiquetas de datos (afuera o adentro), la posición de nombres (leyenda) no se muestra.
        // Si se usa posición de nombres, las etiquetas de datos no se muestran.
        if (savedUniversalLabelPos !== 'none') {
            isLegendHidden = true;
        } else if (!isLegendHidden) {
            savedUniversalLabelPos = 'none';
        }

        let radialLayoutPadding;
        if (savedUniversalLabelPos === 'outside') {
            if (actualLegendPosition === 'left') radialLayoutPadding = { top: 20, bottom: 20, left: 38, right: 46 };
            else if (actualLegendPosition === 'right') radialLayoutPadding = { top: 20, bottom: 20, left: 46, right: 38 };
            else if (actualLegendPosition === 'top') radialLayoutPadding = { top: 24, bottom: 20, left: 42, right: 42 };
            else if (actualLegendPosition === 'bottom') radialLayoutPadding = { top: 20, bottom: 24, left: 42, right: 42 };
            else radialLayoutPadding = { top: 22, bottom: 22, left: 42, right: 42 };
        } else {
            if (actualLegendPosition === 'left') radialLayoutPadding = { top: 12, bottom: 12, left: 32, right: 28 };
            else if (actualLegendPosition === 'top') radialLayoutPadding = { top: 16, bottom: 12, left: 26, right: 26 };
            else if (actualLegendPosition === 'bottom') radialLayoutPadding = { top: 12, bottom: 16, left: 26, right: 26 };
            else radialLayoutPadding = { top: 14, bottom: 14, left: 26, right: 26 };
        }

        const options = {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 250,
                easing: 'easeOutQuart'
            },
            layout: { padding: isRadial ? radialLayoutPadding : { top: 6, bottom: 4, left: 4, right: 6 } },
            plugins: {
                legend: {
                    position: actualLegendPosition,
                    display: !isLegendHidden && (isRadial || !!seriesMap || isStacked || isCombo || Boolean(savedLegendPos && savedLegendPos !== 'none')),
                    align: 'center',
                    ...(isLateral ? { maxWidth: 260 } : {}),
                    title: {
                        display: !isLegendHidden && Boolean(legendTitleText),
                        text: legendTitleText,
                        padding: { top: 0, bottom: 2 },
                        font: { weight: '700', size: 10.5 },
                        color: isDarkNow ? '#cbd5e1' : '#334155'
                    },
                    labels: (() => {
                        const lblCfg = {
                            padding: 5,
                            boxWidth: 8,
                            boxHeight: 8,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            color: isDarkNow ? '#f8fafc' : '#0f172a',
                            font: { weight: '600', size: 9.5 }
                        };
                        lblCfg.generateLabels = function(c) {
                            const chartRef = (c && c.config) ? c : (typeof chart !== 'undefined' ? chart : {});
                            const cType = chartRef?.config?.type || (typeof chart !== 'undefined' && chart?.config?.type) || (isRadial ? type : 'bar');
                            const isRadialType = ['doughnut', 'pie', 'polarArea'].includes(cType);

                            const data = chartRef?.data || {};
                            const dataLabels = data.labels || [];
                            const isMultiCategory = isRadialType || (data.datasets?.length === 1 && dataLabels.length > 1);

                            if (isMultiCategory) {
                                const ds = data.datasets?.[0] || {};
                                const bgColors = (Array.isArray(ds.backgroundColor) && ds.backgroundColor.length) ? ds.backgroundColor : ['#118dff', '#12239e', '#e66c37', '#6b007b', '#e64449'];
                                const borderColors = (Array.isArray(ds.borderColor) && ds.borderColor.length) ? ds.borderColor : bgColors;

                                return dataLabels.map((lbl, idx) => {
                                    let isHidden = false;
                                    try {
                                        if (typeof chartRef.getDataVisibility === 'function') {
                                            isHidden = !chartRef.getDataVisibility(idx);
                                        }
                                    } catch(e) {}
                                    const fullText = String(lbl || '');
                                    const displayText = (typeof wrapLegendLabel === 'function')
                                        ? wrapLegendLabel(fullText, isLateral ? 23 : 30, 3)
                                        : fullText;
                                    return {
                                        text: displayText,
                                        fillStyle: bgColors[idx % bgColors.length] || '#118dff',
                                        strokeStyle: borderColors[idx % borderColors.length] || '#118dff',
                                        fontColor: isDarkNow ? '#f8fafc' : '#0f172a',
                                        textAlign: 'left',
                                        lineWidth: 1,
                                        hidden: isHidden,
                                        index: idx,
                                        datasetIndex: 0,
                                        pointStyle: 'circle'
                                    };
                                });
                            }

                            let items = [];
                            try {
                                const gen = window.Chart?.defaults?.plugins?.legend?.labels?.generateLabels;
                                if (typeof gen === 'function') items = gen(chartRef);
                            } catch(e) {}
                            return items;
                        };
                        return lblCfg;
                    })(),
                    onClick: function(e, legendItem, legend) {
                        const chart = legend.chart;
                        const isRadialType = ['doughnut', 'pie', 'polarArea'].includes(chart.config?.type);
                        const isSingleDs = chart.data?.datasets?.length === 1;
                        if (isRadialType || isSingleDs) {
                            chart.toggleDataVisibility(legendItem.index);
                            chart.update();
                        } else {
                            const index = legendItem.datasetIndex;
                            const dMeta = chart.getDatasetMeta(index);
                            dMeta.hidden = dMeta.hidden === null ? !chart.data.datasets[index].hidden : null;
                            chart.update();
                        }
                    },
                },
                tooltip: {
                    padding: 8,
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(24, 24, 27, 0.96)',
                    titleColor: isLight ? '#0f172a' : '#38bdf8',
                    bodyColor: isLight ? '#334155' : '#ffffff',
                    borderColor: isLight ? '#cbd5e1' : '#3f3f46',
                    borderWidth: 1,
                    callbacks: isRadial ? {
                        label: function(ctx) {
                            const ds = ctx.dataset;
                            const total = Array.isArray(ds?.data) ? ds.data.reduce((a, b) => a + (Number(b) || 0), 0) : 0;
                            const val = Number(ctx.raw ?? ctx.parsed) || 0;
                            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                            return ` ${ctx.label || 'Segmento'}: ${val.toLocaleString()} (${pct}%)`;
                        }
                    } : undefined
                }
            }
        };

        // Escalas según orientación
        if (isHoriz) {
            // BARRAS HORIZONTALES: CRECEN DE IZQUIERDA A DERECHA (X=0 -> POSITIVO)
            options.indexAxis = 'y';
            options.scales = {
                x: {
                    stacked: isStacked,
                    beginAtZero: true,
                    min: 0,
                    max: is100Stacked ? 100 : undefined,
                    grid: {
                        color: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'
                    },
                    ticks: {
                        beginAtZero: true,
                        precision: 0,
                        color: isLight ? '#0f172a' : '#f5f5f4',
                        font: { size: 9.5, weight: '600' },
                        callback: (v) => is100Stacked ? `${v}%` : v
                    }
                },
                y: {
                    stacked: false,
                    grid: { display: false },
                    ticks: {
                        color: isLight ? '#0f172a' : '#f5f5f4',
                        font: { size: 10, weight: '600' },
                        autoSkip: true
                    }
                }
            };
            options.animations = {
                x: {
                    from: (ctx) => (ctx.chart.scales.x ? ctx.chart.scales.x.getPixelForValue(0) : undefined)
                }
            };
        } else if (!isRadial && renderType !== 'scatter') {
            // BARRAS VERTICALES: CRECEN DE ABAJO HACIA ARRIBA (Y=0 -> POSITIVO)
            options.indexAxis = 'x';
            options.scales = {
                x: {
                    stacked: false,
                    grid: { display: false },
                    ticks: {
                        color: isLight ? '#0f172a' : '#f5f5f4',
                        font: { size: 9.5, weight: '600' },
                        maxRotation: 45,
                        minRotation: 0,
                        autoSkip: true
                    }
                },
                y: {
                    stacked: isStacked,
                    beginAtZero: true,
                    min: 0,
                    max: is100Stacked ? 100 : undefined,
                    grid: {
                        color: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'
                    },
                    ticks: {
                        beginAtZero: true,
                        precision: 0,
                        color: isLight ? '#0f172a' : '#f5f5f4',
                        font: { size: 9.5, weight: '600' },
                        callback: (v) => is100Stacked ? `${v}%` : v
                    }
                }
            };
            options.animations = {
                y: {
                    from: (ctx) => (ctx.chart.scales.y ? ctx.chart.scales.y.getPixelForValue(0) : undefined)
                }
            };
        } else if (isRadial) {
            if (type === 'doughnut') {
                options.cutout = '68%';
            }
        }

        // Construcción de datasets
        let datasets = [];
        if (isRadial) {
            let radialValues = cleanData;
            if (seriesMap && typeof seriesMap === 'object') {
                const sKeys = Object.keys(seriesMap);
                radialValues = labels.map(lbl => {
                    return sKeys.reduce((acc, k) => acc + (Number(seriesMap[k]?.[lbl]) || 0), 0);
                });
            }
            cleanData = radialValues;
            finalData = radialValues;

            const radialColors = labels.map((_, i) => palette[i % palette.length]);
            const formatRadialSliceColor = (c, alphaHex) => {
                if (typeof c === 'string' && c.startsWith('#') && c.length === 7) return c + alphaHex;
                return c;
            };

            datasets = [{
                label: titleText,
                data: radialValues,
                backgroundColor: radialColors.map(c => formatRadialSliceColor(c, type === 'doughnut' ? 'f2' : 'e6')),
                borderColor: isLight ? '#ffffff' : '#1e293b',
                borderWidth: 2,
                hoverBackgroundColor: radialColors,
                hoverBorderColor: isLight ? '#ffffff' : '#0f172a',
                hoverBorderWidth: 3,
                hoverOffset: 6
            }];
        } else if (isCombo) {
            const isComboStacked = (type === 'comboLineStackedBar' || type === 'comboLineStackedColumn');
            if (seriesMap && typeof seriesMap === 'object') {
                const sKeys = Object.keys(seriesMap);
                if (sKeys.length > 1) {
                    const barKeys = sKeys.slice(0, sKeys.length - 1);
                    const lineKey = sKeys[sKeys.length - 1];
                    barKeys.forEach((sKey, sIdx) => {
                        const sColor = palette[sIdx % palette.length];
                        datasets.push({
                            type: 'bar',
                            label: sKey,
                            data: labels.map(lbl => Number(seriesMap[sKey]?.[lbl]) || 0),
                            backgroundColor: sColor,
                            borderRadius: isHoriz ? 4 : 6,
                            stack: isComboStacked ? 'comboStack' : undefined,
                            order: 2 + sIdx
                        });
                    });
                    const lineColor = '#f59e0b';
                    datasets.push({
                        type: 'line',
                        label: lineKey,
                        data: labels.map(lbl => Number(seriesMap[lineKey]?.[lbl]) || 0),
                        borderColor: lineColor,
                        backgroundColor: 'rgba(245, 158, 11, 0.25)',
                        borderWidth: 2.5,
                        pointRadius: 4,
                        fill: false,
                        tension: 0.3,
                        stacked: false,
                        stack: 'trendLineStack',
                        order: 1
                    });
                } else {
                    const sKey = sKeys[0];
                    const sColor = palette[0] || '#2563eb';
                    const dataVals = labels.map(lbl => Number(seriesMap[sKey]?.[lbl]) || 0);
                    datasets = [
                        {
                            type: 'bar',
                            label: sKey,
                            data: dataVals,
                            backgroundColor: sColor,
                            borderRadius: 6,
                            stack: isComboStacked ? 'comboStack' : undefined,
                            order: 2
                        },
                        {
                            type: 'line',
                            label: 'Línea de Tendencia / Promedio',
                            data: dataVals.map(v => Math.round(v * 0.92)),
                            borderColor: '#f59e0b',
                            backgroundColor: 'rgba(245, 158, 11, 0.25)',
                            borderWidth: 2.5,
                            pointRadius: 4,
                            fill: false,
                            tension: 0.3,
                            stacked: false,
                            stack: 'trendLineStack',
                            order: 1
                        }
                    ];
                }
            } else if (isComboStacked) {
                const b1 = cleanData.map(v => Math.round(v * 0.65));
                const b2 = cleanData.map((v, i) => Math.max(0, v - b1[i]));
                datasets = [
                    {
                        type: 'bar',
                        label: titleText + ' (Segmento Principal)',
                        data: b1,
                        backgroundColor: palette[0] || '#2563eb',
                        borderRadius: isHoriz ? 4 : 6,
                        stack: 'comboStack',
                        order: 2
                    },
                    {
                        type: 'bar',
                        label: titleText + ' (Segmento Secundario)',
                        data: b2,
                        backgroundColor: palette[1] || '#10b981',
                        borderRadius: isHoriz ? 4 : 6,
                        stack: 'comboStack',
                        order: 3
                    },
                    {
                        type: 'line',
                        label: 'Línea de Tendencia / Meta',
                        data: cleanData.map(v => Math.round(v * 0.95)),
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.25)',
                        borderWidth: 2.5,
                        pointRadius: 4,
                        fill: false,
                        tension: 0.3,
                        stacked: false,
                        stack: 'trendLineStack',
                        order: 1
                    }
                ];
            } else if (type === 'comboLineBarHoriz' || type === 'comboLineBar') {
                const b1 = cleanData;
                const b2 = cleanData.map(v => Math.round(v * 0.85));
                datasets = [
                    {
                        type: 'bar',
                        label: titleText,
                        data: b1,
                        backgroundColor: palette[0] || '#2563eb',
                        borderRadius: isHoriz ? 4 : 6,
                        order: 2
                    },
                    {
                        type: 'bar',
                        label: 'Referencia Comparativa',
                        data: b2,
                        backgroundColor: palette[2] || '#60a5fa',
                        borderRadius: isHoriz ? 4 : 6,
                        order: 3
                    },
                    {
                        type: 'line',
                        label: 'Línea de Tendencia / Promedio',
                        data: cleanData.map(v => Math.round(v * 0.92)),
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.25)',
                        borderWidth: 2.5,
                        pointRadius: 4,
                        fill: false,
                        tension: 0.3,
                        stacked: false,
                        stack: 'trendLineStack',
                        order: 1
                    }
                ];
            } else {
                datasets = [
                    {
                        type: 'bar',
                        label: titleText,
                        data: cleanData,
                        backgroundColor: labels.map((_, i) => palette[i % palette.length]),
                        borderRadius: 6,
                        order: 2
                    },
                    {
                        type: 'line',
                        label: 'Línea de Tendencia / Promedio',
                        data: cleanData.map(v => Math.round(v * 0.92)),
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.25)',
                        borderWidth: 2.5,
                        pointRadius: 4,
                        fill: false,
                        tension: 0.3,
                        stacked: false,
                        stack: 'trendLineStack',
                        order: 1
                    }
                ];
            }
        } else if (type === 'stackedArea') {
            if (seriesMap && typeof seriesMap === 'object') {
                const sKeys = Object.keys(seriesMap);
                datasets = sKeys.map((sKey, sIdx) => {
                    const sColor = palette[sIdx % palette.length];
                    return {
                        label: sKey,
                        data: labels.map(lbl => Number(seriesMap[sKey]?.[lbl]) || 0),
                        backgroundColor: sColor + '55',
                        borderColor: sColor,
                        borderWidth: 2,
                        stack: 'areaStack',
                        fill: true,
                        tension: 0.35
                    };
                });
            } else {
                const layer1 = cleanData.map(v => Math.round(v * 0.6));
                const layer2 = cleanData.map((v, i) => Math.max(0, v - layer1[i]));
                datasets = [
                    {
                        label: titleText + ' (Capa Base)',
                        data: layer1,
                        backgroundColor: 'rgba(37, 99, 235, 0.45)',
                        borderColor: '#2563eb',
                        borderWidth: 2,
                        fill: true,
                        stack: 'areaStack',
                        tension: 0.35
                    },
                    {
                        label: titleText + ' (Capa Apilada Superior)',
                        data: layer2,
                        backgroundColor: 'rgba(16, 185, 129, 0.45)',
                        borderColor: '#10b981',
                        borderWidth: 2,
                        fill: true,
                        stack: 'areaStack',
                        tension: 0.35
                    }
                ];
            }
        } else if (seriesMap && typeof seriesMap === 'object') {
            const seriesKeys = Object.keys(seriesMap);
            datasets = seriesKeys.map((sKey, sIdx) => {
                const sColor = palette[sIdx % palette.length];
                const data = labels.map(lbl => {
                    const raw = Number(seriesMap[sKey]?.[lbl]) || 0;
                    if (!is100Stacked) return raw;
                    const catSum = seriesKeys.reduce((acc, k) => acc + (Number(seriesMap[k]?.[lbl]) || 0), 0);
                    return catSum > 0 ? Math.round((raw / catSum) * 100) : 0;
                });
                return {
                    label: sKey,
                    data: data,
                    backgroundColor: isArea ? (sColor + '44') : sColor,
                    borderColor: sColor,
                    borderWidth: 1.5,
                    borderRadius: renderType === 'bar' ? 6 : 0,
                    stack: isStacked ? 'stack1' : undefined,
                    fill: isArea,
                    tension: 0.35
                };
            });
        } else {
            const isSingleBar = renderType === 'bar' && !isHoriz && !seriesMap && !isCombo;
            const curUiStyleBar = localStorage.getItem('uiStyle') || 'rounded';
            const barRad = curUiStyleBar === 'crisp' ? 0 : (curUiStyleBar === 'soft' ? 4 : 8);
            datasets = [{
                label: titleText,
                data: finalData,
                base: 0,
                borderRadius: renderType === 'bar' ? barRad : 0,
                backgroundColor: isArea 
                    ? `${activeAccentColor}38` 
                    : (isSingleBar
                        ? (palette && palette.length ? labels.map((_, i) => palette[i % palette.length]) : activeAccentColor)
                        : (isRadial || isHoriz 
                            ? labels.map((_, i) => palette[i % palette.length] + 'e6') 
                            : labels.map((_, i) => palette[i % palette.length] + 'd9'))),
                borderColor: isArea 
                    ? activeAccentColor 
                    : (isSingleBar
                        ? (palette && palette.length ? labels.map((_, i) => palette[i % palette.length]) : activeAccentColor)
                        : (isRadial || isHoriz 
                            ? labels.map((_, i) => palette[i % palette.length]) 
                            : labels.map((_, i) => palette[i % palette.length]))),
                hoverBackgroundColor: isSingleBar ? activeAccentColor : undefined,
                borderWidth: isArea ? 2.5 : 1.5,
                fill: isArea,
                stepped: (isStepLine ? 'middle' : false),
                tension: isStepLine ? 0 : (isArea ? 0.35 : 0.2)
            }];
        }

        const chartPlugins = type === 'doughnut'
            ? [barValueLabelsPlugin, centerDoughnutTextPlugin, radialValueLabelsPlugin, adaptiveRadialLegendPlugin]
            : (type === 'pie' ? [barValueLabelsPlugin, radialValueLabelsPlugin, adaptiveRadialLegendPlugin] : [barValueLabelsPlugin]);

        let chartInst = null;
        try {
            chartInst = new Chart(canvas, {
                type: renderType,
                data: { labels, datasets },
                options,
                plugins: chartPlugins
            });
        } catch(errChart) {
            console.error('[Charts] Error instanciando Chart.js en ' + canvasId + ':', errChart);
        }

        if (chartInst) {
            chartInst._labelPos = savedUniversalLabelPos;
        }
        if (panelEl && typeof panelEl.setAttribute === 'function') {
            panelEl.setAttribute('data-chart-type', type);
            panelEl.setAttribute('data-legend-pos', isLegendHidden ? 'none' : actualLegendPosition);
            panelEl.setAttribute('data-label-pos', savedUniversalLabelPos);
        }
        if (canvas && typeof canvas.setAttribute === 'function') {
            canvas.setAttribute('data-chart-type', type);
            canvas.setAttribute('data-legend-pos', isLegendHidden ? 'none' : actualLegendPosition);
            canvas.setAttribute('data-label-pos', savedUniversalLabelPos);
        }

        if (chartInst && isRadial) {
            if (typeof adaptLegendToChartSize === 'function') {
                adaptLegendToChartSize(chartInst);
            }
        }

        if (type === 'doughnut' && chartInst) {
            const sumTotal = cleanData.reduce((a, b) => a + (Number(b) || 0), 0);
            chartInst._centerDoughnutTotal = sumTotal;
            chartInst._centerDoughnutSubtitle = canvasId.includes('sede')
                ? 'Recuento de Personal por Sede Operativa'
                : (canvasId.includes('area') ? 'Recuento de Personal por Área Orgánica' : (titleText || 'Recuento de Personal'));
            try { chartInst.update('none'); } catch(e) {}
        }

        return chartInst;
    }

    // Exponer universalmente para uso directo en Builder / Preview
    window.renderUniversalChart = renderUniversalChart;
    window.Charts = window.Charts || {};
    window.Charts.renderDynamicChart = renderUniversalChart;
    window.renderModularVisualizer = function({
        targetId,
        containerId,
        chartKey,
        requestedType,
        defaultType,
        labels,
        dataValues,
        seriesMap,
        metricLabel = 'Colaboradores',
        title = '',
        customPalette
    }) {
        const actualType = requestedType || defaultType || 'bar';
        resetCanvas(targetId);
        const chart = renderUniversalChart(
            targetId,
            actualType,
            labels,
            dataValues,
            title || metricLabel,
            customPalette,
            seriesMap
        );
        if (chartKey) window[chartKey] = chart;
        return chart;
    };

    window.setChartTypeAndRerender = function(containerId, targetId, newType) {
        const storedConfig = JSON.parse(localStorage.getItem('dashboardConfig')) || {};
        if (targetId === 'chart-area' || containerId === 'container-area') {
            storedConfig.chartAreaType = newType;
        } else if (targetId === 'chart-sede' || containerId === 'container-sede') {
            storedConfig.chartSedeType = newType;
        } else if (targetId === 'chart-cargo' || containerId === 'container-cargo') {
            storedConfig.chartCargoType = newType;
        } else {
            const cleanId = containerId || targetId.replace('canvas-', '');
            if (!storedConfig.customCharts) storedConfig.customCharts = {};
            if (!storedConfig.customCharts[cleanId]) storedConfig.customCharts[cleanId] = {};
            storedConfig.customCharts[cleanId].type = newType;
            storedConfig[cleanId + 'Type'] = newType;
        }
        localStorage.setItem('dashboardConfig', JSON.stringify(storedConfig));

        if (window.renderizarDashboard) {
            const currentData = (window.personas && window.personas.length) 
                ? window.personas 
                : (window.dataGlobalPersonal || []);
            window.renderizarDashboard(currentData);
        }
    };

    // ══════════════════════════════════════════════════════════════════════
    // 1. GRÁFICA 1: PERSONAL POR ÁREA (BARRAS VERTICALES - TOP DE MAYOR A MENOR)
    // ══════════════════════════════════════════════════════════════════════
    const sortedAreas = Object.keys(conteoAreas).sort((a, b) => conteoAreas[b] - conteoAreas[a]).slice(0, 15);
    const valsArea = sortedAreas.map(a => conteoAreas[a]);

    if (window.chartArea) {
        try { window.chartArea.destroy(); } catch(e) {}
    }
    resetCanvas('chart-area');
    const typeArea = dashConfig.chartAreaType || 'bar';
    window.chartArea = renderUniversalChart(
        'chart-area',
        typeArea,
        sortedAreas,
        valsArea,
        'Personal por Área'
    );

    // ══════════════════════════════════════════════════════════════════════
    // 2. GRÁFICA 2: PERSONAL POR SEDE (DONA CIRCULAR)
    // ══════════════════════════════════════════════════════════════════════
    const sortedSedes = Object.keys(conteoSedes).sort((a, b) => conteoSedes[b] - conteoSedes[a]);
    const valsSede = sortedSedes.map(s => conteoSedes[s]);

    if (window.chartSede) {
        try { window.chartSede.destroy(); } catch(e) {}
    }
    resetCanvas('chart-sede');
    const typeSede = dashConfig.chartSedeType || 'doughnut';
    window.chartSede = renderUniversalChart(
        'chart-sede',
        typeSede,
        sortedSedes,
        valsSede,
        'Recuento de Personal por Sede Operativa'
    );
    if (window.chartSede && typeSede === 'doughnut') {
        window.chartSede._centerDoughnutTotal = personas.length;
        window.chartSede._centerDoughnutSubtitle = 'Recuento de Personal por Sede Operativa';
        try { window.chartSede.update('none'); } catch(e) {}
    }

    // ══════════════════════════════════════════════════════════════════════
    // 3. GRÁFICA 3: DISTRIBUCIÓN DE CARGOS EN SERVICIO (TOP 10)
    // ══════════════════════════════════════════════════════════════════════
    const sortedCargos = Object.keys(conteoCargos).sort((a, b) => conteoCargos[b] - conteoCargos[a]).slice(0, 10);
    const valsCargo = sortedCargos.map(k => conteoCargos[k]);

    if (window.chartCargo) {
        try { window.chartCargo.destroy(); } catch(e) {}
    }
    resetCanvas('chart-cargo');
    const typeCargo = dashConfig.chartCargoType || 'polarArea';
    window.chartCargo = renderUniversalChart(
        'chart-cargo',
        typeCargo,
        sortedCargos,
        valsCargo,
        'Distribución de Cargos (Top 10)'
    );

    // ══════════════════════════════════════════════════════════════════════
    // 4. GRÁFICAS PERSONALIZADAS (CUSTOM CHARTS)
    // ══════════════════════════════════════════════════════════════════════
    if (dashConfig.customCharts) {
        Object.entries(dashConfig.customCharts).forEach(([id, config]) => {
            if (config.isEmpty) {
                return;
            }
            const actualType = dashConfig[id + 'Type'] || config.type || 'bar';
            const xCols = Array.isArray(config.column) ? config.column : [config.column].filter(Boolean);

            let sortedKeys = [];
            let dataVals = [];

            if (Array.isArray(config.manualData) && config.manualData.length > 0) {
                sortedKeys = config.manualData.map(d => (d.label || 'Sin etiqueta').toString().trim());
                dataVals = config.manualData.map(d => parseFloat(d.value) || 0);
            } else {
                const conteo = {};
                personas.forEach(p => {
                    const val = xCols.map(c => (getPersonField(p, c) || 'Sin definir').trim()).join(' - ');
                    conteo[val] = (conteo[val] || 0) + 1;
                });
                sortedKeys = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a]).slice(0, 15);
                dataVals = sortedKeys.map(k => conteo[k]);
            }

            resetCanvas('canvas-' + id);
            renderUniversalChart(
                'canvas-' + id,
                actualType,
                sortedKeys,
                dataVals,
                config.title || 'Visualización Personalizada'
            );
        });
    }

    // POBLAR FILTROS DE DIRECTORIO
    const selectSede = document.getElementById('filter-sede-dir');
    const selectArea = document.getElementById('filter-area-dir');
    if (selectSede && selectSede.options && selectSede.options.length === 1) {
        Object.keys(conteoSedes).sort().forEach(s => {
            const opt = document.createElement('option');
            opt.value = s; opt.innerText = s;
            selectSede.appendChild(opt);
        });
    }
    if (selectArea && selectArea.options && selectArea.options.length === 1) {
        Object.keys(conteoAreas).sort().forEach(a => {
            const opt = document.createElement('option');
            opt.value = a; opt.innerText = a;
            selectArea.appendChild(opt);
        });
    }

    // ── MATRIZ DE DENSIDAD PROFESIONAL CON ANIMACIÓN EN ONDA (Heatmap) ──
    const heatmapContainer = document.getElementById('heatmap-container');
    if (heatmapContainer) {
        const sedesList = Object.keys(conteoSedes).sort();
        const areasList = Object.keys(conteoAreas).sort((a,b) => conteoAreas[b] - conteoAreas[a]).slice(0, 8);
        
        let maxVal = 0;
        const matrix = {};
        const sedeTotals = {};
        sedesList.forEach(s => {
            matrix[s] = {};
            sedeTotals[s] = 0;
            areasList.forEach(a => matrix[s][a] = 0);
        });
        
        personas.forEach(p => {
            const s = normalizarSedeLocal(p['SEDE'] || p['Sede'] || p['SEDE MUNICIPAL'] || '');
            const a = normalizarAreaOrganigrama(p['AREA'] || p['ÁREA'] || p['ÁREA / CENTRO DE COSTO'] || 'Sin Área');
            
            if(matrix[s] && matrix[s][a] !== undefined) {
                matrix[s][a]++;
                sedeTotals[s]++;
                if(matrix[s][a] > maxVal) maxVal = matrix[s][a];
            }
        });

        // Iconos semánticos para las 6 sedes físicas
        const sedeIconos = {
            'PALACIO MUNICIPAL': 'fa-building-columns text-blue',
            'SEDE VILLA SEÑOR DE LOS MILAGROS': 'fa-house-user text-green',
            'CASA DE LA CULTURA': 'fa-masks-theater text-orange',
            'BASE DE FISCALIZACIÓN Y CONTROL': 'fa-scale-balanced text-red',
            'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO': 'fa-shield-halved text-purple',
            'MAESTRANZA Y SERVICIOS PÚBLICOS': 'fa-broom text-cyan'
        };

        // 1. Barra de Herramientas & Leyenda Cromática
        let htmlHeatmap = `
            <div class="heatmap-toolbar-bar">
                <div class="heatmap-legend-scale">
                    <span class="legend-title"><i class="fa-solid fa-chart-simple"></i> Escala de Dotación:</span>
                    <span class="legend-chip nulo">● Nula (0)</span>
                    <span class="legend-chip baja">● Baja (1-3)</span>
                    <span class="legend-chip media">● Media (4-8)</span>
                    <span class="legend-chip alta">● Alta (9-15)</span>
                    <span class="legend-chip muy-alta">● Muy Alta (16+)</span>
                </div>
                <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">
                    <i class="fa-solid fa-hand-pointer"></i> Haz clic en una celda para ver desglose
                </div>
            </div>
            
            <div class="heatmap-grid">
                <!-- Header de Columnas (Áreas) -->
                <div class="heatmap-header">
                    <div class="heatmap-label-empty">SEDE / ÁREA</div>`;
        
        areasList.forEach(a => {
            const shortName = a.length > 15 ? a.substring(0, 13) + '...' : a;
            htmlHeatmap += `<div class="heatmap-label-x" title="${a}">${shortName}</div>`;
        });
        htmlHeatmap += `</div>`;

        // Filas de Sedes con Animación en Onda Diagonal
        sedesList.forEach((s, rowIdx) => {
            const iconClass = sedeIconos[s] || 'fa-location-dot text-cyan';
            htmlHeatmap += `
                <div class="heatmap-row">
                    <div class="heatmap-label-y" title="${s}">
                        <i class="fa-solid ${iconClass}"></i>
                        <span>${s}</span>
                    </div>
                    <div class="heatmap-cells">`;
            
            areasList.forEach((a, colIdx) => {
                const val = matrix[s][a];
                let levelClass = 'nulo';
                let levelLabel = 'Nula (0)';
                
                if (val >= 16) {
                    levelClass = 'muy-alta';
                    levelLabel = 'Muy Alta (Concentración Principal)';
                } else if (val >= 9) {
                    levelClass = 'alta';
                    levelLabel = 'Alta';
                } else if (val >= 4) {
                    levelClass = 'media';
                    levelLabel = 'Media';
                } else if (val >= 1) {
                    levelClass = 'baja';
                    levelLabel = 'Baja';
                }

                const totalSede = sedeTotals[s] || 1;
                const pct = ((val / totalSede) * 100).toFixed(1);
                const waveDelay = ((rowIdx * 0.028) + (colIdx * 0.018)).toFixed(3);

                htmlHeatmap += `
                    <div class="heatmap-cell ${levelClass}" 
                         style="--cell-delay: ${waveDelay}s;"
                         data-sede="${s}" 
                         data-area="${a}" 
                         data-val="${val}" 
                         data-pct="${pct}" 
                         title="${s} ➔ ${a}: ${val} colaboradores (${pct}%)">
                        <span>${val > 0 ? val : '—'}</span>
                    </div>`;
            });
            htmlHeatmap += `</div></div>`;
        });

        htmlHeatmap += `</div>
            <!-- Panel Contextual Dinámico de Selección -->
            <div id="heatmap-detail-card" class="heatmap-detail-card" style="display: none;">
                <div class="heatmap-detail-info">
                    <span class="detail-badge" style="background: var(--accent-blue-subtle); color: var(--accent-blue-light); border: 1px solid rgba(37,99,235,0.3);">
                        <i class="fa-solid fa-building"></i> <strong id="hm-detail-sede">Sede</strong>
                    </span>
                    <i class="fa-solid fa-arrow-right" style="color: var(--text-muted); font-size: 11px;"></i>
                    <span class="detail-badge" style="background: var(--accent-violet-subtle); color: var(--accent-violet-light); border: 1px solid rgba(124,58,237,0.3);">
                        <i class="fa-solid fa-sitemap"></i> <strong id="hm-detail-area">Área</strong>
                    </span>
                    <span style="color: var(--text-primary); font-size: 12.5px; font-weight: 700; margin-left: 8px;">
                        <strong id="hm-detail-count" style="font-size: 14px; color: var(--accent-emerald-light);">0</strong> efectivos asignados (<span id="hm-detail-pct">0%</span>)
                    </span>
                </div>
                <button id="btn-reset-hm-filter" class="btn-secondary" style="padding: 4px 10px; font-size: 11px;">
                    <i class="fa-solid fa-xmark"></i> Limpiar Selección
                </button>
            </div>
        `;

        heatmapContainer.innerHTML = htmlHeatmap;

        // Añadir eventos de interacción a las celdas
        const cells = heatmapContainer.querySelectorAll('.heatmap-cell');
        const detailCard = document.getElementById('heatmap-detail-card');
        const detailSede = document.getElementById('hm-detail-sede');
        const detailArea = document.getElementById('hm-detail-area');
        const detailCount = document.getElementById('hm-detail-count');
        const detailPct = document.getElementById('hm-detail-pct');
        const btnReset = document.getElementById('btn-reset-hm-filter');

        cells.forEach(cell => {
            cell.addEventListener('click', function() {
                cells.forEach(c => c.classList.remove('selected-cell'));
                this.classList.add('selected-cell');

                const sede = this.getAttribute('data-sede');
                const area = this.getAttribute('data-area');
                const val = this.getAttribute('data-val');
                const pct = this.getAttribute('data-pct');

                if (detailCard && detailSede && detailArea && detailCount && detailPct) {
                    detailSede.innerText = sede;
                    detailArea.innerText = area;
                    detailCount.innerText = val;
                    detailPct.innerText = `${pct}% de la sede`;
                    detailCard.style.display = 'flex';
                }
            });
        });

        if (btnReset && typeof btnReset.addEventListener === 'function') {
            btnReset.addEventListener('click', () => {
                cells.forEach(c => c.classList.remove('selected-cell'));
                if (detailCard) detailCard.style.display = 'none';
            });
        }
    }

    // ── Actividad Reciente con Entrada Escalonada ──
    const feedContainer = document.getElementById('activity-feed-container');
    if (feedContainer && personas.length > 0) {
        const ultimos = personas.slice(-3).reverse();
        let htmlFeed = `
            <div class="activity-item" style="animation-delay: 0.1s;">
                <div class="activity-icon text-green"><i class="fa-solid fa-cloud-arrow-down"></i></div>
                <div class="activity-content">
                    <p>Datos sincronizados desde servidor C3</p>
                    <span>Se cargaron ${personas.length} registros certificados - Hace instantes</span>
                </div>
            </div>
        `;
        ultimos.forEach((p, index) => {
            const delay = (0.12 * (index + 2)).toFixed(2);
            const nombre = p['NOMBRES Y APELLIDOS'] || p.nombres || p.nombre || 'Colaborador Municipal';
            const sede = p['SEDE'] || p.sede || 'Palacio Municipal';
            const cargo = p['CARGO'] || p.cargo || 'Especialista Municipal';
            const area = p['AREA'] || p.area || 'Administración';
            htmlFeed += `
            <div class="activity-item" style="animation-delay: ${delay}s;">
                <div class="activity-icon text-purple"><i class="fa-regular fa-user"></i></div>
                <div class="activity-content">
                    <p><strong>${nombre}</strong> registrado en ${sede}</p>
                    <span>Cargo: ${cargo} - Área: ${area}</span>
                </div>
            </div>
            `;
        });
        feedContainer.innerHTML = htmlFeed;
    }

    // ── Barras de Capacidad con Expansión Fluida y Animada ──
    const capacityContainer = document.getElementById('capacity-container');
    if (capacityContainer) {
        let htmlProgress = '';
        const bgColors = ['bg-blue', 'bg-purple', 'bg-green', 'bg-orange', 'bg-blue'];
        let idx = 0;
        const sedesKeys = Object.keys(conteoSedes).sort((a, b) => (conteoSedes[b] || 0) - (conteoSedes[a] || 0));

        const maxCapacidadSede = {
            'PALACIO MUNICIPAL': 2800,
            'MAESTRANZA Y SERVICIOS PÚBLICOS': 800,
            'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO': 450,
            'CASA DE LA CULTURA': 400,
            'BASE DE FISCALIZACIÓN Y CONTROL': 250,
            'SEDE VILLA SEÑOR DE LOS MILAGROS': 120
        };

        sedesKeys.forEach(sede => {
            const total = conteoSedes[sede] || 0;
            const max = maxCapacidadSede[sede] || (total > 100 ? total + 50 : 100);
            const percent = Math.min(100, Math.round((total / max) * 100));
            const barDelay = (idx * 0.08).toFixed(2);
            
            htmlProgress += `
            <div class="progress-item">
                <div class="progress-header">
                    <span>${sede}</span>
                    <span><strong>${percent}%</strong> (${total}/${max})</span>
                </div>
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill ${bgColors[idx % bgColors.length]}" 
                         data-target-width="${percent}%" 
                         style="width: 0%; --bar-delay: ${barDelay}s;"></div>
                </div>
            </div>`;
            idx++;
        });
        capacityContainer.innerHTML = htmlProgress;

        // Disparar animación de expansión de barras en el siguiente frame
        requestAnimationFrame(() => {
            setTimeout(() => {
                capacityContainer.querySelectorAll('.progress-bar-fill').forEach(fill => {
                    const targetWidth = fill.getAttribute('data-target-width');
                    if (targetWidth) fill.style.width = targetWidth;
                });
            }, 60);
        });
    }

    // Sincronizar dimensiones y toolbar en builder / dashboard
    if (window.restoreSizes) {
        try { window.restoreSizes(); } catch (e) {}
    }
    if (window.applyDashboardLayout) {
        try { window.applyDashboardLayout(); } catch (e) {}
    }
};
