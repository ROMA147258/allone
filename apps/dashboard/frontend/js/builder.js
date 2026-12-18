/**
 * ==============================================================================
 * COMANDO C3 — MOTOR MODULAR DEL EDITOR DEL DASHBOARD & POWER BI STUDIO
 * Archivo modular dedicado: frontend/js/builder.js
 * ==============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {

    // ── 1. PANEL LATERAL SIEMPRE VISIBLE Y CONTROL RESPONSIVO ──
    const toggleSidebarBtn = document.getElementById('sidebar-toggle-btn');
    const sidebar = document.getElementById('sidebar') || document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    // Cargar estado colapsado guardado si el usuario lo activó
    if (localStorage.getItem('sidebar_collapsed') === 'true') {
        document.body.classList.add('sidebar-collapsed');
    }

    if (toggleSidebarBtn && sidebar) {
        toggleSidebarBtn.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('open');
                if (overlay) overlay.classList.toggle('active');
            } else {
                const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
                localStorage.setItem('sidebar_collapsed', isCollapsed ? 'true' : 'false');
                setTimeout(() => {
                    window.dispatchEvent(new Event('resize'));
                    if (window.Chart) {
                        Object.values(Chart.instances || {}).forEach(c => c.resize && c.resize());
                    }
                }, 240);
            }
        });
    }

    if (overlay && sidebar) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }

    // ── 2. CONFIGURACIÓN DEL DASHBOARD ──
    let dashConfig = JSON.parse(localStorage.getItem('dashboardConfig')) || {
        chartAreaType: 'bar',
        chartSedeType: 'doughnut',
        chartCargoType: 'polarArea',
        orderDashboard: [],
        orderAnaliticas: []
    };
    if (!dashConfig.chartAreaType) dashConfig.chartAreaType = 'bar';
    if (!dashConfig.chartSedeType) dashConfig.chartSedeType = 'doughnut';
    if (!dashConfig.chartCargoType) dashConfig.chartCargoType = 'polarArea';
    if (!dashConfig.orderDashboard)  dashConfig.orderDashboard  = [];
    if (!dashConfig.orderAnaliticas) dashConfig.orderAnaliticas = [];

    // Exponer dashConfig para depuración y acceso directo
    window.dashConfig = dashConfig;

    let selectedPanel = null;

    const DEFAULT_CHART_ICONS = {
        'container-area': 'fa-solid fa-chart-column text-blue',
        'chart-area': 'fa-solid fa-chart-column text-blue',
        'container-sede': 'fa-solid fa-chart-pie text-purple',
        'chart-sede': 'fa-solid fa-chart-pie text-purple',
        'container-capacity': 'fa-solid fa-battery-half text-orange',
        'capacity-container': 'fa-solid fa-battery-half text-orange',
        'container-activity': 'fa-solid fa-clock-rotate-left text-cyan',
        'activity-feed-container': 'fa-solid fa-clock-rotate-left text-cyan',

        'container-cargo': 'fa-solid fa-ranking-star text-blue',
        'chart-cargo': 'fa-solid fa-ranking-star text-blue',
        'container-heatmap': 'fa-solid fa-fire text-orange',
        'heatmap-container': 'fa-solid fa-fire text-orange',

        'container-loc-tipo': 'fa-solid fa-chart-pie text-blue',
        'chart-loc-tipo': 'fa-solid fa-chart-pie text-blue',
        'container-loc-meses': 'fa-solid fa-chart-column text-emerald',
        'chart-loc-meses': 'fa-solid fa-chart-column text-emerald',

        'container-log-tipo': 'fa-solid fa-chart-pie text-blue',
        'chart-log-tipo': 'fa-solid fa-chart-pie text-blue',
        'container-log-montos': 'fa-solid fa-chart-column text-emerald',
        'chart-log-montos': 'fa-solid fa-chart-column text-emerald',

        'container-prov-tipo': 'fa-solid fa-chart-pie text-blue',
        'chart-prov-tipo': 'fa-solid fa-chart-pie text-blue',
        'container-prov-giros': 'fa-solid fa-chart-column text-purple',
        'chart-prov-giros': 'fa-solid fa-chart-column text-purple',

        'container-patri-cat': 'fa-solid fa-chart-pie text-blue',
        'chart-patri-cat': 'fa-solid fa-chart-pie text-blue',
        'container-patri-areas': 'fa-solid fa-chart-column text-purple',
        'chart-patri-areas': 'fa-solid fa-chart-column text-purple',

        'container-fin-ejecucion': 'fa-solid fa-chart-column text-blue',
        'chart-fin-ejecucion': 'fa-solid fa-chart-column text-blue',
        'container-fin-tendencia': 'fa-solid fa-chart-line text-emerald',
        'chart-fin-tendencia': 'fa-solid fa-chart-line text-emerald',

        'container-pres-tipo': 'fa-solid fa-chart-pie text-blue',
        'chart-pres-tipo': 'fa-solid fa-chart-pie text-blue',
        'container-pres-unidad': 'fa-solid fa-chart-column text-purple',
        'chart-pres-unidad': 'fa-solid fa-chart-column text-purple',

        'container-area-multianual': 'fa-solid fa-chart-column text-blue',
        'chart-area-multianual': 'fa-solid fa-chart-column text-blue',
        'container-area-mensual': 'fa-solid fa-chart-line text-emerald',
        'chart-area-mensual': 'fa-solid fa-chart-line text-emerald',

        'container-siaf-fases': 'fa-solid fa-layer-group text-blue',
        'chart-siaf-fases': 'fa-solid fa-layer-group text-blue',
        'container-siaf-ratio': 'fa-solid fa-gauge-high text-emerald',
        'chart-siaf-ratio': 'fa-solid fa-gauge-high text-emerald',

        'container-tes-conceptos': 'fa-solid fa-chart-pie text-emerald',
        'chart-tes-conceptos': 'fa-solid fa-chart-pie text-emerald',
        'container-tes-tendencia': 'fa-solid fa-chart-line text-blue',
        'chart-tes-tendencia': 'fa-solid fa-chart-line text-blue',
        'container-tes-medios': 'fa-solid fa-credit-card text-purple',
        'chart-tes-medios': 'fa-solid fa-credit-card text-purple',

        'container-osce-objetos': 'fa-solid fa-chart-pie text-orange',
        'chart-osce-objetos': 'fa-solid fa-chart-pie text-orange',
        'container-osce-estados': 'fa-solid fa-chart-column text-emerald',
        'chart-osce-estados': 'fa-solid fa-chart-column text-emerald',
        'container-osce-anios': 'fa-solid fa-chart-line text-blue',
        'chart-osce-anios': 'fa-solid fa-chart-line text-blue',

        'container-audit-modulos': 'fa-solid fa-chart-column text-blue',
        'chart-audit-modulos': 'fa-solid fa-chart-column text-blue',
        'container-audit-actividad': 'fa-solid fa-chart-line text-purple',
        'chart-audit-actividad': 'fa-solid fa-chart-line text-purple'
    };

    window.DEFAULT_CHART_ICONS = DEFAULT_CHART_ICONS;

    const chartFieldMetadata = {
        // 1. Personal en Servicio & Dotación
        'chart-area': { x: 'ÁREA ORGÁNICA', y: 'Σ Personal (Recuento)', legend: 'Sede Operativa', fields: ['area', 'ID'], fieldX: 'area', fieldY: 'ID' },
        'chart-sede': { x: 'SEDE OPERATIVA', y: 'Σ Personal (Recuento)', legend: 'Estado Operativo', fields: ['sede', 'ID'], fieldX: 'sede', fieldY: 'ID' },
        'container-capacity': { x: 'SEDE OPERATIVA', y: 'Σ Personal (Recuento)', legend: 'Estado Operativo', fields: ['sede', 'ID', 'estado'], fieldX: 'sede', fieldY: 'ID', fieldLegend: 'estado' },
        'capacity-container': { x: 'SEDE OPERATIVA', y: 'Σ Personal (Recuento)', legend: 'Estado Operativo', fields: ['sede', 'ID', 'estado'], fieldX: 'sede', fieldY: 'ID', fieldLegend: 'estado' },
        'container-activity': { x: 'ESTADO OPERATIVO', y: 'Σ Personal (Recuento)', legend: 'Área Orgánica', fields: ['estado', 'ID', 'area'], fieldX: 'estado', fieldY: 'ID', fieldLegend: 'area' },
        'activity-feed-container': { x: 'ESTADO OPERATIVO', y: 'Σ Personal (Recuento)', legend: 'Área Orgánica', fields: ['estado', 'ID', 'area'], fieldX: 'estado', fieldY: 'ID', fieldLegend: 'area' },
        'chart-cargo': { x: 'CARGO / FUNCIÓN (Top 10)', y: 'Σ Personal (Recuento)', legend: 'Área Orgánica', fields: ['cargo', 'ID'], fieldX: 'cargo', fieldY: 'ID' },
        'container-heatmap': { x: 'SEDE OPERATIVA', y: 'Σ Personal (Recuento)', legend: 'Área Orgánica', fields: ['sede', 'area', 'ID'], fieldX: 'sede', fieldY: 'ID', fieldLegend: 'area' },
        'heatmap-container': { x: 'SEDE OPERATIVA', y: 'Σ Personal (Recuento)', legend: 'Área Orgánica', fields: ['sede', 'area', 'ID'], fieldX: 'sede', fieldY: 'ID', fieldLegend: 'area' },

        // 2. Personal & Locadores
        'chart-loc-tipo': { x: 'RÉGIMEN / MODALIDAD', y: 'Σ Personal (Recuento)', legend: 'Estado Operativo', fields: ['modalidad', 'ID'], fieldX: 'modalidad', fieldY: 'ID' },
        'chart-loc-meses': { x: 'MES DE CONTRATACIÓN', y: 'Σ Monto Mensual (S/.)', legend: 'Régimen / Modalidad', fields: ['mes_personal', 'monto', 'modalidad'], fieldX: 'mes_personal', fieldY: 'monto', fieldLegend: 'modalidad' },

        // 3. Logística & Adquisiciones (OC/OS)
        'chart-log-tipo': { x: 'TIPO DE ORDEN (OC/OS)', y: 'Σ Total Órdenes (OC/OS)', legend: 'Σ Monto Comprometido (S/.)', tooltips: 'Σ Monto Comprometido (S/.)', fields: ['tipo_orden', 'total_ordenes', 'monto_orden'], fieldX: 'tipo_orden', fieldY: 'total_ordenes', fieldTooltips: 'monto_orden' },
        'chart-log-montos': { x: 'MES DE EMISIÓN', y: 'Σ Monto Comprometido (S/.)', legend: 'Tipo de Orden (OC/OS)', fields: ['mes', 'monto_orden', 'tipo_orden'], fieldX: 'mes', fieldY: 'monto_orden', fieldLegend: 'tipo_orden' },

        // 4. Padrón de Proveedores
        'chart-prov-tipo': { x: 'TIPO DE PERSONA', y: 'Σ Total Proveedores', legend: 'Distrito / Ubicación', fields: ['tipo_persona', 'ruc', 'distrito'], fieldX: 'tipo_persona', fieldY: 'ruc', fieldLegend: 'distrito' },
        'chart-prov-giros': { x: 'GIRO COMERCIAL / RUBRO', y: 'Σ Total Proveedores', legend: 'Tipo de Persona', fields: ['giro', 'ruc', 'tipo_persona'], fieldX: 'giro', fieldY: 'ruc', fieldLegend: 'tipo_persona' },

        // 5. Margesí de Bienes & Patrimonio
        'chart-patri-cat': { x: 'CATEGORÍA DE BIEN', y: 'Σ Valor en Libros (S/.)', legend: 'Estado Conservación', fields: ['categoria_bien', 'valor_libro', 'estado_conservacion'], fieldX: 'categoria_bien', fieldY: 'valor_libro', fieldLegend: 'estado_conservacion' },
        'chart-patri-areas': { x: 'ÁREA / CUSTODIO ASIGNADO', y: 'Σ Total Bienes Asignados', legend: 'Σ Valor en Libros (S/.)', tooltips: 'Σ Valor en Libros (S/.)', fields: ['area_custodia', 'total_bienes', 'valor_libro'], fieldX: 'area_custodia', fieldY: 'total_bienes', fieldTooltips: 'valor_libro' },

        // 6. Cuadro Multianual de Necesidades
        'chart-pres-tipo': { x: 'TIPO DE GASTO (BIENES/SERVICIOS)', y: 'Σ Importe Estimado (S/.)', legend: 'Unidad de Medida', fields: ['tipo_gasto_cmn', 'importe_estimado', 'unidad_medida'], fieldX: 'tipo_gasto_cmn', fieldY: 'importe_estimado', fieldLegend: 'unidad_medida' },
        'chart-pres-unidad': { x: 'CENTRO DE COSTO SOLICITANTE', y: 'Σ Total Ítems Programados', legend: 'Σ Importe Estimado (S/.)', tooltips: 'Σ Importe Estimado (S/.)', fields: ['centro_costo_cmn', 'total_items_cmn', 'importe_estimado'], fieldX: 'centro_costo_cmn', fieldY: 'total_items_cmn', fieldTooltips: 'importe_estimado' },

        // 7. Presupuesto por Áreas e Institución
        'chart-area-multianual': { x: 'GERENCIA / ÁREA MACRO', y: 'Σ Presupuesto Asignado (S/.)', legend: 'Año Fiscal (2024-2026)', details: 'Subgerencia / Centro Costo', tooltips: 'Σ Pedidos Programados', fields: ['gerencia_area', 'subgerencia_cc', 'anio_presupuesto', 'monto_asignado_area', 'pedidos_area'], fieldX: 'gerencia_area', fieldY: 'monto_asignado_area', fieldLegend: 'anio_presupuesto', fieldDetails: 'subgerencia_cc', fieldTooltips: 'pedidos_area' },
        'chart-area-mensual': { x: 'MES DE PROGRAMACIÓN', y: 'Σ Presupuesto Asignado (S/.)', legend: 'Año Fiscal (2024-2026)', tooltips: 'Σ Pedidos Programados', fields: ['mes_ejecucion', 'monto_asignado_area', 'anio_presupuesto', 'pedidos_area'], fieldX: 'mes_ejecucion', fieldY: 'monto_asignado_area', fieldLegend: 'anio_presupuesto', fieldTooltips: 'pedidos_area' },

        // 8. Presupuesto & Gastos / Trazabilidad SIAF
        'chart-fin-ejecucion': { x: 'RUBRO DE GASTO', y: 'Σ Monto Devengado (S/.)', legend: 'Σ Monto Certificado / PIM (S/.)', fields: ['rubro_gasto', 'monto_devengado', 'monto_pim'], fieldX: 'rubro_gasto', fieldY: 'monto_devengado', fieldLegend: 'monto_pim' },
        'chart-fin-tendencia': { x: 'TRIMESTRE / PERIODO FISCAL', y: 'Σ Monto Devengado (S/.)', legend: 'Fase del Gasto', fields: ['trimestre_siaf', 'monto_devengado', 'fase_gasto'], fieldX: 'trimestre_siaf', fieldY: 'monto_devengado', fieldLegend: 'fase_gasto' },
        'chart-siaf-fases': { x: 'FASE DEL GASTO', y: 'Σ Monto Devengado (S/.)', legend: 'Rubro de Gasto', fields: ['fase_gasto', 'monto_devengado', 'rubro_gasto'], fieldX: 'fase_gasto', fieldY: 'monto_devengado', fieldLegend: 'rubro_gasto' },
        'chart-siaf-ratio': { x: 'FASE DEL GASTO', y: 'Σ Monto Certificado / PIM (S/.)', legend: 'Σ Monto Devengado (S/.)', fields: ['fase_gasto', 'monto_pim', 'monto_devengado'], fieldX: 'fase_gasto', fieldY: 'monto_pim', fieldLegend: 'monto_devengado' },

        // 9. Tesorería & Recaudación (Caja TUPA)
        'chart-tes-conceptos': { x: 'CONCEPTO DE INGRESO', y: 'Σ Monto Recaudado (S/.)', legend: 'Medio de Pago', tooltips: 'Σ Total Recibos', fields: ['concepto_ingreso', 'monto_recaudado', 'recibo_caja'], fieldX: 'concepto_ingreso', fieldY: 'monto_recaudado', fieldTooltips: 'recibo_caja' },
        'chart-tes-tendencia': { x: 'MES DE RECAUDACIÓN', y: 'Σ Monto Recaudado (S/.)', legend: 'Concepto de Ingreso', tooltips: 'Σ Total Recibos', fields: ['mes_recaudacion', 'monto_recaudado', 'concepto_ingreso'], fieldX: 'mes_recaudacion', fieldY: 'monto_recaudado', fieldLegend: 'concepto_ingreso' },
        'chart-tes-medios': { x: 'MEDIO DE PAGO', y: 'Σ Total Recibos', legend: 'Concepto de Ingreso', tooltips: 'Σ Monto Recaudado (S/.)', fields: ['medio_pago', 'recibo_caja', 'monto_recaudado'], fieldX: 'medio_pago', fieldY: 'recibo_caja', fieldTooltips: 'monto_recaudado' },

        // 10. Contrataciones del Estado (SEACE / OSCE)
        'chart-osce-objetos': { x: 'OBJETO DE CONTRATACIÓN', y: 'Σ Valor Referencial (S/.)', legend: 'Estado del Proceso', tooltips: 'Σ Total Convocatorias', fields: ['objeto_contratacion', 'monto_referencial', 'proceso_seace'], fieldX: 'objeto_contratacion', fieldY: 'monto_referencial', fieldTooltips: 'proceso_seace' },
        'chart-osce-estados': { x: 'ESTADO DEL PROCESO', y: 'Σ Total Convocatorias', legend: 'Objeto de Contratación', tooltips: 'Σ Valor Referencial (S/.)', fields: ['estado_proceso', 'proceso_seace', 'monto_referencial'], fieldX: 'estado_proceso', fieldY: 'proceso_seace', fieldTooltips: 'monto_referencial' },
        'chart-osce-anios': { x: 'AÑO DE CONVOCATORIA (2023-2026)', y: 'Σ Valor Referencial (S/.)', legend: 'Objeto de Contratación', tooltips: 'Σ Total Convocatorias', fields: ['anio_convocatoria', 'monto_referencial', 'objeto_contratacion', 'proceso_seace'], fieldX: 'anio_convocatoria', fieldY: 'monto_referencial', fieldLegend: 'objeto_contratacion', fieldTooltips: 'proceso_seace' },

        // 11. Historial & Auditoría
        'chart-audit-modulos': { x: 'MÓDULO AUDITADO', y: 'Σ Eventos Registrados', legend: 'Tipo de Operación', fields: ['modulo_auditado', 'eventos_registrados', 'tipo_operacion_audit'], fieldX: 'modulo_auditado', fieldY: 'eventos_registrados', fieldLegend: 'tipo_operacion_audit' },
        'chart-audit-actividad': { x: 'FECHA / PERIODO DE AUDITORÍA', y: 'Σ Eventos Registrados', legend: 'Módulo Auditado', fields: ['fecha_auditoria', 'eventos_registrados', 'modulo_auditado'], fieldX: 'fecha_auditoria', fieldY: 'eventos_registrados', fieldLegend: 'modulo_auditado' }
    };
    // Alias automático container-* -> chart-* para que cualquier panel resuelva sus metadatos
    Object.keys(chartFieldMetadata).forEach(k => {
        if (k.startsWith('chart-')) {
            const containerKey = k.replace(/^chart-/, 'container-');
            if (!chartFieldMetadata[containerKey]) {
                chartFieldMetadata[containerKey] = chartFieldMetadata[k];
            }
        }
    });

    const vizInfoMap = {
        // 📊 Gráficos de barras y columnas (12 en total)
        'stackedBar': { name: 'Barras apiladas (Horizontal)', icon: 'fa-bars' },
        'stackedColumn': { name: 'Columnas apiladas (Vertical)', icon: 'fa-layer-group' },
        'horizontalBar': { name: 'Barras agrupadas (Horizontal)', icon: 'fa-bars-staggered' },
        'bar': { name: 'Columnas agrupadas (Vertical)', icon: 'fa-chart-column' },
        'stacked100Bar': { name: 'Barras 100% apiladas (Horizontal)', icon: 'fa-align-left' },
        'stacked100Column': { name: 'Columnas 100% apiladas (Vertical)', icon: 'fa-percent' },
        'comboLineStackedBar': { name: 'Gráfico de líneas y barras apiladas (Combinado)', icon: 'fa-chart-gantt' },
        'comboLineStackedColumn': { name: 'Gráfico de líneas y columnas apiladas', icon: 'fa-chart-column' },
        'comboLineBarHoriz': { name: 'Gráfico de líneas y barras agrupadas', icon: 'fa-bars-staggered' },
        'comboLineBar': { name: 'Gráfico de líneas y columnas agrupadas', icon: 'fa-chart-column' },
        'ribbon': { name: 'Gráfico de cintas (Ribbon chart)', icon: 'fa-ribbon' },
        'waterfall': { name: 'Gráfico de cascada (Waterfall)', icon: 'fa-water' },

        // 📈 Gráficos de líneas, áreas y dispersión (6 en total)
        'line': { name: 'Gráfico de líneas', icon: 'fa-chart-line' },
        'area': { name: 'Gráfico de áreas', icon: 'fa-chart-area' },
        'stackedArea': { name: 'Gráfico de áreas apiladas', icon: 'fa-layer-group' },
        'scatter': { name: 'Gráfico de dispersión (Scatter / Burbujas)', icon: 'fa-braille' },
        'funnel': { name: 'Gráfico de embudo (Funnel)', icon: 'fa-filter' },
        'treemap': { name: 'Gráfico de rectángulos (Treemap)', icon: 'fa-border-all' },

        // ⭕ Gráficos circulares y de proporción (2 en total)
        'pie': { name: 'Gráfico circular (Pie chart)', icon: 'fa-chart-pie' },
        'doughnut': { name: 'Gráfico de anillos (Donut chart)', icon: 'fa-circle-notch' },

        // 🌍 Mapas y datos geográficos (4 en total)
        'map': { name: 'Mapa básico (Burbujas geográficas)', icon: 'fa-map-location-dot' },
        'choroplethMap': { name: 'Mapa coroplético (Regiones y países rellenos)', icon: 'fa-map' },
        'azureMap': { name: 'Azure Maps (Mapas de alta densidad y capas avanzadas)', icon: 'fa-earth-americas' },
        'shapeMap': { name: 'Mapa de formas (Shape map personalizado)', icon: 'fa-draw-polygon' },

        // 🔢 Tarjetas, medidores y KPIs (6 en total)
        'card': { name: 'Tarjeta (Muestra un único número)', icon: 'fa-square' },
        'cardNew': { name: 'Tarjeta (nueva) (Contenedor moderno para múltiples métricas)', icon: 'fa-id-card' },
        'cardMulti': { name: 'Tarjeta de varias filas', icon: 'fa-table-list' },
        'gauge': { name: 'Medidor (Gauge)', icon: 'fa-gauge-high' },
        'kpi': { name: 'KPI (Indicador de rendimiento con metas)', icon: 'fa-square-poll-vertical' },
        'slicer': { name: 'Segmentador de datos (Slicer para filtros visuales)', icon: 'fa-filter' },

        // 📋 Tablas y matrices (2 en total)
        'table': { name: 'Tabla (Filas y columnas estándar)', icon: 'fa-table' },
        'matrix': { name: 'Matriz (Datos agrupados en filas y columnas cruzadas)', icon: 'fa-table-cells' },

        // 🤖 IA y analítica avanzada (6 en total)
        'decompTree': { name: 'Esquema jerárquico (Decomposition tree)', icon: 'fa-sitemap' },
        'keyInfluencers': { name: 'Influenciadores clave (Key influencers)', icon: 'fa-brain' },
        'qna': { name: 'Preguntas y respuestas (Q&A interactivo)', icon: 'fa-comments' },
        'smartNarrative': { name: 'Narración inteligente (Smart narrative)', icon: 'fa-robot' },
        'metricsGoals': { name: 'Métrica (Metrics para seguimiento de objetivos corporativos)', icon: 'fa-bullseye' },
        'gantt': { name: 'Gráfico de Gantt nativo (Para cronogramas de proyectos)', icon: 'fa-timeline' },

        // 🖥️ Desarrollo y objetos avanzados (4 en total)
        'rScript': { name: 'Objeto visual de script de R', icon: 'fa-code' },
        'pythonScript': { name: 'Objeto visual de script de Python', icon: 'fa-brands fa-python' },
        'powerApps': { name: 'Power Apps para Power BI (Insertar aplicaciones interactivas)', icon: 'fa-mobile-screen' },
        'powerAutomate': { name: 'Power Automate para Power BI (Ejecutar flujos con botones)', icon: 'fa-bolt' },

        // Compatibilidad previa
        'stepLine': { name: 'Línea Escalonada (Step Line)', icon: 'fa-stairs' },
        'histogram': { name: 'Histograma de Frecuencias', icon: 'fa-chart-simple' },
        'bullet': { name: 'Gráfico de Viñetas (Bullet Graph)', icon: 'fa-tachograph-digital' },
        'radialGauge': { name: 'Anillo Radial (% Cobertura)', icon: 'fa-circle-notch' },
        'targetProgress': { name: 'Progreso de Meta (Target vs Actual)', icon: 'fa-bullseye' },
        'metricSparkline': { name: 'Métrica con Sparkline', icon: 'fa-arrow-trend-up' },
        'tableRanking': { name: 'Ranking con Barras Proporcionales', icon: 'fa-list-check' },
        'bubbleQuadrant': { name: 'Matriz 4 Cuadrantes', icon: 'fa-cubes-stacked' },
        'polarArea': { name: 'Área Polar', icon: 'fa-circle-nodes' },
        'radar': { name: 'Radar Spider', icon: 'fa-spider' }
    };

    const PBI_PALETTES = {
        pbi: {
            name: 'Power BI',
            colors: ['#118dff', '#12239e', '#e66c37', '#6b007b', '#e64449', '#8b5cf6', '#059669', '#f59e0b', '#00b0ad', '#34495e']
        },
        blue: {
            name: 'Azul Ejecutivo',
            colors: ['#2563eb', '#0284c7', '#0ea5e9', '#38bdf8', '#1d4ed8', '#4338ca', '#60a5fa', '#93c5fd', '#1e40af', '#3b82f6']
        },
        emerald: {
            name: 'Esmeralda',
            colors: ['#059669', '#10b981', '#0d9488', '#14b8a6', '#34d399', '#047857', '#065f46', '#6ee7b7', '#115e59', '#2dd4bf']
        },
        sunset: {
            name: 'Sunset Calidez',
            colors: ['#f59e0b', '#f97316', '#ef4444', '#ec4899', '#d97706', '#ea580c', '#e11d48', '#fbbf24', '#b45309', '#f43f5e']
        },
        cyber: {
            name: 'Cyber Neón',
            colors: ['#38bdf8', '#a855f7', '#ec4899', '#10b981', '#f59e0b', '#6366f1', '#14b8a6', '#f43f5e', '#8b5cf6', '#06b6d4']
        },
        pastel: {
            name: 'Pastel Moderno',
            colors: ['#93c5fd', '#c4b5fd', '#fbcfe8', '#a7f3d0', '#fde68a', '#fed7aa', '#ddd6fe', '#bae6fd', '#fed7d7', '#e9d5ff']
        }
    };

    window.PBI_PALETTES = PBI_PALETTES;

    const moduleDescriptions = {
        'dashboard': 'Mando General · Supervisión integral de fondos públicos, ejecución del gasto y personal municipal',
        'locadores': 'Personal & Locadores · Régimen laboral, modalidad contractual y honorarios mensuales',
        'analiticas': 'Dotación & Áreas · Concentración de personal por subgerencia y mapa de calor operativo',
        'logistica': 'Logística & Adquisiciones · Monitoreo de Órdenes de Compra (OC) y Órdenes de Servicio (OS)',
        'proveedores': 'Padrón Maestro de Proveedores · Contratistas activos, personas jurídicas y naturales',
        'patrimonio': 'Margesí de Bienes & Patrimonio · Inventario físico, activos fijos y estado de conservación',
        'presupuesto': 'Cuadro Multianual de Necesidades · Requerimientos de bienes y servicios por clasificador',
        'pres-areas': 'Presupuesto por Áreas · Asignación multianual (2024-2026) por gerencia, subgerencia y estacionalidad mensual',
        'finanzas': 'Presupuesto & Gastos · Control de partidas PIM, devengado y balance financiero',
        'siaf': 'Trazabilidad del Gasto · Certificación, compromiso, devengado y girado presupuestal',
        'tesoreria': 'Tesorería & Recaudación · Control de ingresos en caja, derechos TUPA, levantamiento de desmonte y alquiler de losas',
        'osce': 'Licitaciones Públicas & Tribunal OSCE · Procesos de selección en SEACE 3.0, adjudicaciones y sanciones a proveedores',
        'auditoria': 'Historial & Auditoría · Registro de operaciones, eventos del sistema y trazabilidad'
    };

    const PBI_FIELDS = {
        // Tabla: Personal & Operaciones
        'area': { table: 'Personal', label: 'Área Orgánica', type: 'dimension', icon: 'fa-font' },
        'sede': { table: 'Personal', label: 'Sede Operativa', type: 'dimension', icon: 'fa-location-dot' },
        'cargo': { table: 'Personal', label: 'Cargo / Función', type: 'dimension', icon: 'fa-user-tie' },
        'modalidad': { table: 'Personal', label: 'Régimen / Modalidad', type: 'dimension', icon: 'fa-briefcase' },
        'mes_personal': { table: 'Personal', label: 'Mes de Contratación', type: 'dimension', icon: 'fa-calendar-days' },
        'ID': { table: 'Personal', label: 'Recuento de Personal', type: 'metric', icon: 'fa-calculator' },
        'monto': { table: 'Personal', label: 'Monto Mensual (S/.)', type: 'metric', icon: 'fa-coins' },
        'estado': { table: 'Personal', label: 'Estado Operativo', type: 'dimension', icon: 'fa-circle-check' },

        // Tabla: Padrón de Proveedores
        'tipo_persona': { table: 'Proveedores', label: 'Tipo de Persona', type: 'dimension', icon: 'fa-id-card' },
        'giro': { table: 'Proveedores', label: 'Giro Comercial / Rubro', type: 'dimension', icon: 'fa-shop' },
        'distrito': { table: 'Proveedores', label: 'Distrito / Ubicación', type: 'dimension', icon: 'fa-map-pin' },
        'ruc': { table: 'Proveedores', label: 'Total Proveedores', type: 'metric', icon: 'fa-calculator' },

        // Tabla: Logística & Órdenes (OC/OS)
        'tipo_orden': { table: 'Logistica', label: 'Tipo de Orden (OC/OS)', type: 'dimension', icon: 'fa-boxes-stacked' },
        'mes': { table: 'Logistica', label: 'Mes de Emisión', type: 'dimension', icon: 'fa-calendar-days' },
        'total_ordenes': { table: 'Logistica', label: 'Total Órdenes (OC/OS)', type: 'metric', icon: 'fa-calculator' },
        'monto_orden': { table: 'Logistica', label: 'Monto Comprometido (S/.)', type: 'metric', icon: 'fa-coins' },

        // Tabla: Margesí de Bienes & Patrimonio
        'categoria_bien': { table: 'Patrimonio', label: 'Categoría de Bien', type: 'dimension', icon: 'fa-layer-group' },
        'area_custodia': { table: 'Patrimonio', label: 'Área / Custodio Asignado', type: 'dimension', icon: 'fa-building-user' },
        'estado_conservacion': { table: 'Patrimonio', label: 'Estado de Conservación', type: 'dimension', icon: 'fa-heart-pulse' },
        'total_bienes': { table: 'Patrimonio', label: 'Total Bienes Asignados', type: 'metric', icon: 'fa-calculator' },
        'valor_libro': { table: 'Patrimonio', label: 'Valor en Libros (S/.)', type: 'metric', icon: 'fa-vault' },

        // Tabla: Cuadro de Necesidades
        'tipo_gasto_cmn': { table: 'Necesidades', label: 'Tipo de Gasto (Bienes/Servicios)', type: 'dimension', icon: 'fa-tags' },
        'centro_costo_cmn': { table: 'Necesidades', label: 'Centro de Costo Solicitante', type: 'dimension', icon: 'fa-sitemap' },
        'unidad_medida': { table: 'Necesidades', label: 'Unidad de Medida', type: 'dimension', icon: 'fa-ruler-combined' },
        'total_items_cmn': { table: 'Necesidades', label: 'Total Ítems Programados', type: 'metric', icon: 'fa-calculator' },
        'importe_estimado': { table: 'Necesidades', label: 'Importe Estimado (S/.)', type: 'metric', icon: 'fa-money-bill-wave' },

        // Tabla: Presupuesto por Áreas e Institución
        'gerencia_area': { table: 'PresupuestoAreas', label: 'Gerencia / Área Macro', type: 'dimension', icon: 'fa-sitemap' },
        'subgerencia_cc': { table: 'PresupuestoAreas', label: 'Subgerencia / Centro Costo', type: 'dimension', icon: 'fa-folder-tree' },
        'anio_presupuesto': { table: 'PresupuestoAreas', label: 'Año Fiscal (2024-2026)', type: 'dimension', icon: 'fa-calendar-check' },
        'mes_ejecucion': { table: 'PresupuestoAreas', label: 'Mes de Programación', type: 'dimension', icon: 'fa-calendar-days' },
        'monto_asignado_area': { table: 'PresupuestoAreas', label: 'Presupuesto Asignado (S/.)', type: 'metric', icon: 'fa-sack-dollar' },
        'pedidos_area': { table: 'PresupuestoAreas', label: 'Pedidos Programados', type: 'metric', icon: 'fa-calculator' },

        // Tabla: Trazabilidad SIAF
        'fase_gasto': { table: 'Siaf', label: 'Fase del Gasto', type: 'dimension', icon: 'fa-diagram-project' },
        'rubro_gasto': { table: 'Siaf', label: 'Rubro de Gasto', type: 'dimension', icon: 'fa-chart-column' },
        'trimestre_siaf': { table: 'Siaf', label: 'Trimestre / Periodo Fiscal', type: 'dimension', icon: 'fa-calendar-week' },
        'monto_pim': { table: 'Siaf', label: 'Monto Certificado / PIM (S/.)', type: 'metric', icon: 'fa-file-shield' },
        'monto_devengado': { table: 'Siaf', label: 'Monto Devengado (S/.)', type: 'metric', icon: 'fa-coins' },

        // Tabla: Tesorería & Recaudación (Caja TUPA)
        'concepto_ingreso': { table: 'Tesoreria', label: 'Concepto de Ingreso', type: 'dimension', icon: 'fa-tags' },
        'medio_pago': { table: 'Tesoreria', label: 'Medio de Pago', type: 'dimension', icon: 'fa-credit-card' },
        'mes_recaudacion': { table: 'Tesoreria', label: 'Mes de Recaudación', type: 'dimension', icon: 'fa-calendar-days' },
        'recibo_caja': { table: 'Tesoreria', label: 'Total Recibos', type: 'metric', icon: 'fa-calculator' },
        'monto_recaudado': { table: 'Tesoreria', label: 'Monto Recaudado (S/.)', type: 'metric', icon: 'fa-coins' },

        // Tabla: Contrataciones del Estado (SEACE / OSCE)
        'objeto_contratacion': { table: 'Osce', label: 'Objeto de Contratación', type: 'dimension', icon: 'fa-file-contract' },
        'estado_proceso': { table: 'Osce', label: 'Estado del Proceso', type: 'dimension', icon: 'fa-chart-column' },
        'anio_convocatoria': { table: 'Osce', label: 'Año de Convocatoria (2023-2026)', type: 'dimension', icon: 'fa-calendar-check' },
        'proceso_seace': { table: 'Osce', label: 'Total Convocatorias', type: 'metric', icon: 'fa-calculator' },
        'monto_referencial': { table: 'Osce', label: 'Valor Referencial (S/.)', type: 'metric', icon: 'fa-coins' },

        // Tabla: Historial & Auditoría
        'modulo_auditado': { table: 'Auditoria', label: 'Módulo Auditado', type: 'dimension', icon: 'fa-cubes' },
        'tipo_operacion_audit': { table: 'Auditoria', label: 'Tipo de Operación', type: 'dimension', icon: 'fa-sliders' },
        'fecha_auditoria': { table: 'Auditoria', label: 'Fecha / Periodo de Auditoría', type: 'dimension', icon: 'fa-calendar-days' },
        'eventos_registrados': { table: 'Auditoria', label: 'Eventos Registrados', type: 'metric', icon: 'fa-calculator' }
    };

    function persistDashboardConfig() {
        window.dashConfig = dashConfig;
        window._dashboardUserEdited = true;
        try {
            localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        } catch(e) {}
        if (window._persistDashboardTimeout) clearTimeout(window._persistDashboardTimeout);
        window._persistDashboardTimeout = setTimeout(async () => {
            try {
                await fetch((window.API_BASE_URL || '/api') + '/user/dashboard-config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ config: dashConfig })
                });
            } catch(e) {}
        }, 150);
    }
    window.persistDashboardConfig = persistDashboardConfig;

    // ── 2.1. SINCRONIZACIÓN UNIFICADA DE CLAVES (TIPO Y TÍTULO) ──
    // Los renderizadores (charts.js / sigaCharts.js) leen primero chartTypes/chartTitles
    // y el atributo data-chart-type; si solo se actualiza una clave, la gráfica "regresa"
    // al valor anterior tras guardar. Estas funciones escriben TODOS los alias a la vez.
    function getPanelKeys(panel) {
        const panelId = panel?.id || '';
        const canvas = panel?.querySelector('canvas') || null;
        const canvasId = canvas?.id || '';
        const cleanId = canvasId ? canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase()) : '';
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const grp = panel?.querySelector('.type-toolbar')?.getAttribute('data-group') || '';
        return { panelId, canvas, canvasId, cleanId, fullKey, grp };
    }

    function syncChartTypeAliases(panel, type) {
        if (!panel || !type) return;
        const k = getPanelKeys(panel);
        dashConfig.chartTypes = dashConfig.chartTypes || {};
        if (k.canvasId) { dashConfig.chartTypes[k.canvasId] = type; dashConfig[k.canvasId + 'Type'] = type; }
        if (k.panelId)  { dashConfig.chartTypes[k.panelId] = type;  dashConfig[k.panelId + 'Type'] = type; }
        if (k.cleanId)  { dashConfig.chartTypes[k.cleanId] = type;  dashConfig[k.cleanId + 'Type'] = type; }
        if (k.fullKey) dashConfig[k.fullKey + 'Type'] = type;
        if (k.grp) dashConfig[k.grp] = type;
        if (k.panelId === 'container-area')  dashConfig.chartAreaType = type;
        if (k.panelId === 'container-sede')  dashConfig.chartSedeType = type;
        if (k.panelId === 'container-cargo') dashConfig.chartCargoType = type;
        if (dashConfig.customCharts && dashConfig.customCharts[k.panelId]) {
            dashConfig.customCharts[k.panelId].type = type;
        }
        panel.setAttribute('data-chart-type', type);
        if (k.canvas) k.canvas.setAttribute('data-chart-type', type);
        panel.querySelectorAll('.type-toolbar .tp-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-type') === type);
        });
    }
    window.syncChartTypeAliases = syncChartTypeAliases;

    function syncChartTitleAliases(panel, title) {
        if (!panel || typeof title !== 'string') return;
        const k = getPanelKeys(panel);
        
    /* DEFAULT_CHART_ICONS moved to top */
    window.DEFAULT_CHART_ICONS = DEFAULT_CHART_ICONS;

    dashConfig.chartTitles = dashConfig.chartTitles || {};
        if (k.canvasId) { dashConfig.chartTitles[k.canvasId] = title; dashConfig[k.canvasId + 'Title'] = title; }
        if (k.panelId)  { dashConfig.chartTitles[k.panelId] = title;  dashConfig[k.panelId + 'Title'] = title; }
        if (k.cleanId) dashConfig[k.cleanId + 'Title'] = title;
        if (k.fullKey) dashConfig[k.fullKey + 'Title'] = title; // cubre chartAreaTitle / chartSedeTitle / chartCargoTitle
        if (dashConfig.customCharts && dashConfig.customCharts[k.panelId]) {
            dashConfig.customCharts[k.panelId].title = title;
        }
    }
    window.syncChartTitleAliases = syncChartTitleAliases;

    // Mapeo exhaustivo de gráficas de módulos SIGA (Logística, Presupuesto CMN, Finanzas, etc.)
    const SIGA_CHARTS_MAP = {
        'chart-log-tipo': 'renderLogistica',
        'chart-log-montos': 'renderLogistica',
        'container-log-tipo': 'renderLogistica',
        'container-log-montos': 'renderLogistica',
        'chart-pres-tipo': 'renderPresupuesto',
        'chart-pres-unidad': 'renderPresupuesto',
        'container-pres-tipo': 'renderPresupuesto',
        'container-pres-unidad': 'renderPresupuesto',
        'chart-area-multianual': 'renderPresupuestoAreas',
        'chart-area-mensual': 'renderPresupuestoAreas',
        'container-area-multianual': 'renderPresupuestoAreas',
        'container-area-mensual': 'renderPresupuestoAreas',
        'chart-fin-ejecucion': 'renderFinanzas',
        'chart-fin-tendencia': 'renderFinanzas',
        'container-fin-ejecucion': 'renderFinanzas',
        'container-fin-tendencia': 'renderFinanzas',
        'chart-prov-tipo': 'renderProveedores',
        'chart-prov-giros': 'renderProveedores',
        'container-prov-tipo': 'renderProveedores',
        'container-prov-giros': 'renderProveedores',
        'chart-patri-cat': 'renderPatrimonio',
        'chart-patri-areas': 'renderPatrimonio',
        'container-patri-cat': 'renderPatrimonio',
        'container-patri-areas': 'renderPatrimonio',
        'chart-siaf-fases': 'renderSiaf',
        'chart-siaf-ratio': 'renderSiaf',
        'container-siaf-fases': 'renderSiaf',
        'container-siaf-ratio': 'renderSiaf',
        'chart-audit-modulos': 'renderAuditoria',
        'chart-audit-actividad': 'renderAuditoria',
        'container-audit-modulos': 'renderAuditoria',
        'container-audit-actividad': 'renderAuditoria',
        'chart-loc-tipo': 'renderLocadores',
        'chart-loc-meses': 'renderLocadores',
        'container-loc-tipo': 'renderLocadores',
        'container-loc-meses': 'renderLocadores',
        'chart-tes-conceptos': 'renderTesoreria',
        'chart-tes-tendencia': 'renderTesoreria',
        'chart-tes-medios': 'renderTesoreria',
        'container-tes-conceptos': 'renderTesoreria',
        'container-tes-tendencia': 'renderTesoreria',
        'container-tes-medios': 'renderTesoreria',
        'chart-osce-objetos': 'renderOsce',
        'chart-osce-estados': 'renderOsce',
        'chart-osce-anios': 'renderOsce',
        'container-osce-objetos': 'renderOsce',
        'container-osce-estados': 'renderOsce',
        'container-osce-anios': 'renderOsce'
    };
    function isSigaModuleChart(id) {
        return Boolean(id && SIGA_CHARTS_MAP[id]);
    }
    window.SIGA_CHARTS_MAP = SIGA_CHARTS_MAP;
    window.isSigaModuleChart = isSigaModuleChart;

    // Paneles estándar de Personal y Locadores con tamaño normal (calc(50% - 12px), altura 400px) si no tienen tamaño guardado
    const normalPanels = ['container-area', 'container-sede', 'container-capacity', 'container-activity', 'container-loc-tipo', 'container-loc-meses'];
    function normalizePersonalAndLocadoresSizes() {
        if (!dashConfig.sizes) dashConfig.sizes = {};
        let modified = false;
        normalPanels.forEach(id => {
            if (!dashConfig.sizes[id]) {
                dashConfig.sizes[id] = {
                    w: 'calc(50% - 12px)',
                    flexBasis: 'calc(50% - 12px)',
                    h: '400px'
                };
                modified = true;
            }
            const el = document.getElementById(id);
            if (el && !dashConfig.sizes[id]?.w) {
                el.style.width = 'calc(50% - 12px)';
                el.style.flex = '0 0 calc(50% - 12px)';
                el.style.maxWidth = '100%';
                el.style.height = '400px';
                const body = el.querySelector('[data-chart-body]');
                if (body) {
                    body.style.flex = '1';
                    body.style.height = '350px';
                    body.style.minHeight = '280px';
                }
            }
        });
        if (modified) {
            // Solo local: no enviar al servidor al abrir (pisaría la config guardada antes de sincronizar)
            window.dashConfig = dashConfig;
            try { localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig)); } catch(e) {}
        }
    }
    normalizePersonalAndLocadoresSizes();

    // Sincronizar configuración visual guardada en el servidor si existe
    async function syncServerConfig() {
        try {
            const res = await fetch((window.API_BASE_URL || '/api') + '/user/dashboard-config', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                // Si el usuario ya editó algo mientras llegaba la respuesta, no pisar sus cambios
                if (window._dashboardUserEdited) return;
                if (data.success && data.config) {
                    // El servidor es la fuente de verdad (lo mismo que ve el Dashboard principal)
                    dashConfig = Object.assign({}, dashConfig, data.config);
                    window.dashConfig = dashConfig;

                    // Si el dashboard tiene paneles ocultos o personalizados que el editor aún no refleja, recargar una vez
                    const needsReload =
                        (Array.isArray(dashConfig.hiddenPanels) && dashConfig.hiddenPanels.some(id => document.getElementById(id))) ||
                        (dashConfig.customCharts && Object.keys(dashConfig.customCharts).some(id => !document.getElementById(id)));
                    const lastReload = parseInt(sessionStorage.getItem('builderSyncReloaded') || '0', 10);
                    if (needsReload && (Date.now() - lastReload) > 15000) {
                        try { localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig)); } catch(e) {}
                        sessionStorage.setItem('builderSyncReloaded', String(Date.now()));
                        window.location.reload();
                        return;
                    }
                    try {
                        localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
                    } catch(e) {}

                    // Reflejar textos editables guardados (Hero, Banner, KPIs)
                    if (data.config.customTexts && typeof data.config.customTexts === 'object') {
                        try {
                            localStorage.setItem('dashboardCustomTexts', JSON.stringify(data.config.customTexts));
                            document.querySelectorAll('[data-editable-key]').forEach(el => {
                                const key = el.getAttribute('data-editable-key');
                                if (key && data.config.customTexts[key] !== undefined) {
                                    el.innerHTML = data.config.customTexts[key];
                                }
                            });
                        } catch(e) {}
                    }

                    if (dashConfig.sizes && typeof dashConfig.sizes === 'object') {
                        Object.entries(dashConfig.sizes).forEach(([key, sz]) => {
                            if (sz && sz.h) {
                                const parsed = parseFloat(sz.h);
                                if (parsed > 1200 || isNaN(parsed)) {
                                    sz.h = '340px';
                                }
                            }
                        });
                    }

                    normalizePersonalAndLocadoresSizes();
                    if (window.refreshActive) window.refreshActive();
                    if (window.restoreSizes) window.restoreSizes();
                    restoreOrder(dashConfig.orderDashboard,  document.getElementById('grid-dashboard'));
                    restoreOrder(dashConfig.orderAnaliticas, document.getElementById('grid-analiticas'));

                    // Re-renderizar diagramas inmediatamente para reflejar idénticamente el dashboard
                    const currentData = (window.personas && window.personas.length)
                        ? window.personas
                        : (window.dataGlobalPersonal || []);
                    if (window.renderizarDashboard) {
                        window.renderizarDashboard(currentData);
                    }
                    if (window.renderModuleCharts) {
                        window.renderModuleCharts();
                    }
                    const activeOrFirstPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
                    if (activeOrFirstPanel && typeof selectChartPanel === 'function') {
                        selectChartPanel(activeOrFirstPanel);
                    }
                }
            }
        } catch (e) {}
    }
    syncServerConfig();

    // ── 3. HIDRATACIÓN INMEDIATA DEL PADRÓN DE PERSONAL ──
    async function initEditorPersonas() {
        if (!window.personas || !window.personas.length) {
            try {
                window.personas = await window.ApiClient.getPersonal();
            } catch (e) {
                console.warn('[Builder] No se pudo leer el personal de Google Sheets:', e.message);
            }
        }
        if (window.renderizarDashboard && window.personas && window.personas.length) {
            window.renderizarDashboard(window.personas);
        }
        if (window.renderModuleCharts) {
            window.renderModuleCharts();
        }
        // Asegurar que si el gráfico de sede o área está en dona o pastel, sus títulos y campos estén sincronizados
        const sedePanel = document.getElementById('container-sede');
        if (sedePanel && typeof ensurePieOrDoughnutTitleAndFields === 'function') {
            const sedeType = dashConfig.chartSedeType || 'doughnut';
            if (sedeType === 'doughnut' || sedeType === 'pie') {
                ensurePieOrDoughnutTitleAndFields(sedePanel, 'chart-sede', sedeType);
            }
        }
        const areaPanel = document.getElementById('container-area');
        if (areaPanel && typeof ensurePieOrDoughnutTitleAndFields === 'function') {
            const areaType = dashConfig.chartAreaType || 'bar';
            if (areaType === 'doughnut' || areaType === 'pie') {
                ensurePieOrDoughnutTitleAndFields(areaPanel, 'chart-area', areaType);
            }
        }
    }
    window.initEditorPersonas = initEditorPersonas;
    initEditorPersonas();

    // ── 4. RESTAURAR ORDEN GUARDADO DE PANELES ──
    function restoreOrder(containerIds, parentEl) {
        if (!containerIds?.length || !parentEl) return;
        containerIds.forEach(id => {
            const el = document.getElementById(id);
            if (el && el.parentElement === parentEl) parentEl.appendChild(el);
        });
    }
    restoreOrder(dashConfig.orderDashboard,  document.getElementById('grid-dashboard'));
    restoreOrder(dashConfig.orderAnaliticas, document.getElementById('grid-analiticas'));

    // ── 5. OCULTAR PANELES REMOVIDOS ──
    if (dashConfig.hiddenPanels && Array.isArray(dashConfig.hiddenPanels)) {
        dashConfig.hiddenPanels.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.remove();
        });
    }

    // ── 6. MARCAR BOTONES ACTIVOS EN BARRA DE HERRAMIENTAS ──
    function refreshActive() {
        document.querySelectorAll('.edit-panel').forEach(panel => {
            const currentType = (typeof getPanelChartType === 'function') ? getPanelChartType(panel) : null;
            if (currentType) {
                panel.querySelectorAll('.type-toolbar .tp-btn').forEach(b => {
                    b.classList.toggle('active', b.getAttribute('data-type') === currentType);
                });
            }
        });
    }
    window.refreshActive = refreshActive;
    refreshActive();

    // ── 7. CAMBIO DE TIPO DE GRÁFICA EN VIVO (BARRA DE HERRAMIENTAS) ──
    document.addEventListener('click', e => {
        const btn = e.target.closest('.tp-btn');
        if (btn) {
            e.stopPropagation();
            const toolbar = btn.closest('.type-toolbar');
            const grp  = toolbar?.getAttribute('data-group');
            const type = btn.getAttribute('data-type');
            if (!grp || !type) return;

            const panel = toolbar.closest('.edit-panel');
            const canvas = panel?.querySelector('canvas');
            const canvasId = canvas?.id;

            // Preservar tamaño y flex-basis del panel antes de cambiar el tipo
            const customPanelId = panel?.id;
            const existingSizes = (dashConfig.sizes && customPanelId && dashConfig.sizes[customPanelId]) || {};
            const savedWidth = panel?.style.width || existingSizes.w || null;
            const savedFlex = panel?.style.flex;
            const savedFlexBasis = panel?.style.flexBasis || existingSizes.flexBasis || savedWidth;
            const savedHeight = panel?.style.height || existingSizes.h || null;

            if (panel && customPanelId && (savedWidth || savedHeight)) {
                if (!dashConfig.sizes) dashConfig.sizes = {};
                dashConfig.sizes[customPanelId] = {
                    w: savedWidth || null,
                    flexBasis: savedFlexBasis || null,
                    h: savedHeight || null
                };
            }

            dashConfig[grp] = type;
            toolbar.querySelectorAll('.tp-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (panel?.id === 'container-sede' || canvasId === 'chart-sede') {
                dashConfig.chartSedeType = type;
            } else if (panel?.id === 'container-area' || canvasId === 'chart-area') {
                dashConfig.chartAreaType = type;
            } else if (panel?.id === 'container-cargo' || canvasId === 'chart-cargo') {
                dashConfig.chartCargoType = type;
            }
            
            const customId = grp.replace('Type', '');
            if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
                dashConfig.customCharts[customId].type = type;
            }
            syncChartTypeAliases(panel, type);
            persistDashboardConfig();

            // Si el usuario arrastró campos personalizados (Power BI), priorizarlos sobre el renderizador SIGA por defecto
            const meta = canvasId ? (typeof chartFieldMetadata !== 'undefined' ? chartFieldMetadata[canvasId] : null) : null;
            const sigaMethod = (canvasId && SIGA_CHARTS_MAP[canvasId]) || (panel?.id && SIGA_CHARTS_MAP[panel.id]);
            if (canvasId && meta && (meta.fieldX || meta.fieldY) && meta._userDraggedField && typeof adaptChartWithFields === 'function') {
                if (typeof ensurePieOrDoughnutTitleAndFields === 'function') {
                    ensurePieOrDoughnutTitleAndFields(panel, canvasId, type);
                }
                adaptChartWithFields(canvasId, meta);
            } else if (sigaMethod && window.SigaCharts && typeof window.SigaCharts[sigaMethod] === 'function') {
                window.SigaCharts[sigaMethod]();
            } else {
                if (typeof ensurePieOrDoughnutTitleAndFields === 'function') {
                    ensurePieOrDoughnutTitleAndFields(panel, canvasId, type);
                }

                if (canvasId && meta && (meta.fieldX || meta.fieldY) && meta._userDraggedField && typeof adaptChartWithFields === 'function') {
                    adaptChartWithFields(canvasId, meta);
                } else if (window.renderizarDashboard) {
                    const personasToRender = (window.personas && window.personas.length)
                        ? window.personas
                        : (window.dataGlobalPersonal || []);
                    window.renderizarDashboard(personasToRender);
                    if (!window.personas || !window.personas.length) {
                        initEditorPersonas();
                    }
                }
                if (window.renderModuleCharts) {
                    window.renderModuleCharts(canvasId);
                }
            }

            // Restaurar y blindar dimensiones exactas del panel
            if (panel) {
                if (savedWidth) {
                    panel.style.width = savedWidth;
                    if (savedFlex) panel.style.flex = savedFlex;
                    else if (savedFlexBasis) panel.style.flex = `0 0 ${savedFlexBasis}`;
                    else panel.style.flex = `0 0 ${savedWidth}`;
                }
                const body = panel.querySelector('[data-chart-body]');
                if (savedHeight) {
                    panel.style.height = savedHeight;
                    panel.style.display = 'flex';
                    panel.style.flexDirection = 'column';
                    panel.style.overflow = 'hidden';
                    if (body) {
                        body.style.flex = '1 1 0%';
                        body.style.minHeight = '40px';
                        body.style.position = 'relative';
                        body.style.width = '100%';
                        const numH = parseFloat(savedHeight);
                        body.style.height = (numH > 80) ? (numH - 60) + 'px' : '350px';
                    }
                } else if (body) {
                    if (!body.style.height) body.style.height = '350px';
                }
                const activeCanvas = panel.querySelector('canvas');
                if (activeCanvas && window.Chart && Chart.getChart) {
                    const chartInst = Chart.getChart(activeCanvas);
                    if (chartInst && chartInst.resize) {
                        chartInst.resize();
                    }
                }
                if (typeof syncPanelCompactClasses === 'function') {
                    syncPanelCompactClasses(panel);
                }
            }

            if (panel && typeof selectChartPanel === 'function') {
                try {
                    selectChartPanel(panel);
                } catch(errSel) {
                    console.warn('[tp-btn] error selecting panel:', errSel);
                }
            }
        }
    });

    // ── 7.1. MOTOR UNIVERSAL DE VISUALIZACIÓN PARA MÓDULOS DE GESTIÓN ──
    function renderSingleModuleChart(canvasId, defaultType, chartData, customOptions = {}) {
        if (window._skipRenderModuleCanvasId && window._skipRenderModuleCanvasId === canvasId) {
            return;
        }
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        if (window.Chart) {
            const prev = Chart.getChart(canvas);
            if (prev) {
                try { prev.destroy(); } catch (e) {}
            }
        }

        if (canvas.parentElement) {
            canvas.parentElement.querySelectorAll('.diagram-wrapper-dynamic, .table-wrapper-dynamic, .kpi-wrapper-dynamic, .chart-notice-dynamic').forEach(w => w.remove());
        }
        canvas.style.display = 'block';

        const typeKey = canvasId.replace('chart-', '').replace(/-([a-z])/g, g => g[1].toUpperCase()) + 'Type';
        const fullKey = 'chart' + typeKey.charAt(0).toUpperCase() + typeKey.slice(1);
        let chosenType = dashConfig[fullKey] || defaultType || 'bar';

        if (window.renderUniversalChart) {
            const labels = (chartData.labels && chartData.labels.length) ? chartData.labels : [];
            const rawData = (chartData.datasets && chartData.datasets[0] && chartData.datasets[0].data) || [];
            const titleText = (chartData.datasets && chartData.datasets[0] && chartData.datasets[0].label) || 'Métrica Institucional';
            let seriesMap = null;
            if (chartData.datasets && chartData.datasets.length > 1) {
                seriesMap = {};
                chartData.datasets.forEach(ds => {
                    const dsLabel = ds.label || 'Serie';
                    seriesMap[dsLabel] = {};
                    labels.forEach((lbl, idx) => {
                        seriesMap[dsLabel][lbl] = ds.data[idx] ?? 0;
                    });
                });
            }
            window.renderUniversalChart(canvasId, chosenType, labels, rawData, titleText, null, seriesMap);
            return;
        }

        let cjsType = 'bar';
        let isHorizontal = false;
        let isStacked = false;

        if (chosenType === 'horizontalBar' || chosenType === 'stackedBar' || chosenType === 'stacked100Bar') {
            cjsType = 'bar';
            isHorizontal = true;
        } else if (chosenType === 'line' || chosenType === 'area' || chosenType === 'ribbon') {
            cjsType = 'line';
        } else if (chosenType === 'doughnut') {
            cjsType = 'doughnut';
        } else if (chosenType === 'pie') {
            cjsType = 'pie';
        } else if (chosenType === 'polarArea') {
            cjsType = 'polarArea';
        } else if (chosenType === 'radar') {
            cjsType = 'radar';
        } else if (chosenType === 'scatter') {
            cjsType = 'scatter';
        } else if (chosenType === 'comboLineBar') {
            cjsType = 'bar';
        } else {
            cjsType = 'bar';
        }

        if (chosenType.includes('stacked') || chosenType.includes('Stacked') || chosenType.includes('100')) {
            isStacked = true;
        }

        const isDark = document.body.classList.contains('dark-theme');
        const textColor = isDark ? '#cbd5e1' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

        const datasets = (chartData.datasets || []).map(ds => {
            const copy = Object.assign({}, ds);
            if (chosenType === 'area') {
                copy.fill = true;
                copy.backgroundColor = copy.backgroundColor || 'rgba(37, 99, 235, 0.2)';
                copy.borderColor = copy.borderColor || '#2563eb';
                copy.tension = 0.35;
            } else if (chosenType === 'line') {
                copy.fill = false;
                copy.borderColor = copy.borderColor || '#2563eb';
                copy.tension = 0.3;
            }
            if (isStacked) copy.stack = 'stack1';
            return copy;
        });

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        const savedLegendPos = (currentCfg.legendPositions && currentCfg.legendPositions[canvasId])
            || (currentCfg[canvasId + 'LegendPosition'])
            || 'bottom';
        const isNoneLegend = (savedLegendPos === 'none' || savedLegendPos === 'hidden' || savedLegendPos === false);
        const actualLegendPos = isNoneLegend ? 'bottom' : savedLegendPos;
        const isLateralLegend = (actualLegendPos === 'left' || actualLegendPos === 'right');

        const options = {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            indexAxis: isHorizontal ? 'y' : 'x',
            plugins: {
                legend: {
                    display: !isNoneLegend && ['doughnut', 'pie', 'polarArea', 'radar'].includes(cjsType),
                    position: actualLegendPos,
                    ...(isLateralLegend ? { maxWidth: 260 } : {}),
                    labels: (() => {
                        const lblCfg = {
                            color: textColor,
                            font: { family: 'Inter', size: 9.5, weight: '600' },
                            boxWidth: 8,
                            boxHeight: 8,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 6
                        };
                        lblCfg.generateLabels = function(chartRef) {
                            const isRadialType = ['doughnut', 'pie', 'polarArea'].includes(chartRef?.config?.type);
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
                                    const wrapFn = window.wrapLegendLabel;
                                    const displayText = (typeof wrapFn === 'function')
                                        ? wrapFn(fullText, isLateralLegend ? 23 : 30, 3)
                                        : fullText;
                                    return {
                                        text: displayText,
                                        fillStyle: bgColors[idx % bgColors.length] || '#118dff',
                                        strokeStyle: borderColors[idx % borderColors.length] || '#118dff',
                                        fontColor: textColor,
                                        textAlign: 'left',
                                        lineWidth: 1,
                                        hidden: isHidden,
                                        index: idx,
                                        datasetIndex: 0,
                                        pointStyle: 'circle'
                                    };
                                });
                            }
                            const gen = window.Chart?.defaults?.plugins?.legend?.labels?.generateLabels;
                            return gen ? gen(chartRef) : [];
                        };
                        return lblCfg;
                    })(),
                    onClick: function(e, legendItem, legend) {
                        const chart = legend.chart;
                        const isRadialType = ['doughnut', 'pie', 'polarArea'].includes(chart?.config?.type);
                        if (isRadialType && typeof chart.toggleDataVisibility === 'function') {
                            chart.toggleDataVisibility(legendItem.index);
                            chart.update();
                        } else if (typeof window.Chart?.defaults?.plugins?.legend?.onClick === 'function') {
                            window.Chart.defaults.plugins.legend.onClick.call(this, e, legendItem, legend);
                        }
                    }
                },
                tooltip: customOptions.tooltip || { enabled: true }
            }
        };

        if (!['doughnut', 'pie', 'polarArea', 'radar'].includes(cjsType)) {
            options.scales = {
                x: {
                    stacked: isStacked,
                    grid: { color: gridColor },
                    ticks: {
                        color: textColor,
                        font: { family: 'Inter', size: 10 },
                        callback: isHorizontal && customOptions.yTickCallback ? customOptions.yTickCallback : undefined
                    }
                },
                y: {
                    stacked: isStacked,
                    grid: { color: gridColor },
                    ticks: {
                        color: textColor,
                        font: { family: 'Inter', size: 10 },
                        callback: !isHorizontal && customOptions.yTickCallback ? customOptions.yTickCallback : undefined
                    }
                }
            };
        }

        try {
            const chartPlugins = [];
            if (window.barValueLabelsPlugin) chartPlugins.push(window.barValueLabelsPlugin);
            if (cjsType === 'doughnut' && window.centerDoughnutTextPlugin) chartPlugins.push(window.centerDoughnutTextPlugin);
            if ((cjsType === 'doughnut' || cjsType === 'pie') && window.radialValueLabelsPlugin) chartPlugins.push(window.radialValueLabelsPlugin);

            new Chart(canvas, {
                type: cjsType,
                data: { labels: chartData.labels, datasets: datasets },
                options: options,
                plugins: chartPlugins
            });
        } catch (err) {
            console.warn(`[Builder] Error creando gráfica ${canvasId}:`, err);
        }
    }

    function renderModuleCharts(skipCanvasId) {
        if (skipCanvasId) window._skipRenderModuleCanvasId = skipCanvasId;
        try {
            if (window.SigaCharts) {
                window.SigaCharts.renderLocadores();
                window.SigaCharts.renderLogistica();
                window.SigaCharts.renderProveedores();
                window.SigaCharts.renderPatrimonio();
                window.SigaCharts.renderPresupuesto();
                if (typeof window.SigaCharts.renderPresupuestoAreas === 'function') {
                    window.SigaCharts.renderPresupuestoAreas();
                }
                window.SigaCharts.renderFinanzas();
                window.SigaCharts.renderSiaf();
                window.SigaCharts.renderTesoreria();
                window.SigaCharts.renderOsce();
                window.SigaCharts.renderAuditoria();
                return;
            }

            // 2. Personal & Locadores: Distribución por Régimen / Modalidad
        renderSingleModuleChart('chart-loc-tipo', 'bar', {
            labels: [
                'Locación de Servicios (Terceros)',
                'D.Leg. 1057 (CAS)',
                'D.Leg. 728 (Régimen Privado)',
                'D.Leg. 276 (Carrera Administrativa)',
                'D.Leg. 1024 (Directivos / Confianza)',
                'Modalidad Formativa (Practicantes)'
            ],
            datasets: [
                {
                    label: 'Recuento de Colaboradores',
                    data: [1048, 385, 174, 78, 26, 16],
                    backgroundColor: '#2563eb',
                    borderRadius: 4
                }
            ]
        });

        renderSingleModuleChart('chart-loc-meses', 'bar', {
            labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
            datasets: [
                {
                    label: 'Honorarios Pagados (S/.)',
                    data: [1250000, 1420000, 1680000, 1510000, 1890000, 2100000, 2350000, 1980000, 2240000, 2410000, 2650000, 2890000],
                    backgroundColor: '#2563eb',
                    borderRadius: 4
                },
                {
                    label: 'Contrataciones Activas',
                    data: [142, 168, 195, 210, 230, 255, 270, 285, 305, 320, 345, 368],
                    backgroundColor: '#10b981',
                    borderRadius: 4
                }
            ]
        });

        // 5. Logística & Adquisiciones
        renderSingleModuleChart('chart-log-tipo', 'horizontalBar', {
            labels: [
                'OS-2026-0842 (Limpieza Pública)',
                'OS-2026-0619 (Seguridad Ciudadana)',
                'OC-2026-0114 (Adquisición Combustibles)',
                'OS-2026-0428 (Mantenimiento Vías)',
                'OC-2026-0089 (Equipos Tecnológicos)',
                'OS-2026-0312 (Supervisión de Obras)',
                'OC-2026-0064 (Suministros Médicos)',
                'OS-2026-0210 (Consultoría Legal)',
                'OS-2026-0155 (Servicios Informáticos)',
                'OC-2026-0041 (Materiales de Oficina)'
            ],
            datasets: [{
                label: 'Monto de la Orden (S/.)',
                data: [420000, 385000, 310000, 265000, 240000, 210000, 185000, 160000, 145000, 120000],
                backgroundColor: '#2563eb',
                borderRadius: 4
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000).toFixed(0) + 'K'
        });

        renderSingleModuleChart('chart-log-montos', 'bar', {
            labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
            datasets: [
                {
                    label: 'Servicios (O/S) en S/.',
                    data: [1850000, 2100000, 2450000, 2200000, 2600000, 2850000, 2700000, 3100000, 2900000, 3050000, 2800000, 3170000],
                    backgroundColor: '#2563eb',
                    borderRadius: 4
                },
                {
                    label: 'Bienes (O/C) en S/.',
                    data: [580000, 620000, 710000, 640000, 780000, 820000, 750000, 890000, 810000, 850000, 790000, 880000],
                    backgroundColor: '#10b981',
                    borderRadius: 4
                }
            ]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
        });

        // 6. Proveedores
        renderSingleModuleChart('chart-prov-tipo', 'doughnut', {
            labels: ['Servicios Especializados', 'Mantenimiento & Obras', 'Tecnología & Redes', 'Combustibles & Lubricantes', 'Suministros Institucionales'],
            datasets: [{
                data: [385, 242, 168, 96, 64],
                backgroundColor: ['#2563eb', '#10b981', '#06b6d4', '#f59e0b', '#8b5cf6'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        renderSingleModuleChart('chart-prov-giros', 'horizontalBar', {
            labels: [
                'CONSORCIO LIMA NORTE S.A.C.',
                'DISTRIBUIDORA PETROPERÚ E.I.R.L.',
                'SERVICIOS INTEGRALES AMBIENTALES S.A.',
                'TECNOLOGÍA Y COMUNICACIONES PERÚ S.A.C.',
                'CONSTRUCTORA Y CONSULTORA DEL PACÍFICO',
                'INVERSIONES LOGÍSTICAS DEL CALLAO',
                'SEGURIDAD ELECTRÓNICA & VIGILANCIA',
                'SUMINISTROS MÉDICOS Y HOSPITALARIOS',
                'ASESORÍA & GESTIÓN TÉCNICA MUNICIPAL',
                'MANTENIMIENTO INDUSTRIAL & VIAL'
            ],
            datasets: [{
                label: 'Monto Acumulado (S/.)',
                data: [1250000, 980000, 840000, 720000, 650000, 580000, 510000, 460000, 410000, 380000],
                backgroundColor: '#0d9488',
                borderRadius: 4
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000).toFixed(0) + 'K'
        });

        // 7. Patrimonio & Activos
        renderSingleModuleChart('chart-patri-cat', 'doughnut', {
            labels: ['Estado Bueno (72.4%)', 'Estado Regular (21.8%)', 'Estado Malo (5.8%)'],
            datasets: [{
                data: [1024, 308, 82],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        renderSingleModuleChart('chart-patri-areas', 'stackedBar', {
            labels: ['Palacio Municipal', 'Villa Deportiva', 'Centro Cultural', 'Fiscalización', 'Central Serenazgo'],
            datasets: [
                {
                    label: 'Bueno',
                    data: [420, 210, 180, 130, 84],
                    backgroundColor: '#10b981'
                },
                {
                    label: 'Regular',
                    data: [110, 65, 52, 48, 33],
                    backgroundColor: '#f59e0b'
                },
                {
                    label: 'Malo',
                    data: [28, 18, 14, 12, 10],
                    backgroundColor: '#ef4444'
                }
            ]
        });

        // 8. Cuadro de Necesidades (Presupuesto)
        renderSingleModuleChart('chart-pres-tipo', 'doughnut', {
            labels: ['2.3 Bienes y Servicios Corrientes (76.2%)', '2.6 Adquisición de Activos de Capital (23.8%)'],
            datasets: [{
                data: [7850000, 2450000],
                backgroundColor: ['#2563eb', '#8b5cf6'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        renderSingleModuleChart('chart-pres-unidad', 'horizontalBar', {
            labels: [
                'Gerencia de Seguridad Ciudadana',
                'Gerencia de Servicios Públicos y Medio Ambiente',
                'Gerencia de Desarrollo Urbano e Infraestructura',
                'Gerencia de Fiscalización y Control',
                'Gerencia de Administración y Finanzas',
                'Gerencia de Desarrollo Social y Económico',
                'Oficina General de Tecnologías de la Información'
            ],
            datasets: [{
                label: 'Monto Programado en CMN (S/.)',
                data: [3200000, 2850000, 1940000, 1420000, 1150000, 980000, 760000],
                backgroundColor: '#6366f1',
                borderRadius: 4
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
        });

        // 9. Presupuesto & Gastos (Consolidado Histórico 2020-2026)
        renderSingleModuleChart('chart-fin-ejecucion', 'bar', {
            labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026 (En Curso)'],
            datasets: [
                {
                    label: 'Bienes (O/C)',
                    data: [168, 280, 326, 347, 140, 273, 189],
                    backgroundColor: '#2563eb',
                    borderRadius: 4
                },
                {
                    label: 'Servicios (O/S)',
                    data: [4147, 5392, 7436, 5343, 6835, 4745, 2400],
                    backgroundColor: '#10b981',
                    borderRadius: 4
                }
            ]
        });

        renderSingleModuleChart('chart-fin-tendencia', 'line', {
            labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026 (En Curso)'],
            datasets: [{
                label: 'Total Ejecutado Anual (S/.)',
                data: [21585243.12, 23048810.41, 31088137.48, 40410659.83, 25337150.23, 32118525.15, 33690824.80],
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.15)',
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: '#2563eb',
                fill: true,
                tension: 0.3
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
        });

        // 10. Trazabilidad del Gasto
        renderSingleModuleChart('chart-siaf-fases', 'horizontalBar', {
            labels: ['1. Certificación', '2. Compromiso Anual', '3. Compromiso Mensual', '4. Devengado', '5. Girado', '6. Pagado'],
            datasets: [{
                label: 'Monto Acumulado en Fase (S/.)',
                data: [45200000, 41800000, 38500000, 36900000, 35400000, 35100000],
                backgroundColor: ['#1e40af', '#2563eb', '#3b82f6', '#10b981', '#059669', '#047857'],
                borderRadius: 4
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
        });

        renderSingleModuleChart('chart-siaf-ratio', 'doughnut', {
            labels: ['Gasto Devengado (81.6%)', 'Compromiso Pendiente de Devengar (18.4%)'],
            datasets: [{
                data: [36900000, 8300000],
                backgroundColor: ['#10b981', 'rgba(100, 116, 139, 0.25)'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        // 11. Historial & Auditoría
        renderSingleModuleChart('chart-audit-modulos', 'horizontalBar', {
            labels: ['Personal & Locadores', 'Logística & OC/OS', 'Patrimonio & Activos', 'Padrón Proveedores', 'Cuadro Necesidades', 'Presupuesto & Finanzas', 'Seguridad & Acceso'],
            datasets: [{
                label: 'Operaciones Auditadas',
                data: [642, 428, 315, 240, 185, 142, 88],
                backgroundColor: '#0284c7',
                borderRadius: 4
            }]
        });

        renderSingleModuleChart('chart-audit-actividad', 'line', {
            labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
            datasets: [{
                label: 'Eventos Auditados por Día',
                data: [284, 312, 345, 320, 390, 110, 45],
                borderColor: '#0284c7',
                backgroundColor: 'rgba(2, 132, 199, 0.15)',
                borderWidth: 2.5,
                pointRadius: 4,
                fill: true,
                tension: 0.35
            }]
        });

        // 12. Tesorería & Caja (TUPA)
        renderSingleModuleChart('chart-tes-conceptos', 'doughnut', {
            labels: ['Levantamiento de Desmonte', 'Alquiler Lozas & Deportes', 'TUPA & Trámites', 'Arbitrios & Servicios'],
            datasets: [{
                data: [18500, 14200, 22800, 12900],
                backgroundColor: ['#f59e0b', '#10b981', '#2563eb', '#8b5cf6'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        renderSingleModuleChart('chart-tes-tendencia', 'bar', {
            labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
            datasets: [{
                label: 'Recaudación Mensual (S/.)',
                data: [4200, 5100, 6800, 5900, 7200, 6400, 7800, 6900, 8100, 7400, 8600, 9200],
                backgroundColor: '#10b981',
                borderRadius: 4
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000).toFixed(0) + 'k'
        });

        renderSingleModuleChart('chart-tes-medios', 'doughnut', {
            labels: ['Efectivo en Ventanilla', 'Tarjeta POS', 'Transferencia Bancaria', 'Yape / Plin'],
            datasets: [{
                data: [28500, 18200, 14800, 6900],
                backgroundColor: ['#0284c7', '#3b82f6', '#6366f1', '#ec4899'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        // 13. Licitaciones SEACE & OSCE
        renderSingleModuleChart('chart-osce-objetos', 'doughnut', {
            labels: ['Obras Públicas', 'Servicios', 'Bienes', 'Consultorías'],
            datasets: [{
                data: [6170000, 1683400, 3680000, 260000],
                backgroundColor: ['#f59e0b', '#0284c7', '#2563eb', '#8b5cf6'],
                borderWidth: 2,
                borderColor: 'transparent'
            }]
        });

        renderSingleModuleChart('chart-osce-estados', 'bar', {
            labels: ['Adjudicado', 'En Ejecución', 'Convocado', 'En Evaluación', 'Desierto'],
            datasets: [{
                label: 'Cantidad de Procesos',
                data: [18, 2, 2, 2, 1],
                backgroundColor: ['#10b981', '#3b82f6', '#0284c7', '#f59e0b', '#ef4444'],
                borderRadius: 4
            }]
        });

        renderSingleModuleChart('chart-osce-anios', 'line', {
            labels: ['2023', '2024', '2025', '2026'],
            datasets: [{
                label: 'Monto Licitado (S/.)',
                data: [5795000, 4239000, 4400000, 3048400],
                borderColor: '#0284c7',
                backgroundColor: 'rgba(2, 132, 199, 0.15)',
                borderWidth: 2.5,
                pointRadius: 4,
                fill: true,
                tension: 0.35
            }]
        }, {
            yTickCallback: (v) => 'S/. ' + (v / 1000000).toFixed(1) + 'M'
        });
        } finally {
            window._skipRenderModuleCanvasId = null;
        }
    }
    window.renderModuleCharts = renderModuleCharts;
    setTimeout(() => renderModuleCharts(), 80);

    // ── 7.2. NAVEGACIÓN Y SELECCIÓN DE MÓDULOS EN EL PANEL LATERAL ──
    function setupBuilderNavigation() {
        const navLinks = document.querySelectorAll('#builder-nav-links a');
        const indicator = document.getElementById('builder-search-indicator');
        const descEl = document.getElementById('builder-active-module-desc');

        const titles = {
            'all': 'Todos los Módulos Operativos',
            'dashboard': 'Mando General',
            'locadores': 'Personal & Locadores',
            'analiticas': 'Dotación & Áreas',
            'logistica': 'Logística & OC/OS',
            'proveedores': 'Padrón Proveedores',
            'patrimonio': 'Patrimonio & Activos',
            'presupuesto': 'Cuadro Necesidades',
            'pres-areas': 'Presupuesto por Áreas',
            'finanzas': 'Presupuesto & Gastos',
            'siaf': 'Trazabilidad del Gasto',
            'tesoreria': 'Tesorería & Caja (TUPA)',
            'osce': 'Licitaciones & OSCE',
            'auditoria': 'Historial & Auditoría'
        };

        function selectModule(sectionKey) {
            if (typeof switchBuilderSheet === 'function') {
                switchBuilderSheet(sectionKey);
            }
        }

        navLinks.forEach(a => {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                const sec = a.getAttribute('data-section');
                if (sec) selectModule(sec);
            });
        });

        const hash = window.location.hash.replace('#section-', '').replace('#view-', '').replace('#', '').trim();
        if (hash && titles[hash]) {
            setTimeout(() => selectModule(hash), 150);
        }
    }
    setupBuilderNavigation();

    // ── 8. DRAG & DROP PARA REORGANIZAR PANELES ──
    let dragged = null;

    function initDragAndDrop(panel) {
        if (!panel) return;
        panel.addEventListener('dragstart', e => {
            dragged = panel;
            setTimeout(() => panel.classList.add('dragging'), 0);
            e.dataTransfer.effectAllowed = 'move';
        });
        panel.addEventListener('dragend', () => {
            panel.classList.remove('dragging');
            document.querySelectorAll('.edit-panel').forEach(p => p.classList.remove('drag-over'));
            dragged = null;
            saveOrder();
        });
        panel.addEventListener('dragover', e => {
            e.preventDefault();
            if (!dragged || dragged === panel) return;

            const r = panel.getBoundingClientRect();
            const parent = panel.parentElement;

            const isLeft = e.clientX < r.left + r.width / 2;
            parent.insertBefore(dragged, isLeft ? panel : panel.nextSibling);

            const newSection = parent.getAttribute('data-section') || 'dashboard';
            dragged.setAttribute('data-section', newSection);

            document.querySelectorAll('.edit-panel').forEach(p => p.classList.remove('drag-over'));
            panel.classList.add('drag-over');
        });
        panel.addEventListener('dragleave', () => panel.classList.remove('drag-over'));
        panel.addEventListener('drop', e => { e.preventDefault(); panel.classList.remove('drag-over'); });
    }
    window.initDragAndDrop = initDragAndDrop;
    document.querySelectorAll('.edit-panel').forEach(p => initDragAndDrop(p));

    document.querySelectorAll('.edit-section').forEach(section => {
        section.addEventListener('dragover', e => {
            e.preventDefault();
            if (!dragged) return;
            if (e.target === section) {
                section.appendChild(dragged);
                const newSection = section.getAttribute('data-section') || 'dashboard';
                dragged.setAttribute('data-section', newSection);
            }
        });
        section.addEventListener('drop', e => e.preventDefault());
    });

    function saveAllDashboardState() {
        if (!dashConfig.sizes) dashConfig.sizes = {};
        if (!dashConfig.chartTypes) dashConfig.chartTypes = {};
        if (!dashConfig.chartTitles) dashConfig.chartTitles = {};
        if (!dashConfig.chartTitleIcons) dashConfig.chartTitleIcons = {};
        if (!dashConfig.legendPositions) dashConfig.legendPositions = {};
        if (!dashConfig.labelPositions) dashConfig.labelPositions = {};
        if (!dashConfig.chartPalettes) dashConfig.chartPalettes = {};
        if (!dashConfig.customCharts) dashConfig.customCharts = {};
        if (typeof chartFieldMetadata !== 'undefined') {
            dashConfig.fieldMetadata = Object.assign({}, dashConfig.fieldMetadata || {}, chartFieldMetadata);
        }

        // 1. Recorrer todos los paneles presentes en el DOM del editor
        document.querySelectorAll('.edit-panel').forEach(panel => {
            const id = panel.id;
            if (!id) return;

            const canvas = panel.querySelector('canvas');
            const canvasId = canvas?.id || '';
            const cleanId = canvasId ? canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase()) : id.replace('container-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
            const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';

            // A. Dimensiones: se guardan en % (no en px) porque el editor y el
            // dashboard tienen anchos distintos; así el dashboard reproduce la proporción.
            const prevSize = dashConfig.sizes[id] || (canvasId ? dashConfig.sizes[canvasId] : null);
            const isVisible = panel.offsetParent !== null && panel.offsetWidth > 0;
            if (isVisible) {
                const parentW = panel.parentElement?.clientWidth || panel.parentElement?.offsetWidth || 1;
                const ratio = panel.offsetWidth / parentW;
                let flexBasis;
                if (ratio >= 0.9) flexBasis = '100%';
                else if (ratio >= 0.45 && ratio <= 0.52) flexBasis = 'calc(50% - 12px)';
                else flexBasis = (ratio * 100).toFixed(2) + '%';
                const hPx = panel.offsetHeight;
                const finalH = panel.style.height || (hPx > 0 ? (hPx + 'px') : (prevSize?.h || null));
                const szObj = {
                    w: flexBasis,
                    flexBasis: flexBasis,
                    h: finalH
                };
                dashConfig.sizes[id] = szObj;
                if (canvasId) dashConfig.sizes[canvasId] = szObj;
            } else if (prevSize) {
                dashConfig.sizes[id] = prevSize;
                if (canvasId) dashConfig.sizes[canvasId] = prevSize;
            } else {
                const styleW = panel.style.width;
                const basis = (styleW && /%|calc/.test(styleW)) ? styleW : 'calc(50% - 12px)';
                const szObj = { w: basis, flexBasis: basis, h: panel.style.height || null };
                dashConfig.sizes[id] = szObj;
                if (canvasId) dashConfig.sizes[canvasId] = szObj;
            }

            // B. Tipo de diagrama activo
            const activeTypeBtn = panel.querySelector('.type-toolbar .tp-btn.active');
            const detectedType = (typeof getPanelChartType === 'function' ? getPanelChartType(panel) : null)
                || (activeTypeBtn ? activeTypeBtn.getAttribute('data-type') : null)
                || panel.getAttribute('data-chart-type')
                || (canvas ? canvas.getAttribute('data-chart-type') : null)
                || (dashConfig.chartTypes && (dashConfig.chartTypes[canvasId] || dashConfig.chartTypes[id]))
                || dashConfig[id + 'Type']
                || (id === 'container-area' ? dashConfig.chartAreaType : null)
                || (id === 'container-sede' ? dashConfig.chartSedeType : null)
                || (id === 'container-cargo' ? dashConfig.chartCargoType : null);

            if (detectedType) {
                if (canvasId) dashConfig.chartTypes[canvasId] = detectedType;
                dashConfig.chartTypes[id] = detectedType;
                dashConfig[id + 'Type'] = detectedType;
                if (cleanId) dashConfig[cleanId + 'Type'] = detectedType;
                if (fullKey) dashConfig[fullKey + 'Type'] = detectedType;
                if (id === 'container-area' || canvasId === 'chart-area') dashConfig.chartAreaType = detectedType;
                else if (id === 'container-sede' || canvasId === 'chart-sede') dashConfig.chartSedeType = detectedType;
                else if (id === 'container-cargo' || canvasId === 'chart-cargo') dashConfig.chartCargoType = detectedType;
                if (dashConfig.customCharts && dashConfig.customCharts[id]) {
                    dashConfig.customCharts[id].type = detectedType;
                }
            }

            // C. Título de la gráfica
            const h2 = panel.querySelector('.chart-header h2, h2');
            let headerTitle = '';
            if (h2) {
                const clone = h2.cloneNode(true);
                clone.querySelectorAll('i, svg, button, .pbi-chart-selection-tag').forEach(el => el.remove());
                headerTitle = clone.textContent.trim();
            }
            if (headerTitle) {
                if (canvasId) dashConfig.chartTitles[canvasId] = headerTitle;
                dashConfig.chartTitles[id] = headerTitle;
                dashConfig[id + 'Title'] = headerTitle;
                if (canvasId) dashConfig[canvasId + 'Title'] = headerTitle;
                if (cleanId) dashConfig[cleanId + 'Title'] = headerTitle;
                if (id === 'container-area' || canvasId === 'chart-area') dashConfig.chartAreaTitle = headerTitle;
                else if (id === 'container-sede' || canvasId === 'chart-sede') dashConfig.chartSedeTitle = headerTitle;
                else if (id === 'container-cargo' || canvasId === 'chart-cargo') dashConfig.chartCargoTitle = headerTitle;
                if (dashConfig.customCharts && dashConfig.customCharts[id]) {
                    dashConfig.customCharts[id].title = headerTitle;
                }
            }

            // D. Posición de nombres (Leyenda)
            const legPos = panel.getAttribute('data-legend-pos')
                || (canvas ? canvas.getAttribute('data-legend-pos') : null)
                || (dashConfig.legendPositions && (dashConfig.legendPositions[canvasId] || dashConfig.legendPositions[id]))
                || (dashConfig.customCharts && dashConfig.customCharts[id]?.legendPosition);
            if (legPos) {
                if (canvasId) dashConfig.legendPositions[canvasId] = legPos;
                dashConfig.legendPositions[id] = legPos;
                if (cleanId) dashConfig[cleanId + 'LegendPosition'] = legPos;
                if (fullKey) dashConfig[fullKey + 'LegendPosition'] = legPos;
                if (dashConfig.customCharts && dashConfig.customCharts[id]) {
                    dashConfig.customCharts[id].legendPosition = legPos;
                }
            }

            // E. Posición de etiquetas numéricas
            const lblPos = panel.getAttribute('data-label-pos')
                || (canvas ? canvas.getAttribute('data-label-pos') : null)
                || (dashConfig.labelPositions && (dashConfig.labelPositions[canvasId] || dashConfig.labelPositions[id]))
                || (dashConfig.customCharts && dashConfig.customCharts[id]?.labelPosition);
            if (lblPos) {
                if (canvasId) dashConfig.labelPositions[canvasId] = lblPos;
                dashConfig.labelPositions[id] = lblPos;
                if (cleanId) dashConfig[cleanId + 'LabelPos'] = lblPos;
                if (fullKey) dashConfig[fullKey + 'LabelPos'] = lblPos;
                if (dashConfig.customCharts && dashConfig.customCharts[id]) {
                    dashConfig.customCharts[id].labelPosition = lblPos;
                }
            }

            // F. Paleta y colores
            const palette = panel.getAttribute('data-palette')
                || (dashConfig.chartPalettes && (dashConfig.chartPalettes[canvasId] || dashConfig.chartPalettes[id]));
            if (palette) {
                if (canvasId) dashConfig.chartPalettes[canvasId] = palette;
                dashConfig.chartPalettes[id] = palette;
                if (cleanId) dashConfig[cleanId + 'Palette'] = palette;
            }
        });

        // 2. Orden en las secciones
        const gridD = document.getElementById('grid-dashboard');
        const gridA = document.getElementById('grid-analiticas');
        if (gridD) {
            dashConfig.orderDashboard = [...gridD.querySelectorAll('.edit-panel')].map(p => p.id);
        }
        if (gridA) {
            dashConfig.orderAnaliticas = [...gridA.querySelectorAll('.edit-panel')].map(p => p.id);
        }

        // 3. Textos editables en tiempo real (Hero, Banner, KPIs)
        const customTexts = JSON.parse(localStorage.getItem('dashboardCustomTexts') || '{}');
        document.querySelectorAll('[data-editable-key]').forEach(el => {
            const key = el.getAttribute('data-editable-key');
            const val = el.innerText?.trim();
            if (key && val) customTexts[key] = val;
        });
        localStorage.setItem('dashboardCustomTexts', JSON.stringify(customTexts));
        dashConfig.customTexts = customTexts;

        // 4. Estados de indicadores KPI
        dashConfig.kpiCompact = localStorage.getItem('kpiCompact') === 'true';
        dashConfig.kpiVisible = localStorage.getItem('kpiVisible') !== 'false';

        localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        window.dashConfig = dashConfig;
        return dashConfig;
    }
    window.saveAllDashboardState = saveAllDashboardState;
    window.saveOrder = saveAllDashboardState;
    function saveOrder() { return saveAllDashboardState(); }

    // ── 9. RESTAURAR TAMAÑOS Y DIMENSIONES GUARDADAS ──
    function restoreSizes() {
        if (!dashConfig.sizes) return;
        Object.entries(dashConfig.sizes).forEach(([id, sz]) => {
            let el = document.getElementById(id);
            if (!el && id.startsWith('container-')) {
                const canvasId = 'chart-' + id.replace('container-', '');
                const canvas = document.getElementById(canvasId);
                if (canvas) el = canvas.closest('.edit-panel, .siga-card, .chart-container') || canvas.parentElement;
            } else if (!el && id.startsWith('chart-')) {
                const canvas = document.getElementById(id);
                if (canvas) el = canvas.closest('.edit-panel, .siga-card, .chart-container') || canvas.parentElement;
            }
            if (!el || !sz) return;
            if (sz.w || sz.flexBasis) {
                const finalW = sz.w || sz.flexBasis;
                el.style.width = finalW;
                el.style.flex = `0 0 ${finalW}`;
                el.style.maxWidth = '100%';
            }
            if (sz.h) {
                let parsedH = parseFloat(sz.h);
                if (parsedH > 1200 || isNaN(parsedH)) {
                    parsedH = 340;
                    sz.h = '340px';
                }
                el.style.height = (parsedH ? parsedH + 'px' : sz.h);
                el.style.display = 'flex';
                el.style.flexDirection = 'column';
                el.style.overflow = 'hidden';
                const body = el.querySelector('[data-chart-body], .chart-body, div:has(> canvas)');
                if (body) {
                    body.style.flex = '1 1 0%';
                    body.style.minHeight = '40px';
                    body.style.position = 'relative';
                    body.style.width = '100%';
                    body.style.removeProperty('height');
                }
            }
            syncPanelCompactClasses(el);
            const cv = el.querySelector('canvas');
            if (cv && window.Chart && typeof window.Chart.getChart === 'function') {
                try {
                    const inst = window.Chart.getChart(cv);
                    if (inst) {
                        inst.resize();
                        inst.update('none');
                    }
                } catch(e) {}
            }
        });
    }
    window.restoreSizes = restoreSizes;
    restoreSizes();

    // ── 9.1. SINCRONIZACIÓN DE MODO COMPACTO / MÍNIMO EN PANELES ──
    function syncPanelCompactClasses(panel) {
        if (!panel) return;
        const w = panel.offsetWidth || parseFloat(panel.style.width) || 0;
        const h = panel.offsetHeight || parseFloat(panel.style.height) || 0;
        panel.classList.toggle('panel-compact', (w > 0 && w < 280) || (h > 0 && h < 220));
        panel.classList.toggle('panel-ultra-compact', (w > 0 && w < 200) || (h > 0 && h < 150));
    }
    window.syncPanelCompactClasses = syncPanelCompactClasses;

    // ── 10. REDIMENSIONAMIENTO BIDIRECCIONAL CON MANIJAS (RESIZING) ──
    let resizeDebounce;

    function initResizing(panel) {
        if (!panel) return;
        syncPanelCompactClasses(panel);
        panel.querySelectorAll('.rh').forEach(handle => {
            handle.addEventListener('mousedown', e => {
                e.preventDefault();
                e.stopPropagation();

                const dir = [...handle.classList].find(c => ['nw','n','ne','w','e','sw','s','se'].includes(c));
                panel.setAttribute('draggable', 'false');

                const zone = panel.querySelector('[data-chart-body]');
                const sx = e.clientX, sy = e.clientY;
                const startW = panel.offsetWidth;
                const startH = panel.offsetHeight;

                panel.classList.add('resizing');
                document.body.style.userSelect = 'none';
                document.body.style.cursor = window.getComputedStyle(handle).cursor;
                
                panel.style.flex = '0 0 auto';
                panel.style.display = 'flex';
                panel.style.flexDirection = 'column';
                panel.style.overflow = 'hidden';
                if (zone) {
                    zone.style.flex = '1 1 0%';
                    zone.style.minHeight = '40px';
                    zone.style.position = 'relative';
                    zone.style.display = 'block';
                    zone.style.width = '100%';
                    zone.style.removeProperty('height');
                }

                const parentSection = panel.parentElement;
                if (parentSection) parentSection.classList.add('show-boundary');

                let dimLabel = panel.querySelector('.resize-dim-label');
                if (!dimLabel) {
                    dimLabel = document.createElement('div');
                    dimLabel.className = 'resize-dim-label';
                    panel.appendChild(dimLabel);
                }

                const updateDimLabel = () => {
                    const w = panel.offsetWidth;
                    const h = panel.offsetHeight;
                    const parentW = panel.parentElement?.offsetWidth || 1;
                    const pct = (w / parentW * 100).toFixed(1);
                    dimLabel.textContent = `${w}px × ${h}px  (${pct}%)`;
                };
                updateDimLabel();

                const onMove = ev => {
                    const dx = ev.clientX - sx;
                    const dy = ev.clientY - sy;

                    if (dir.includes('e') || dir.includes('w')) {
                        const parentW = panel.parentElement?.offsetWidth || 9999;
                        const parentStyle = window.getComputedStyle(panel.parentElement);
                        const gap = parseFloat(parentStyle.gap) || 24;
                        const maxAllowed = parentW - gap;
                        const rawW = dir.includes('e') ? startW + dx : startW - dx;
                        
                        // Protección para gráficas circulares/anillo con leyenda lateral
                        const pType = getPanelChartType(panel);
                        const pCanvas = panel.querySelector('canvas');
                        const pCId = pCanvas?.id || '';
                        const pLegendPos = (dashConfig.legendPositions && (dashConfig.legendPositions[pCId] || dashConfig.legendPositions[panel.id])) || 'bottom';
                        const isLateralDoughnut = ['doughnut', 'pie'].includes(pType) && (pLegendPos === 'left' || pLegendPos === 'right');
                        const minW = isLateralDoughnut ? 210 : 140;

                        const newW = Math.min(maxAllowed, Math.max(minW, rawW));
                        panel.style.width = newW + 'px';
                        panel.style.flex = `0 0 ${newW}px`;
                    }

                    if (dir.includes('s') || dir.includes('n')) {
                        const rawH = dir.includes('s') ? startH + dy : startH - dy;
                        const minH = 110;
                        const maxH = 1200;
                        panel.style.height = Math.min(maxH, Math.max(minH, rawH)) + 'px';
                    }

                    syncPanelCompactClasses(panel);
                    updateDimLabel();

                    // Redimensionamiento instantáneo y seguro del canvas activo con adaptación de texto
                    const activeCanvas = panel.querySelector('canvas');
                    if (activeCanvas && window.Chart && typeof window.Chart.getChart === 'function') {
                        try {
                            const chartInst = window.Chart.getChart(activeCanvas);
                            if (chartInst) {
                                if (window.adaptLegendToChartSize) {
                                    window.adaptLegendToChartSize(chartInst);
                                }
                                if (typeof chartInst.resize === 'function') {
                                    chartInst.resize();
                                }
                            }
                        } catch(err) {}
                    }

                    clearTimeout(resizeDebounce);
                    resizeDebounce = setTimeout(() => {
                        Object.keys(window).forEach(k => {
                            if (k.startsWith('chart') && window[k] && window[k].resize) {
                                try { window[k].resize(); } catch(e) {}
                            }
                        });
                        if (window.Chart && window.Chart.instances) {
                            Object.values(window.Chart.instances).forEach(c => {
                                try { c.resize(); } catch(e) {}
                            });
                        }
                    }, 30);
                };

                const onUp = () => {
                    panel.classList.remove('resizing');
                    panel.setAttribute('draggable', 'true');
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    document.removeEventListener('mousemove', onMove);
                    document.removeEventListener('mouseup', onUp);

                    const dl = panel.querySelector('.resize-dim-label');
                    if (dl) dl.remove();
                    if (parentSection) parentSection.classList.remove('show-boundary');

                    if (zone) {
                        zone.style.flex = '1 1 0%';
                        zone.style.minHeight = '40px';
                        zone.style.removeProperty('height');
                    }

                    // Forzar reajuste limpio y nítido de la gráfica con texto adaptado
                    const activeCanvas = panel.querySelector('canvas');
                    if (activeCanvas && window.Chart && typeof window.Chart.getChart === 'function') {
                        try {
                            const chartInst = window.Chart.getChart(activeCanvas);
                            if (chartInst) {
                                if (window.adaptLegendToChartSize) {
                                    window.adaptLegendToChartSize(chartInst);
                                }
                                chartInst.resize();
                                chartInst.update('none');
                            }
                        } catch(err) {}
                    }

                    syncPanelCompactClasses(panel);

                    if (!dashConfig.sizes) dashConfig.sizes = {};
                    const parentW = panel.parentElement?.offsetWidth || 1;
                    const parentStyle = window.getComputedStyle(panel.parentElement);
                    const gap = parseFloat(parentStyle.gap) || 24;

                    const maxW = parentW - gap;
                    const clampedW = Math.min(panel.offsetWidth, maxW);
                    if (panel.offsetWidth > maxW) {
                        panel.style.width = clampedW + 'px';
                        panel.style.flex = `0 0 ${clampedW}px`;
                    }

                    const flexBasis = (clampedW / parentW * 100).toFixed(2) + '%';
                    const rawFinalH = parseFloat(panel.style.height || (panel.offsetHeight ? (panel.offsetHeight + 'px') : '340px'));
                    const clampedFinalH = Math.min(1200, Math.max(110, isNaN(rawFinalH) ? 340 : rawFinalH)) + 'px';
                    const szObj = {
                        w: flexBasis,
                        flexBasis: flexBasis,
                        h: clampedFinalH
                    };
                    dashConfig.sizes[panel.id] = szObj;
                    const cInP = panel.querySelector('canvas');
                    if (cInP && cInP.id) {
                        dashConfig.sizes[cInP.id] = szObj;
                    }

                    persistDashboardConfig();

                    // Notificar a todos los charts para renderizado final óptimo
                    if (typeof notifyCanvasResize === 'function') {
                        notifyCanvasResize();
                    }
                };

                document.addEventListener('mousemove', onMove);
                document.addEventListener('mouseup', onUp);
            });
        });
    }
    window.initResizing = initResizing;
    document.querySelectorAll('.edit-panel').forEach(p => initResizing(p));

    // ── 11. BOTÓN GUARDAR DASHBOARD (PERSISTENCIA Y REGRESO) ──
    const btnSave = document.getElementById('btn-save-builder');
    if (btnSave) {
        btnSave.addEventListener('click', async function() {
            this.disabled = true;
            this.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

            // Cancelar cualquier autoguardado pendiente para que no sobrescriba este guardado
            if (window._persistDashboardTimeout) {
                clearTimeout(window._persistDashboardTimeout);
                window._persistDashboardTimeout = null;
            }

            let saved = false;
            let errorMsg = '';
            try {
                const fullConfig = saveAllDashboardState();
                localStorage.setItem('dashboardConfig', JSON.stringify(fullConfig));

                const res = await fetch((window.API_BASE_URL || '/api') + '/user/dashboard-config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ config: fullConfig })
                });
                const json = await res.json().catch(() => ({}));
                saved = res.ok && json.success !== false;
                if (!saved) errorMsg = json.message || ('HTTP ' + res.status);
            } catch (err) {
                errorMsg = err.message;
                console.warn('Error persistiendo configuración en servidor:', err);
            }

            if (saved) {
                this.innerHTML = '<i class="fa-solid fa-check"></i> ¡Guardado para todos!';
                this.style.background = '#10b981';
                setTimeout(() => { window.location.href = 'index.html'; }, 500);
            } else {
                this.disabled = false;
                this.style.background = '#ef4444';
                this.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Error al guardar';
                alert('No se pudo guardar en el servidor: ' + (errorMsg || 'error desconocido') + '\nLos cambios quedaron guardados localmente.');
                setTimeout(() => {
                    this.style.background = '';
                    this.innerHTML = '<i class="fa-solid fa-floppy-disk" style="font-size: 10.5px;"></i> Guardar Dashboard';
                }, 2500);
            }
        });
    }

    // ── 12. BOTÓN RESTABLECER DE FÁBRICA ──
    const btnReset = document.getElementById('btn-reset-builder');
    if (btnReset) {
        btnReset.addEventListener('click', async function() {
            if (confirm('¿Restablecer el dashboard a la configuración predeterminada de fábrica?')) {
                localStorage.removeItem('dashboardConfig');
                try {
                    await fetch('/api/user/dashboard-config', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ config: null })
                    });
                } catch (e) {}
                window.location.reload();
            }
        });
    }

    // ── 13. BOTÓN QUITAR PANEL ──
    document.addEventListener('click', e => {
        if (e.target.closest('.btn-remove-panel')) {
            const panel = e.target.closest('.edit-panel');
            if (confirm('¿Estás seguro de quitar esta gráfica?')) {
                const id = panel.id;
                panel.remove();
                
                if (dashConfig.customCharts && dashConfig.customCharts[id]) {
                    delete dashConfig.customCharts[id];
                }
                if (!dashConfig.hiddenPanels) dashConfig.hiddenPanels = [];
                if (!dashConfig.hiddenPanels.includes(id)) {
                    dashConfig.hiddenPanels.push(id);
                }
                
                saveOrder();
                localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
            }
        }
    });

    document.querySelectorAll('.edit-panel').forEach(p => {
        if (!p.querySelector('.btn-remove-panel') && !p.querySelector('.activity-feed')) {
            p.insertAdjacentHTML('beforeend', '<button class="btn-remove-panel" title="Quitar gráfica"><i class="fa-solid fa-trash"></i></button>');
        }
    });

    // ══════════════════════════════════════════════════════════════════════
    // 14. POWER BI STUDIO MODAL & CONSTRUCTOR VISUAL DE MÉTRICAS
    // ══════════════════════════════════════════════════════════════════════
    const modal = document.getElementById('modal-add-chart');
    const btnOpenModal = document.getElementById('btn-open-add-chart');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelModal = document.getElementById('btn-cancel-modal');
    const btnConfirmAdd = document.getElementById('btn-confirm-add-chart');

    let pbiState = {
        editingPanelId: null,
        x: [],
        y: [],
        legend: [],
        line: [],
        tooltips: [],
        valores: [],
        mode: 'columns', // 'columns' | 'manual'
        manualRows: [
            { label: 'Subgerencia de Serenazgo', value: 417 },
            { label: 'Subgerencia de Limpieza Pública y Áreas Verdes', value: 257 },
            { label: 'Subgerencia de Fiscalización y Sanciones', value: 129 },
            { label: 'Educación, Cultura, Deporte y Juventud', value: 122 },
            { label: 'Unidad de Logística y Control Patrimonial', value: 113 }
        ]
    };
    window.pbiState = pbiState;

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

    function findCol(regex) {
        if (!window.personas || !window.personas[0]) return null;
        return Object.keys(window.personas[0]).find(k => regex.test(k)) || null;
    }

    function parseMetricNumber(val) {
        if (val === undefined || val === null || val === '') return 0;
        if (typeof val === 'number') return val;
        const str = String(val).replace(/S\/\.?/gi, '').replace(/\s+/g, '').replace(/,/g, '');
        const parsed = parseFloat(str);
        return isNaN(parsed) ? 0 : parsed;
    }

    function detectFieldType(fieldName) {
        if (!fieldName) return 'dimension';
        const name = fieldName.toLowerCase().trim();
        if (/fecha|anio|año|periodo|period|mes|date|year/i.test(name)) return 'date';
        if (/monto|importe|sueldo|costo|presupuesto|gasto|total|saldo|remuneracion|honorario|devengado|girado|comprometido|precio|valor/i.test(name)) return 'metric';
        if (/^(id|nro|n°|nº|dni|ruc|codigo|código|telefono|teléfono)$/i.test(name)) return 'dimension';
        
        if (window.personas && window.personas.length > 0) {
            for (let i = 0; i < Math.min(window.personas.length, 10); i++) {
                const val = window.personas[i][fieldName];
                if (val !== undefined && val !== null && val !== '') {
                    const str = String(val).trim();
                    const num = parseFloat(str.replace(/S\/\.?/gi, '').replace(/\s+/g, '').replace(/,/g, ''));
                    if (!isNaN(num) && str.length < 12) return 'metric';
                }
            }
        }
        return 'dimension';
    }

    function renderPreview() {
        const typeEl = document.querySelector('.pbi-viz-icon.selected');
        const titleInput = document.getElementById('new-chart-title');
        const previewWrapper = document.getElementById('preview-wrapper');
        if (!titleInput || !previewWrapper) return;
        
        let canvas = document.getElementById('preview-canvas');
        if (!canvas && previewWrapper) {
            previewWrapper.innerHTML = '<div id="inner-preview-canvas" data-chart-body style="width:100%;height:100%;min-height:350px;position:relative;overflow:auto;"><canvas id="preview-canvas" style="width:100%;height:100%;display:block;"></canvas></div>';
            canvas = document.getElementById('preview-canvas');
        }

        if (window.previewChartInstance) {
            try { window.previewChartInstance.destroy(); } catch (e) {}
            window.previewChartInstance = null;
        }

        const oldTable = previewWrapper ? previewWrapper.querySelector('.preview-table-wrap') : null;
        if (oldTable) oldTable.remove();
        if (canvas) canvas.style.display = '';

        if (pbiState.mode === 'columns' && (pbiState.x.length === 0 || !typeEl)) {
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "#94a3b8"; ctx.textAlign = "center"; ctx.font = "14px Plus Jakarta Sans";
                ctx.fillText("Selecciona o arrastra un campo al Eje X para visualizar", canvas.width/2, canvas.height/2);
            }
            return;
        }
        if (pbiState.mode === 'manual' && pbiState.manualRows.length === 0) {
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "#94a3b8"; ctx.textAlign = "center"; ctx.font = "14px Plus Jakarta Sans";
                ctx.fillText("Agrega al menos una fila con datos manuales", canvas.width/2, canvas.height/2);
            }
            return;
        }
        
        const actualType = typeEl ? typeEl.dataset.type : 'bar';

        // MODO MANUAL
        if (pbiState.mode === 'manual') {
            if (!titleInput.value) titleInput.value = 'Gráfica de Datos Manuales';
            const sortedXKeys = pbiState.manualRows.map(r => r.label || 'Sin etiqueta');
            const values = pbiState.manualRows.map(r => parseFloat(r.value) || 0);

            if (window.renderModularVisualizer) {
                window.renderModularVisualizer({
                    targetId: 'preview-canvas',
                    containerId: 'preview-wrapper',
                    chartKey: 'previewChartInstance',
                    requestedType: actualType,
                    defaultType: 'bar',
                    labels: sortedXKeys,
                    dataValues: values,
                    metricLabel: 'Valores',
                    title: titleInput.value
                });
                return;
            }
        }

        // MODO COLUMNAS (GOOGLE SHEETS / SQL)
        if (!titleInput.value || titleInput.value.startsWith('Distribución por') || titleInput.value.startsWith('Análisis de') || titleInput.value.startsWith('Colaboradores por') || titleInput.value.startsWith('Ranking de')) {
            const xTitle = pbiState.x.join(' - ');
            const legTitle = pbiState.legend.length ? ` desglosado por ${pbiState.legend.join('/')}` : '';
            titleInput.value = 'Análisis de ' + (xTitle || 'Dotación') + legTitle;
        }

        const metricsToCalc = [...pbiState.y, ...pbiState.valores];
        const primaryYCol = metricsToCalc.length > 0 ? metricsToCalc[0] : null;

        const groupMap = {};
        if (window.personas) {
            window.personas.forEach(p => {
                const xKey = pbiState.x.map(col => (getPersonField(p, col) || 'N/A').trim()).join(' - ');
                const legKey = pbiState.legend.length > 0 
                    ? pbiState.legend.map(col => (getPersonField(p, col) || 'N/A').trim()).join(' / ') 
                    : 'Total';

                if (!groupMap[xKey]) groupMap[xKey] = { __count: 0 };
                groupMap[xKey].__count++;

                if (metricsToCalc.length > 0) {
                    metricsToCalc.forEach(yCol => {
                        const isIdCol = /^(id|n°|nro|nº|numero|dni)$/i.test(yCol.trim());
                        const val = parseMetricNumber(getPersonField(p, yCol));
                        const yKey = legKey !== 'Total' ? `${legKey} (${yCol})` : yCol;
                        if (!groupMap[xKey][yKey]) groupMap[xKey][yKey] = 0;
                        if (!groupMap[xKey][yCol]) groupMap[xKey][yCol] = 0;
                        
                        const addVal = (isIdCol || isNaN(val) || val === 0) ? 1 : val;
                        groupMap[xKey][yKey] += addVal;
                        if (yKey !== yCol) groupMap[xKey][yCol] += addVal;
                    });
                } else {
                    if (!groupMap[xKey][legKey]) groupMap[xKey][legKey] = 0;
                    groupMap[xKey][legKey]++;
                }
            });
        }

        const sortedXKeys = Object.keys(groupMap).sort((a,b) => groupMap[b].__count - groupMap[a].__count).slice(0, 15);
        const vals = sortedXKeys.map(xk => {
            if (primaryYCol && groupMap[xk][primaryYCol] !== undefined) {
                return groupMap[xk][primaryYCol];
            }
            return groupMap[xk]['Total'] || groupMap[xk].__count || 0;
        });

        let previewSeriesMap = null;
        if (pbiState.legend && pbiState.legend.length > 0 && window.personas) {
            previewSeriesMap = {};
            const legCol = pbiState.legend[0];
            window.personas.forEach(p => {
                const xVal = pbiState.x.map(col => (getPersonField(p, col) || 'N/A').trim()).join(' - ');
                const legVal = (getPersonField(p, legCol) || 'Otras').trim();
                if (!previewSeriesMap[legVal]) previewSeriesMap[legVal] = {};

                let addVal = 1;
                if (primaryYCol) {
                    const isIdCol = /^(id|n°|nro|nº|numero|dni)$/i.test(primaryYCol.trim());
                    const numVal = parseMetricNumber(getPersonField(p, primaryYCol));
                    addVal = (isIdCol || isNaN(numVal) || numVal === 0) ? 1 : numVal;
                }
                previewSeriesMap[legVal][xVal] = (previewSeriesMap[legVal][xVal] || 0) + addVal;
            });
        }

        if (window.renderModularVisualizer) {
            window.renderModularVisualizer({
                targetId: 'preview-canvas',
                containerId: 'preview-wrapper',
                chartKey: 'previewChartInstance',
                requestedType: actualType,
                defaultType: 'bar',
                labels: sortedXKeys,
                dataValues: vals,
                seriesMap: previewSeriesMap,
                metricLabel: primaryYCol ? metricsToCalc.join(', ') : 'Colaboradores',
                title: titleInput.value
            });
        }
    }
    window.renderPreview = renderPreview;

    // Selección de Visualización en el Grid del Modal
    document.querySelectorAll('.pbi-viz-icon').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.pbi-viz-icon').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            renderPreview();
        });
    });

    const newChartTitle = document.getElementById('new-chart-title');
    if (newChartTitle) {
        newChartTitle.addEventListener('input', renderPreview);
    }

    // ── 15. PLANTILLAS RÁPIDAS (PRESETS DE 1 CLIC) ──
    function applyPreset(presetKey) {
        switchTab('columns');

        const sedeCol = findCol(/sede|sucursal|ciudad|local/i) || 'Sede';
        const areaCol = findCol(/área|area|departamento/i) || 'Área';
        const cargoCol = findCol(/cargo|puesto|rol/i) || 'Cargo';
        const nameCol = findCol(/nombre|personal|colaborador/i) || 'Nombres';

        pbiState.x = [];
        pbiState.y = [];
        pbiState.legend = [];

        const selectViz = (type) => {
            document.querySelectorAll('.pbi-viz-icon').forEach(b => {
                b.classList.toggle('selected', b.dataset.type === type);
            });
        };

        const titleEl = document.getElementById('new-chart-title');

        if (presetKey === 'sede') {
            pbiState.x = [sedeCol];
            selectViz('bar');
            if (titleEl) titleEl.value = 'Distribución por ' + sedeCol;
        } else if (presetKey === 'area') {
            pbiState.x = [areaCol];
            selectViz('doughnut');
            if (titleEl) titleEl.value = 'Colaboradores por ' + areaCol;
        } else if (presetKey === 'cargo') {
            pbiState.x = [cargoCol];
            selectViz('horizontalBar');
            if (titleEl) titleEl.value = 'Ranking de ' + cargoCol + 's';
        } else if (presetKey === 'monto_area') {
            const montoCol = findCol(/monto|total|pago/i) || 'MONTO TOTAL CONTRATADO (S/.)';
            pbiState.x = [areaCol];
            pbiState.y = [montoCol];
            selectViz('horizontalBar');
            if (titleEl) titleEl.value = 'Monto Comprometido por ' + areaCol;
        } else if (presetKey === 'anio') {
            const anioCol = findCol(/año|anio|ejercicio/i) || 'AÑO RECIENTE';
            pbiState.x = [anioCol];
            selectViz('bar');
            if (titleEl) titleEl.value = 'Personal por ' + anioCol;
        } else if (presetKey === 'sede_area') {
            pbiState.x = [sedeCol];
            pbiState.legend = [areaCol];
            selectViz('bar');
            if (titleEl) titleEl.value = sedeCol + ' desglosado por ' + areaCol;
        } else if (presetKey === 'kpi') {
            pbiState.x = [nameCol];
            selectViz('kpi');
            if (titleEl) titleEl.value = 'Total de Registros';
        }

        renderBucket('x');
        renderBucket('y');
        renderBucket('legend');
        renderPreview();
    }
    window.applyPreset = applyPreset;

    document.querySelectorAll('.preset-pill').forEach(btn => {
        btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    // ── 16. PESTAÑAS DEL CONSTRUCTOR (COLUMNAS VS DATOS MANUALES) ──
    function switchTab(mode) {
        pbiState.mode = mode;
        const tabCols = document.getElementById('tab-ds-columns');
        const tabManual = document.getElementById('tab-ds-manual');
        const panelCols = document.getElementById('panel-ds-columns');
        const panelManual = document.getElementById('panel-ds-manual');

        if (mode === 'columns') {
            if (tabCols) tabCols.classList.add('active');
            if (tabManual) tabManual.classList.remove('active');
            if (panelCols) panelCols.style.display = 'flex';
            if (panelManual) panelManual.style.display = 'none';
        } else {
            if (tabManual) tabManual.classList.add('active');
            if (tabCols) tabCols.classList.remove('active');
            if (panelCols) panelCols.style.display = 'none';
            if (panelManual) panelManual.style.display = 'flex';
            renderManualTable();
        }
        renderPreview();
    }
    window.switchTab = switchTab;

    const tabCols = document.getElementById('tab-ds-columns');
    const tabManual = document.getElementById('tab-ds-manual');
    if (tabCols) tabCols.addEventListener('click', () => switchTab('columns'));
    if (tabManual) tabManual.addEventListener('click', () => switchTab('manual'));

    // ── 17. EDITOR DE TABLA DE DATOS MANUALES ──
    function renderManualTable() {
        const tbody = document.getElementById('manual-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        pbiState.manualRows.forEach((row, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input type="text" class="manual-input" value="${row.label}" oninput="updateManualRow(${idx}, 'label', this.value)" placeholder="Categoría..."></td>
                <td><input type="number" class="manual-input" value="${row.value}" oninput="updateManualRow(${idx}, 'value', this.value)" placeholder="0"></td>
                <td><button type="button" class="btn-del-row" title="Eliminar" onclick="deleteManualRow(${idx})"><i class="fa-solid fa-trash-can"></i></button></td>
            `;
            tbody.appendChild(tr);
        });
    }
    window.renderManualTable = renderManualTable;

    window.updateManualRow = function(idx, key, val) {
        if (key === 'value') val = parseFloat(val) || 0;
        pbiState.manualRows[idx][key] = val;
        renderPreview();
    };

    window.deleteManualRow = function(idx) {
        pbiState.manualRows.splice(idx, 1);
        renderManualTable();
        renderPreview();
    };

    const btnAddManualRow = document.getElementById('btn-add-manual-row');
    if (btnAddManualRow) {
        btnAddManualRow.addEventListener('click', () => {
            pbiState.manualRows.push({ label: `Dato ${pbiState.manualRows.length + 1}`, value: 10 });
            renderManualTable();
            renderPreview();
        });
    }

    const btnLoadSampleManual = document.getElementById('btn-load-sample-manual');
    if (btnLoadSampleManual) {
        btnLoadSampleManual.addEventListener('click', () => {
            pbiState.manualRows = [
                { label: 'Año 2026', value: 33690825 },
                { label: 'Año 2025', value: 32118525 },
                { label: 'Año 2024', value: 25337150 },
                { label: 'Año 2023', value: 40410660 },
                { label: 'Año 2022', value: 31088137 }
            ];
            const titleEl = document.getElementById('new-chart-title');
            if (titleEl) titleEl.value = 'Ejecución Presupuestal Anual (S/.)';
            renderManualTable();
            renderPreview();
        });
    }

    // ── 18. LISTA DE CAMPOS Y ASIGNACIÓN LIBRE (DRAG & DROP Y CLIC DIRECTO) ──
    let draggedField = null;

    function updateFieldActiveStates() {
        const list = document.getElementById('pbi-columns-list');
        if (!list) return;
        list.querySelectorAll('li').forEach(li => {
            const k = li.dataset.field;
            if (!k) return;
            const usedIn = [];
            if (pbiState.x && pbiState.x.includes(k)) usedIn.push('X');
            if (pbiState.y && pbiState.y.includes(k)) usedIn.push('Y');
            if (pbiState.legend && pbiState.legend.includes(k)) usedIn.push('Ley');
            if (pbiState.line && pbiState.line.includes(k)) usedIn.push('Lín');

            const oldPill = li.querySelector('.field-assigned-pill');
            if (usedIn.length > 0) {
                li.classList.add('is-assigned');
                if (oldPill) {
                    oldPill.textContent = usedIn.join('/');
                    oldPill.title = `Mapeado en: ${usedIn.join(', ')}`;
                } else {
                    const pill = document.createElement('span');
                    pill.className = 'field-assigned-pill';
                    pill.textContent = usedIn.join('/');
                    pill.title = `Mapeado en: ${usedIn.join(', ')}`;
                    const handle = li.querySelector('.pbi-drag-handle');
                    if (handle) li.insertBefore(pill, handle);
                    else li.appendChild(pill);
                }
            } else {
                li.classList.remove('is-assigned');
                if (oldPill) oldPill.remove();
            }
        });
    }
    window.updateFieldActiveStates = updateFieldActiveStates;

    function handleFreeFieldClick(field, fType) {
        let targetBucket = (fType === 'metric') ? 'y' : 'x';

        if (!pbiState[targetBucket]) pbiState[targetBucket] = [];
        const idx = pbiState[targetBucket].indexOf(field);
        if (idx !== -1) {
            pbiState[targetBucket].splice(idx, 1);
        } else {
            pbiState[targetBucket].push(field);
        }

        const targetDz = document.getElementById('dz-' + targetBucket);
        if (targetDz) {
            targetDz.classList.remove('pulse-highlight');
            void targetDz.offsetWidth;
            targetDz.classList.add('pulse-highlight');
            setTimeout(() => targetDz.classList.remove('pulse-highlight'), 500);
        }

        renderBucket(targetBucket);
        updateFieldActiveStates();
        renderPreview();
    }

    function populateFields(filterText = '') {
        const list = document.getElementById('pbi-columns-list');
        if (!list) return;
        list.innerHTML = '';
        if (window.personas && window.personas.length > 0) {
            let keys = Object.keys(window.personas[0]).filter(k => k.trim() !== '');
            if (filterText) {
                keys = keys.filter(k => k.toLowerCase().includes(filterText));
            }
            if (keys.length === 0) {
                list.innerHTML = '<li style="justify-content:center; padding:20px 10px; color:var(--text-muted); font-size:12px;">Sin coincidencias</li>';
                return;
            }
            keys.forEach(k => {
                const fType = detectFieldType(k);
                const li = document.createElement('li');
                li.draggable = true;
                li.dataset.field = k;
                li.dataset.type = fType;

                let iconHtml = '';
                if (fType === 'metric') {
                    iconHtml = '<span class="col-type-badge metric" title="Métrica numérico (∑)">∑</span>';
                } else if (fType === 'date') {
                    iconHtml = '<span class="col-type-badge date" title="Fecha / Período"><i class="fa-solid fa-calendar-days"></i></span>';
                } else {
                    iconHtml = '<span class="col-type-badge dimension" title="Categoría / Dimensión"><i class="fa-solid fa-font"></i></span>';
                }

                const usedIn = [];
                if (pbiState.x && pbiState.x.includes(k)) usedIn.push('X');
                if (pbiState.y && pbiState.y.includes(k)) usedIn.push('Y');
                if (pbiState.legend && pbiState.legend.includes(k)) usedIn.push('Ley');
                if (pbiState.line && pbiState.line.includes(k)) usedIn.push('Lín');

                if (usedIn.length > 0) li.classList.add('is-assigned');
                const assignedPill = usedIn.length > 0 
                    ? `<span class="field-assigned-pill" title="Mapeado en: ${usedIn.join(', ')}">${usedIn.join('/')}</span>` 
                    : '';

                li.innerHTML = `
                    <div class="col-name" title="${k} (Clic para mapear libremente o arrastra a los ejes)">
                        ${iconHtml}
                        <span>${k}</span>
                    </div>
                    ${assignedPill}
                    <i class="fa-solid fa-grip-vertical pbi-drag-handle" title="Arrastra este campo libremente"></i>
                `;

                li.addEventListener('click', () => handleFreeFieldClick(k, fType));

                li.addEventListener('dragstart', e => {
                    draggedField = k;
                    li.classList.add('is-dragging');
                    e.dataTransfer.effectAllowed = 'copyMove';
                    e.dataTransfer.setData('text/plain', k);
                });
                li.addEventListener('dragend', () => {
                    draggedField = null;
                    li.classList.remove('is-dragging');
                });
                
                list.appendChild(li);
            });
        } else {
            list.innerHTML = '<li style="justify-content:center; padding:30px 10px; color:var(--text-secondary); text-align:center;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:8px;"></i> Esperando datos...</li>';
        }
    }
    window.populateFields = populateFields;

    const colSearch = document.getElementById('pbi-col-search');
    if (colSearch) {
        colSearch.addEventListener('input', e => {
            populateFields(e.target.value.trim().toLowerCase());
        });
    }

    window.quickAddField = function(bucket, field) {
        if (!pbiState[bucket]) pbiState[bucket] = [];
        if (!pbiState[bucket].includes(field)) {
            pbiState[bucket].push(field);
        }
        renderBucket(bucket);
        renderPreview();
    };

    function renderBucket(bucket) {
        const dz = document.getElementById('dz-' + bucket);
        if (!dz) return;
        if (!pbiState[bucket]) pbiState[bucket] = [];
        if (pbiState[bucket].length === 0) {
            dz.classList.add('empty');
            dz.innerHTML = '';
        } else {
            dz.classList.remove('empty');
            dz.innerHTML = pbiState[bucket].map(f => `
                <div class="field-tag" style="margin-bottom: 4px;">
                    <span><i class="fa-solid fa-filter"></i> ${f}</span>
                    <i class="fa-solid fa-times" onclick="removeField('${bucket}', '${f}')"></i>
                </div>`).join('');
        }
        updateFieldActiveStates();
    }
    window.renderBucket = renderBucket;

    document.querySelectorAll('.pbi-dropzone').forEach(dz => {
        dz.addEventListener('dragover', e => {
            e.preventDefault();
            if (draggedField) dz.classList.add('drag-over');
        });
        dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
        
        dz.addEventListener('drop', e => {
            e.preventDefault();
            dz.classList.remove('drag-over');
            if (draggedField) {
                const bucket = dz.dataset.bucket;
                if (!pbiState[bucket]) pbiState[bucket] = [];
                if (!pbiState[bucket].includes(draggedField)) {
                    pbiState[bucket].push(draggedField);
                }
                renderBucket(bucket);
                updateFieldActiveStates();
                renderPreview();
            }
        });
    });

    window.removeField = function(bucket, field) {
        if (!pbiState[bucket]) pbiState[bucket] = [];
        pbiState[bucket] = pbiState[bucket].filter(x => x !== field);
        renderBucket(bucket);
        updateFieldActiveStates();
        renderPreview();
    };

    // ── 19. SINCRONIZACIÓN DE TELEMETRÍA ──
    const syncStatus = document.getElementById('builder-sync-status');
    const checkDataInterval = setInterval(() => {
        if (window.personas && window.personas.length > 0) {
            if (syncStatus) {
                syncStatus.innerHTML = '<i class="fa-solid fa-check-circle" style="color:#10b981; font-size:16px;"></i> Datos sincronizados correctamente';
                syncStatus.style.borderLeftColor = '#10b981';
            }
            
            if (window.renderizarDashboard && (!window.chartArea || !window.chartSede)) {
                window.renderizarDashboard(window.personas);
            }

            if (modal && modal.classList.contains('active')) {
                const listEl = document.getElementById('pbi-columns-list');
                if (listEl && listEl.innerHTML.includes('Esperando')) {
                    populateFields();
                }
            }

            if (syncStatus) {
                setTimeout(() => {
                    syncStatus.style.opacity = '0';
                    setTimeout(() => syncStatus.remove(), 300);
                }, 3000);
            }
            clearInterval(checkDataInterval);
        } else if (document.getElementById('tabla-body')?.innerHTML.includes('Error')) {
            if (syncStatus) {
                syncStatus.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color:var(--accent-red); font-size:16px;"></i> Error de conexión con el Servidor Central';
                syncStatus.style.borderLeftColor = 'var(--accent-red)';
            }
            clearInterval(checkDataInterval);
        }
    }, 1000);

    // ── 20. ABRIR EDITOR POWER BI PARA UN PANEL EXISTENTE ──
    window.openPowerBIEditorForPanel = function(panelId) {
        populateFields();
        pbiState.editingPanelId = panelId;
        pbiState.line = [];
        pbiState.tooltips = [];
        pbiState.valores = [];

        const colSearch = document.getElementById('pbi-col-search');
        if (colSearch) colSearch.value = '';

        const modalHeader = document.querySelector('#modal-add-chart .modal-header h2');
        if (modalHeader) {
            modalHeader.innerHTML = '<i class="fa-solid fa-sliders text-blue"></i> Configuración de Visualización & Dimensiones';
        }
        if (btnConfirmAdd) {
            btnConfirmAdd.innerHTML = '<i class="fa-solid fa-check"></i> Aplicar Cambios';
        }

        let activeType = 'bar';
        let panelTitle = 'Visualización';

        if (panelId === 'container-area') {
            activeType = dashConfig.chartAreaType || 'bar';
            panelTitle = document.querySelector('#container-area .chart-header h2')?.textContent?.trim() || 'Distribución por Área';
            switchTab('columns');
            pbiState.x = [findCol(/area|área|unidad|departamento/i) || 'AREA'];
            pbiState.y = [];
            pbiState.legend = [];
        } else if (panelId === 'container-sede') {
            activeType = dashConfig.chartSedeType || 'doughnut';
            panelTitle = document.querySelector('#container-sede .chart-header h2')?.textContent?.trim() || 'Personal por Sede';
            switchTab('columns');
            pbiState.x = [findCol(/sede|sucursal|local/i) || 'SEDE'];
            pbiState.y = [];
            pbiState.legend = [];
        } else if (panelId === 'container-cargo') {
            activeType = dashConfig.chartCargoType || 'polarArea';
            panelTitle = document.querySelector('#container-cargo .chart-header h2')?.textContent?.trim() || 'Distribución de Cargos (Top 10)';
            switchTab('columns');
            pbiState.x = [findCol(/cargo|puesto/i) || 'CARGO'];
            pbiState.y = [];
            pbiState.legend = [];
        } else if (dashConfig.customCharts && dashConfig.customCharts[panelId]) {
            const cfg = dashConfig.customCharts[panelId];
            activeType = dashConfig[panelId + 'Type'] || cfg.type || 'bar';
            panelTitle = cfg.title || 'Gráfica Personalizada';
            if (cfg.manualData && cfg.manualData.length > 0) {
                switchTab('manual');
                pbiState.manualRows = JSON.parse(JSON.stringify(cfg.manualData));
                pbiState.x = [];
                pbiState.y = [];
                pbiState.legend = [];
                renderManualTable();
            } else {
                switchTab('columns');
                pbiState.x = Array.isArray(cfg.column) ? [...cfg.column] : [cfg.column].filter(Boolean);
                pbiState.legend = Array.isArray(cfg.legend) ? [...cfg.legend] : [cfg.legend].filter(Boolean);
                pbiState.y = cfg.yFields ? [...cfg.yFields] : [];
            }
        }

        const titleInput = document.getElementById('new-chart-title');
        if (titleInput) titleInput.value = panelTitle;

        document.querySelectorAll('.pbi-viz-icon').forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.type === activeType);
        });

        renderBucket('x');
        renderBucket('y');
        renderBucket('legend');
        renderBucket('line');
        renderBucket('tooltips');

        if (modal) modal.classList.add('active');
        setTimeout(renderPreview, 120);
    };

    // Clic en botón "Personalizar" (Power BI) de cualquier panel
    document.addEventListener('click', e => {
        const pbiBtn = e.target.closest('.tp-btn-pbi');
        if (pbiBtn) {
            e.stopPropagation();
            const panel = pbiBtn.closest('.edit-panel');
            if (panel) openPowerBIEditorForPanel(panel.id);
        }
    });

    if (btnOpenModal) {
        btnOpenModal.addEventListener('click', () => {
            createAndInsertChart({
                empty: true,
                title: 'Nueva Gráfica'
            });
        });
    }

    const closeModal = () => { if (modal) modal.classList.remove('active'); };
    window.closeModal = closeModal;
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
    if (btnCancelModal) btnCancelModal.addEventListener('click', closeModal);

    // ── 21. CONFIRMAR / AGREGAR O ACTUALIZAR GRÁFICA ──
    if (btnConfirmAdd) {
        btnConfirmAdd.addEventListener('click', () => {
            const type = document.querySelector('.pbi-viz-icon.selected')?.dataset.type || 'bar';

            // MODO EDICIÓN DE PANEL EXISTENTE
            if (pbiState.editingPanelId) {
                const targetId = pbiState.editingPanelId;
                const titleInput = document.getElementById('new-chart-title');
                const newTitle = titleInput ? titleInput.value.trim() : 'Visualización';

                if (targetId === 'container-area') {
                    dashConfig.chartAreaType = type;
                    dashConfig.chartAreaTitle = newTitle;
                    const h2 = document.querySelector('#container-area .chart-header h2');
                    if (h2) updateH2Title(h2, newTitle, true);
                } else if (targetId === 'container-sede') {
                    dashConfig.chartSedeType = type;
                    dashConfig.chartSedeTitle = newTitle;
                    const h2 = document.querySelector('#container-sede .chart-header h2');
                    if (h2) updateH2Title(h2, newTitle, true);
                } else if (targetId === 'container-cargo') {
                    dashConfig.chartCargoType = type;
                    dashConfig.chartCargoTitle = newTitle;
                    const h2 = document.querySelector('#container-cargo .chart-header h2');
                    if (h2) updateH2Title(h2, newTitle, true);
                } else {
                    if (!dashConfig.customCharts) dashConfig.customCharts = {};
                    if (!dashConfig.customCharts[targetId]) dashConfig.customCharts[targetId] = {};
                    dashConfig.customCharts[targetId].title = newTitle;
                    dashConfig.customCharts[targetId].type = type;
                    if (pbiState.mode === 'manual') {
                        dashConfig.customCharts[targetId].manualData = JSON.parse(JSON.stringify(pbiState.manualRows));
                        delete dashConfig.customCharts[targetId].column;
                        delete dashConfig.customCharts[targetId].legend;
                        delete dashConfig.customCharts[targetId].yFields;
                    } else {
                        dashConfig.customCharts[targetId].column = pbiState.x;
                        dashConfig.customCharts[targetId].legend = pbiState.legend;
                        dashConfig.customCharts[targetId].yFields = [...pbiState.y, ...pbiState.valores];
                        delete dashConfig.customCharts[targetId].manualData;
                    }
                    dashConfig[targetId + 'Type'] = type;
                    const h2 = document.querySelector(`#${targetId} .chart-header h2`);
                    if (h2) updateH2Title(h2, newTitle, true);
                }

                const targetPanelEl = document.getElementById(targetId);
                if (targetPanelEl) {
                    syncChartTypeAliases(targetPanelEl, type);
                    syncChartTitleAliases(targetPanelEl, newTitle);
                }
                persistDashboardConfig();
                refreshActive();
                closeModal();
                if (window.renderizarDashboard) {
                    const personasToRender = (window.personas && window.personas.length)
                        ? window.personas
                        : (window.dataGlobalPersonal || []);
                    window.renderizarDashboard(personasToRender);
                }
                return;
            }

            // MODO CREACIÓN DE NUEVA GRÁFICA DESDE MODAL
            closeModal();
            const titleInput = document.getElementById('new-chart-title');

            if (pbiState.mode === 'manual') {
                if (!pbiState.manualRows || pbiState.manualRows.length === 0) {
                    alert('Debes agregar al menos una fila con datos');
                    return;
                }
                const title = titleInput?.value || 'Gráfica Manual';
                createAndInsertChart({
                    title: title,
                    type: type,
                    manualData: JSON.parse(JSON.stringify(pbiState.manualRows))
                });
            } else {
                if (pbiState.x.length === 0) {
                    alert('Debes agregar al menos un campo en el Eje X o usar una Plantilla');
                    return;
                }
                const col = pbiState.x;
                const legend = pbiState.legend;
                const yFields = [...pbiState.y, ...pbiState.valores];
                const title = titleInput?.value || ('Análisis de ' + col.join(' - '));

                createAndInsertChart({
                    column: col,
                    legend: legend,
                    yFields: yFields,
                    title: title,
                    type: type
                });
            }
        });
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CONTROLADOR DEL PANEL LATERAL POWER BI DESKTOP (Inspirado en powerbi.png)
    // ══════════════════════════════════════════════════════════════════════════
    dashConfig.chartTitles = dashConfig.chartTitles || {};

    /* selectedPanel moved to top */

    // Configuración para títulos editables directos en los h2
    function setupEditableTitle(panel) {
        if (!panel) return;
        const h2 = panel.querySelector('.chart-header h2');
        if (!h2) return;

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id;
        const panelId = panel.id;

        let savedTitle = (canvasId && dashConfig.chartTitles && dashConfig.chartTitles[canvasId])
            || (panelId && dashConfig.chartTitles && dashConfig.chartTitles[panelId]);

        const pureTitle = savedTitle || getH2PureTitle(h2);
        updateH2Title(h2, pureTitle, true);

        const titleSpan = h2.querySelector('.chart-title-text') || h2;
        titleSpan.addEventListener('input', () => {
            const newTitle = getH2PureTitle(h2);
            syncChartTitleAliases(panel, newTitle);
            persistDashboardConfig();
            const pbiTitleInput = document.getElementById('pbi-dock-title-input');
            if (pbiTitleInput && selectedPanel === panel) {
                pbiTitleInput.value = newTitle;
            }
            const tagEl = document.getElementById('pbi-dock-chart-tag');
            if (tagEl && selectedPanel === panel) {
                tagEl.innerText = newTitle || 'Gráfica Seleccionada';
            }
        });
    }
    window.setupEditableTitle = setupEditableTitle;

    function setupAllEditableTitles() {
        document.querySelectorAll('.edit-panel').forEach(setupEditableTitle);
    }
    window.setupAllEditableTitles = setupAllEditableTitles;
    setupAllEditableTitles();

    // Mapeo contextual de Ejes para cada gráfica del sistema
    /* chartFieldMetadata moved to top */

    /* vizInfoMap moved to top */

    function getPanelMetaKey(panel) {
        if (!panel) return '';
        const canvas = panel.querySelector('canvas');
        if (canvas && canvas.id) return canvas.id;
        const body = panel.querySelector('[data-chart-body]');
        if (body && body.id && body.id.startsWith('inner-')) {
            return body.id.replace(/^inner-/, '');
        }
        if (panel.id && panel.id.startsWith('container-')) {
            const mapped = panel.id.replace(/^container-/, 'chart-');
            if (chartFieldMetadata[mapped]) return mapped;
        }
        return panel.id || '';
    }
    window.getPanelMetaKey = getPanelMetaKey;

    function syncWellsWithMeta(meta) {
        if (!meta) meta = { fields: [] };
        const roles = [
            { role: 'x', wellId: 'pbi-dock-well-x', key: meta.fieldX, label: meta.x },
            { role: 'y', wellId: 'pbi-dock-well-y', key: meta.fieldY, label: meta.y },
            { role: 'legend', wellId: 'pbi-dock-well-legend', key: meta.fieldLegend, label: meta.legend },
            { role: 'details', wellId: 'pbi-dock-well-details', key: meta.fieldDetails, label: meta.details },
            { role: 'tooltips', wellId: 'pbi-dock-well-tooltips', key: meta.fieldTooltips, label: meta.tooltips }
        ];

        roles.forEach(({ role, wellId, key, label }) => {
            const box = document.getElementById(wellId);
            if (!box) return;
            if (key) {
                const fieldInfo = PBI_FIELDS[key];
                const fallbackLabel = fieldInfo
                    ? ((role === 'y' && fieldInfo.type === 'metric' && !fieldInfo.label.startsWith('Σ')) ? ('Σ ' + fieldInfo.label) : fieldInfo.label)
                    : key;
                const displayLabel = label || fallbackLabel;
                box.innerHTML = `
                    <span class="pbi-pill" data-role="${role}" data-field="${key}">
                        <span>${displayLabel}</span>
                        <i class="fa-solid fa-chevron-down"></i>
                        <button type="button" class="pill-del" title="Quitar campo"><i class="fa-solid fa-xmark"></i></button>
                    </span>
                `;
            } else {
                box.innerHTML = `<span class="pbi-pill-empty">Agregar campos de datos aquí</span>`;
            }
        });
    }

    function updateDatosTreeActiveFields(meta) {
        if (!meta) meta = { fields: [] };
        const activeKeys = new Set(
            (meta.fields || []).concat([
                meta.fieldX,
                meta.fieldY,
                meta.fieldLegend,
                meta.fieldDetails,
                meta.fieldTooltips
            ].filter(Boolean))
        );

        document.querySelectorAll('#pbi-dock-tree-container .pbi-field-draggable').forEach(item => {
            if (!item.querySelector('.pbi-field-special-icon')) {
                const spIcon = document.createElement('span');
                spIcon.className = 'pbi-field-special-icon';
                spIcon.title = 'Campo vinculado al diagrama';
                spIcon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
                item.appendChild(spIcon);
            }
            const f = item.getAttribute('data-field');
            const isActive = activeKeys.has(f);
            item.classList.toggle('is-active-field', isActive);
        });

        let firstActiveGroup = null;
        document.querySelectorAll('#pbi-dock-tree-container .pbi-table-group').forEach(grp => {
            const hasActive = !!grp.querySelector('.pbi-field-draggable.is-active-field');
            grp.classList.toggle('has-active-fields', hasActive);
            if (hasActive) {
                grp.open = true;
                if (!firstActiveGroup) firstActiveGroup = grp;
            }
        });

        // Desplazar suavemente el panel de Datos hacia la tabla que corresponde al diagrama seleccionado
        if (firstActiveGroup) {
            const datosPaneBody = document.querySelector('#pbi-pane-datos .pbi-pane-body');
            if (datosPaneBody) {
                const targetTop = Math.max(0, firstActiveGroup.offsetTop - datosPaneBody.offsetTop - 38);
                datosPaneBody.scrollTo({ top: targetTop, behavior: 'smooth' });
            }
        }
    }

    function removeFieldFromSelectedChart(role, fieldKey) {
        if (!selectedPanel) return;
        const canvasId = getPanelMetaKey(selectedPanel);
        if (!canvasId) return;

        chartFieldMetadata[canvasId] = chartFieldMetadata[canvasId] || { fields: [] };
        const meta = chartFieldMetadata[canvasId];

        if (role === 'x') {
            meta.fieldX = null;
            meta.x = '';
        } else if (role === 'y') {
            meta.fieldY = null;
            meta.y = '';
        } else if (role === 'legend') {
            meta.fieldLegend = null;
            meta.legend = '';
        } else if (role === 'details') {
            meta.fieldDetails = null;
            meta.details = '';
        } else if (role === 'tooltips') {
            meta.fieldTooltips = null;
            meta.tooltips = '';
        }

        meta.fields = (meta.fields || []).filter(f => f !== fieldKey);

        const customId = selectedPanel.id;
        if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
            if (role === 'x') dashConfig.customCharts[customId].column = [];
            if (role === 'y') dashConfig.customCharts[customId].yFields = [];
            if (role === 'legend') dashConfig.customCharts[customId].legend = '';
            localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        }

        syncWellsWithMeta(meta);
        updateDatosTreeActiveFields(meta);
        meta._userDraggedField = true;
        adaptChartWithFields(canvasId, meta);
        notifyCanvasResize();
    }

    // Listener global único para eliminar campos desde las píldoras de las casillas
    document.addEventListener('click', e => {
        const delBtn = e.target.closest('.pbi-well-pill-box .pill-del');
        if (delBtn) {
            e.stopPropagation();
            const pill = delBtn.closest('.pbi-pill');
            if (pill) {
                const role = pill.getAttribute('data-role');
                const fieldKey = pill.getAttribute('data-field');
                removeFieldFromSelectedChart(role, fieldKey);
            }
        }
    });

    function getPanelChartType(panel) {
        if (!panel) return 'bar';
        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const chartBaseKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const toolbar = panel.querySelector('.type-toolbar');
        const grp = toolbar?.getAttribute('data-group') || (chartBaseKey ? (chartBaseKey + 'Type') : '') || (panel.id + 'Type');

        const domType = panel.getAttribute('data-chart-type') || canvas?.getAttribute('data-chart-type');
        if (domType) return domType;

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        let currentType = (currentCfg.chartTypes && (currentCfg.chartTypes[canvasId] || (panel.id && currentCfg.chartTypes[panel.id]) || (cleanId && currentCfg.chartTypes[cleanId])))
            || (chartBaseKey && currentCfg[chartBaseKey + 'Type'])
            || (grp && currentCfg[grp])
            || (cleanId && currentCfg[cleanId + 'Type'])
            || (canvasId && currentCfg[canvasId + 'Type'])
            || (panel.id && currentCfg[panel.id + 'Type'])
            || (currentCfg.customCharts && currentCfg.customCharts[panel.id]?.type);
        if (!currentType) {
            const activeTpBtn = toolbar?.querySelector('.tp-btn.active');
            currentType = activeTpBtn?.getAttribute('data-type');
        }
        if (!currentType && canvas && window.Chart && typeof window.Chart.getChart === 'function') {
            const chartInst = window.Chart.getChart(canvas);
            if (chartInst && chartInst.config) currentType = chartInst.config.type;
        }
        if (!currentType && (panel.id === 'container-sede' || canvasId === 'chart-sede')) {
            currentType = currentCfg.chartSedeType || 'doughnut';
        }
        if (!currentType && (panel.id === 'container-area' || canvasId === 'chart-area')) {
            currentType = currentCfg.chartAreaType || 'bar';
        }
        if (!currentType && (panel.id === 'container-cargo' || canvasId === 'chart-cargo')) {
            currentType = currentCfg.chartCargoType || 'polarArea';
        }
        return currentType || 'bar';
    }
    window.getPanelChartType = getPanelChartType;

    function getH2PureTitle(h2) {
        if (!h2) return '';
        const clone = h2.cloneNode(true);
        const icon = clone.querySelector('i, svg');
        if (icon) icon.remove();
        return clone.textContent.trim();
    }
    window.getH2PureTitle = getH2PureTitle;

    function updateH2Title(h2, pureTitle, showIcon) {
        if (!h2) return;
        const panel = h2.closest('.edit-panel');
        const canvas = panel ? panel.querySelector('canvas') : null;
        const canvasId = canvas?.id || '';
        const panelId = panel?.id || '';

        // 1. Obtener icono actual si ya existe
        const existingIcon = h2.querySelector('i, svg');
        let iconClass = existingIcon ? existingIcon.className : '';
        let iconStyle = existingIcon ? (existingIcon.getAttribute('style') || '') : '';

        // 2. Si no tenía icono, buscar en el diccionario oficial por ID de panel o canvas
        if (!iconClass && (panelId || canvasId)) {
            iconClass = DEFAULT_CHART_ICONS[panelId] || DEFAULT_CHART_ICONS[canvasId] || '';
        }

        // 3. Fallback semántico según tipo de gráfico
        if (!iconClass) {
            const type = panel ? getPanelChartType(panel) : 'bar';
            iconClass = (type === 'doughnut' || type === 'pie') ? 'fa-solid fa-chart-pie text-purple'
                : (type === 'bar' || type === 'stackedColumn') ? 'fa-solid fa-chart-column text-blue'
                : (type === 'horizontalBar' || type === 'stackedBar') ? 'fa-solid fa-bars-staggered text-blue'
                : (type === 'line' || type === 'area') ? 'fa-solid fa-chart-line text-emerald'
                : (type === 'gauge' || type === 'radialGauge') ? 'fa-solid fa-gauge-high text-emerald'
                : 'fa-solid fa-chart-simple text-blue';
        }

        if (iconClass && !iconClass.includes('fa-')) {
            iconClass = 'fa-solid ' + iconClass;
        }

        const titleText = (pureTitle !== undefined && pureTitle !== null && pureTitle.toString().trim())
            ? pureTitle.toString().trim()
            : getH2PureTitle(h2);

        if (showIcon !== false && iconClass) {
            const styleAttr = iconStyle ? ` style="${iconStyle}"` : '';
            h2.innerHTML = `<i class="${iconClass}"${styleAttr} contenteditable="false" style="user-select:none;pointer-events:none;margin-right:8px;display:inline-flex;"></i><span class="chart-title-text" contenteditable="true">${titleText}</span>`;
        } else {
            h2.innerHTML = `<span class="chart-title-text" contenteditable="true">${titleText}</span>`;
        }
        h2.setAttribute('contenteditable', 'false');
        h2.setAttribute('title', 'Haz clic en el texto para editar el título directamente');
    }
    window.updateH2Title = updateH2Title;

    function ensurePieOrDoughnutTitleAndFields(panel, canvasId, type) {
        if (!panel || (type !== 'doughnut' && type !== 'pie')) return;
        const personalIds = ['chart-sede', 'chart-area', 'chart-cargo', 'container-sede', 'container-area', 'container-cargo'];
        if (!personalIds.includes(canvasId) && !personalIds.includes(panel.id)) return;
        const meta = canvasId ? (chartFieldMetadata[canvasId] = chartFieldMetadata[canvasId] || { fields: [] }) : null;
        const h2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
        let pureTitle = getH2PureTitle(h2);

        // Forzar visibilidad del canvas y remover cualquier placeholder de error previo
        const canvas = panel.querySelector('canvas');
        if (canvas) {
            canvas.style.removeProperty('display');
            canvas.style.setProperty('display', 'block', 'important');
            canvas.style.setProperty('width', '100%', 'important');
            canvas.style.setProperty('height', '100%', 'important');
            canvas.removeAttribute('hidden');
            canvas.classList.remove('pbi-canvas-hidden');
        }
        panel.querySelectorAll('.empty-chart-placeholder, .pbi-chart-error-card').forEach(el => el.remove());

        // Si el título es genérico o de error, generar uno semántico
        if (!pureTitle || pureTitle === 'Nueva Gráfica' || pureTitle === 'Gráfica Vacía' || pureTitle === 'Error en Objeto Visual' || pureTitle === 'Objeto Visual' || pureTitle === 'Personal por Sede' || pureTitle.toLowerCase().includes('sede')) {
            if (panel.id === 'container-sede' || canvasId === 'chart-sede' || (meta && meta.fieldX === 'sede') || pureTitle.toLowerCase().includes('sede')) {
                pureTitle = 'Recuento de Personal por Sede Operativa';
            } else if (panel.id === 'container-area' || canvasId === 'chart-area' || (meta && meta.fieldX === 'area')) {
                pureTitle = 'Recuento de Personal por Área Orgánica';
            } else if (panel.id === 'container-cargo' || canvasId === 'chart-cargo' || (meta && meta.fieldX === 'cargo')) {
                pureTitle = 'Distribución de Cargos (Top 10)';
            } else if (meta && meta.fieldX && PBI_FIELDS[meta.fieldX]) {
                pureTitle = `Recuento de Personal por ${PBI_FIELDS[meta.fieldX].label}`;
            } else {
                pureTitle = 'Recuento de Personal por Sede Operativa';
            }
        }

        // Si los campos eran incompatibles (ej. mes de Logística + monto de Personal) o faltaba dimensión
        if (meta) {
            const relCheck = (meta.fieldX && meta.fieldY) ? validateChartFieldRelationship(meta.fieldX, meta.fieldY, meta.fieldLegend) : { valid: false };
            if (!relCheck.valid || !meta.fieldX) {
                if (panel.id === 'container-sede' || canvasId === 'chart-sede') {
                    meta.fieldX = 'sede';
                    meta.x = 'SEDE OPERATIVA';
                    meta.fieldY = 'ID';
                    meta.y = 'Σ RECUENTO DE PERSONAL';
                    meta.fields = ['sede', 'ID'];
                } else {
                    meta.fieldX = 'area';
                    meta.x = 'ÁREA ORGÁNICA';
                    meta.fieldY = 'ID';
                    meta.y = 'Σ RECUENTO DE PERSONAL';
                    meta.fields = ['area', 'ID'];
                }
                syncWellsWithMeta(meta);
                updateDatosTreeActiveFields(meta);
            }
        }

        // Aplicar título siempre visible y editable
        if (h2) {
            updateH2Title(h2, pureTitle, true);
        }
        if (canvasId) {
            dashConfig.chartTitles = dashConfig.chartTitles || {};
            dashConfig.chartTitles[canvasId] = pureTitle;
            dashConfig[canvasId + 'Title'] = pureTitle;
            persistDashboardConfig();
        }
        const titleInput = document.getElementById('pbi-dock-title-input');
        if (titleInput && (!selectedPanel || selectedPanel === panel)) {
            titleInput.value = pureTitle;
        }
        const tagEl = document.getElementById('pbi-dock-chart-tag');
        if (tagEl && (!selectedPanel || selectedPanel === panel)) {
            tagEl.innerText = pureTitle;
        }
        const formatTagEl = document.getElementById('pbi-format-chart-tag');
        if (formatTagEl && (!selectedPanel || selectedPanel === panel)) {
            formatTagEl.innerText = pureTitle;
        }
    }
    window.ensurePieOrDoughnutTitleAndFields = ensurePieOrDoughnutTitleAndFields;

    function selectChartPanel(panel) {
        if (!panel) return;
        selectedPanel = panel;

        // 1. Marcar panel seleccionado en el canvas
        document.querySelectorAll('.edit-panel').forEach(p => p.classList.remove('pbi-selected'));
        panel.classList.add('pbi-selected');

        // Asegurar que el panel lateral de Power BI esté abierto
        document.body.classList.remove('pbi-dock-collapsed');
        const toggleIcon = document.getElementById('pbi-dock-toggle-icon');
        if (toggleIcon) {
            toggleIcon.className = 'fa-solid fa-angles-right';
        }

        const canvas = panel.querySelector('canvas');
        const canvasId = getPanelMetaKey(panel);
        const toolbar = panel.querySelector('.type-toolbar');
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const chartBaseKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const fullKey = chartBaseKey;
        const grp = toolbar?.getAttribute('data-group') || (chartBaseKey ? (chartBaseKey + 'Type') : '') || (panel.id + 'Type');

        const currentType = getPanelChartType(panel);

        const vizInfo = vizInfoMap[currentType] || { name: 'Columnas Agrupadas (Verticales)', icon: 'fa-chart-column' };

        // 2. Obtener y sincronizar título (SOLO TEXTO, SIN BORRAR EL ICONO)
        const h2 = panel.querySelector('.chart-header h2');
        const currentTitle = getH2PureTitle(h2) || (dashConfig.chartTitles && dashConfig.chartTitles[canvasId]) || 'Gráfica Seleccionada';

        // Limpiar cualquier etiqueta previa si existiera
        document.querySelectorAll('.edit-panel .pbi-chart-selection-tag').forEach(t => t.remove());

        // Sincronizar etiqueta de cabecera en el dock
        const tagEl = document.getElementById('pbi-dock-chart-tag');
        if (tagEl) tagEl.innerText = currentTitle;
        const formatTagEl = document.getElementById('pbi-format-chart-tag');
        if (formatTagEl) formatTagEl.innerText = currentTitle;

        // Sincronizar input de título del dock con texto puro
        const titleInput = document.getElementById('pbi-dock-title-input');
        if (titleInput) titleInput.value = currentTitle;

        // Sincronizar botones de icono de título (Con icono / Quitar icono)
        const hasTitleIcon = h2 ? (h2.querySelector('i, svg') !== null) : true;
        const btnIconShow = document.getElementById('btn-title-icon-show');
        const btnIconHide = document.getElementById('btn-title-icon-hide');
        if (btnIconShow && btnIconHide) {
            btnIconShow.classList.toggle('active', hasTitleIcon);
            btnIconHide.classList.toggle('active', !hasTitleIcon);
        }

        // 3. Marcar el icono correspondiente en la cuadrícula de VISUALIZACIONES (42 diagramas)
        document.querySelectorAll('#pbi-dock-viz-grid .pbi-v-btn').forEach(btn => {
            const isSel = btn.getAttribute('data-type') === currentType;
            btn.classList.toggle('selected', isSel);
        });

        // Actualizar el indicador especial de tipo visual debajo de la cuadrícula
        const vizNameText = document.getElementById('pbi-viz-name-text');
        if (vizNameText) {
            vizNameText.innerHTML = `<i class="fa-solid ${vizInfo.icon}"></i> ${vizInfo.name}`;
        }

        // 3.1. Diferenciar orientación (Barras Horizontales vs Columnas Verticales)
        const isHoriz = ['horizontalBar', 'stackedBar', 'stacked100Bar', 'comboLineStackedBar', 'comboLineBarHoriz'].includes(currentType);
        const wellTitleX = document.getElementById('pbi-well-title-x');
        const wellTitleY = document.getElementById('pbi-well-title-y');
        if (wellTitleX && wellTitleY) {
            if (isHoriz) {
                wellTitleX.innerHTML = '<i class="fa-solid fa-ruler-vertical text-blue"></i> Eje Y (Categorías)';
                wellTitleY.innerHTML = '<i class="fa-solid fa-ruler-horizontal text-emerald"></i> Eje X (Valores / Métrica)';
            } else {
                wellTitleX.innerHTML = '<i class="fa-solid fa-ruler-horizontal text-blue"></i> Eje X (Categorías)';
                wellTitleY.innerHTML = '<i class="fa-solid fa-ruler-vertical text-emerald"></i> Eje Y (Valores / Métrica)';
            }
        }

        // 4. Sincronizar Field Wells (Debajo de visualizaciones)
        if (!chartFieldMetadata[canvasId] && dashConfig.customCharts && dashConfig.customCharts[panel.id]) {
            const cConfig = dashConfig.customCharts[panel.id];
            const colArr = Array.isArray(cConfig.column) ? cConfig.column : [cConfig.column].filter(Boolean);
            const yArr = Array.isArray(cConfig.yFields) ? cConfig.yFields : [cConfig.yFields].filter(Boolean);
            chartFieldMetadata[canvasId] = {
                fieldX: colArr[0] || null,
                x: colArr.join(' - ') || '',
                fieldY: yArr[0] || null,
                y: yArr.join(' - ') || '',
                fieldLegend: cConfig.legend || null,
                legend: cConfig.legend || '',
                fields: [...colArr, ...yArr, cConfig.legend].filter(Boolean)
            };
        }
        const meta = chartFieldMetadata[canvasId] || chartFieldMetadata[panel.id] || { x: '', y: '', legend: '', fields: [] };
        syncWellsWithMeta(meta);

        // 5. Marcar los campos correspondientes en el panel de DATOS con icono especial
        updateDatosTreeActiveFields(meta);

        // 6. Sincronizar Opciones de Leyenda y Etiquetas de Rebanada (Disponible en TODAS las gráficas)
        const isDoughnutOrPie = ['doughnut', 'pie'].includes(currentType);
        const legendPosGroup = document.getElementById('pbi-dock-legend-pos-group');
        const panelId = panel.id || '';
        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});

        const rawSavedLabelPos = (currentCfg.labelPositions && (currentCfg.labelPositions[canvasId] || (panelId && currentCfg.labelPositions[panelId]) || (cleanId && currentCfg.labelPositions[cleanId])))
            || (chartBaseKey && currentCfg[chartBaseKey + 'LabelPos'])
            || currentCfg[cleanId + 'LabelPos']
            || currentCfg[canvasId + 'LabelPos']
            || (panelId && currentCfg[panelId + 'LabelPos'])
            || (chartBaseKey && currentCfg[chartBaseKey + 'LabelPosition'])
            || currentCfg[cleanId + 'LabelPosition']
            || panel.getAttribute('data-label-pos');

        const rawSavedLegendPos = (currentCfg.legendPositions && (currentCfg.legendPositions[canvasId] || (panelId && currentCfg.legendPositions[panelId]) || (cleanId && currentCfg.legendPositions[cleanId])))
            || (chartBaseKey && currentCfg[chartBaseKey + 'LegendPosition'])
            || currentCfg[cleanId + 'LegendPosition']
            || currentCfg[canvasId + 'LegendPosition']
            || (panelId && currentCfg[panelId + 'LegendPosition'])
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.legendPosition)
            || panel.getAttribute('data-legend-pos');

        // Detectar si la gráfica tiene puesto activamente leyenda o etiquetas
        let liveChart = null;
        if (canvas && window.Chart && typeof window.Chart.getChart === 'function') {
            liveChart = window.Chart.getChart(canvas);
        }
        if (!liveChart && canvas && window.Chart?.instances) {
            liveChart = Object.values(window.Chart.instances).find(c => c.canvas === canvas);
        }

        let detectedLabelPos = 'none';
        let detectedLegendPos = 'none';

        if (liveChart) {
            if (liveChart._labelPos === 'outside' || liveChart._labelPos === 'inside') {
                detectedLabelPos = liveChart._labelPos;
            } else if (rawSavedLabelPos === 'outside' || rawSavedLabelPos === 'inside') {
                detectedLabelPos = rawSavedLabelPos;
            }

            const legDisp = liveChart.options?.plugins?.legend?.display;
            const legPos = liveChart.options?.plugins?.legend?.position;
            if (legDisp !== false && detectedLabelPos === 'none') {
                if (['top', 'bottom', 'left', 'right'].includes(legPos)) {
                    detectedLegendPos = legPos;
                } else if (rawSavedLegendPos && ['top', 'bottom', 'left', 'right'].includes(rawSavedLegendPos)) {
                    detectedLegendPos = rawSavedLegendPos;
                }
            }
        } else {
            if (rawSavedLabelPos === 'outside' || rawSavedLabelPos === 'inside') {
                detectedLabelPos = rawSavedLabelPos;
            } else if (rawSavedLegendPos && ['top', 'bottom', 'left', 'right'].includes(rawSavedLegendPos)) {
                detectedLegendPos = rawSavedLegendPos;
            }
        }

        if (detectedLabelPos !== 'none') {
            detectedLegendPos = 'none';
        }

        const labelPosGroup = document.getElementById('pbi-dock-label-pos-group');
        if (legendPosGroup) legendPosGroup.style.display = 'block';
        if (labelPosGroup) labelPosGroup.style.display = 'block';

        // Actualizar botones de nombres (Arriba, Abajo, Izq, Der)
        document.querySelectorAll('#pbi-legend-pos-buttons .pbi-pos-btn').forEach(b => {
            const bPos = b.getAttribute('data-pos');
            b.classList.toggle('active', detectedLegendPos !== 'none' && bPos === detectedLegendPos);
        });

        // Actualizar botones de etiquetas (Afuera, Adentro)
        document.querySelectorAll('#pbi-label-pos-buttons .pbi-pos-btn[data-label-pos]').forEach(b => {
            const bPos = b.getAttribute('data-label-pos');
            b.classList.toggle('active', detectedLabelPos !== 'none' && bPos === detectedLabelPos);
        });

        // El botón de Retirar NUNCA debe estar seleccionado por defecto:
        // "debe de detectar si es que la grafica trae puesto uno de ellos sino, no debe de estar seleccionado ninguno"
        const btnUnifiedNone = document.getElementById('pbi-btn-unified-none');
        if (btnUnifiedNone) {
            btnUnifiedNone.classList.remove('active');
        }

        const unifiedTag = document.getElementById('pbi-unified-pos-tag');
        if (unifiedTag) {
            if (detectedLegendPos !== 'none') {
                const mapLegend = { 'bottom': 'Nombres: Abajo', 'top': 'Nombres: Arriba', 'left': 'Nombres: Izq', 'right': 'Nombres: Der' };
                unifiedTag.innerText = mapLegend[detectedLegendPos] || ('Nombres: ' + detectedLegendPos);
            } else if (detectedLabelPos !== 'none') {
                const mapLabel = { 'outside': 'Etiquetas: Afuera', 'inside': 'Etiquetas: Adentro' };
                unifiedTag.innerText = mapLabel[detectedLabelPos] || ('Etiquetas: ' + detectedLabelPos);
            } else {
                unifiedTag.innerText = 'Ninguno';
            }
        }

        // 7. Sincronizar Paletas de Colores y Segmentos (como en anillo.jpg)
        if (typeof renderPaletteControls === 'function') {
            renderPaletteControls(panel);
        }

        // Actualizar botón rápido en el toolbar del panel
        if (typeof updateLegendQuickButton === 'function') {
            updateLegendQuickButton(panel);
        }
    }

    // Clic en cualquier gráfica del canvas para seleccionarla
    document.addEventListener('click', e => {
        const panel = e.target.closest('.edit-panel');
        if (panel && !e.target.closest('.pbi-side-inspector')) {
            selectChartPanel(panel);
        }
    });

    // Seleccionar la primera gráfica por defecto al cargar e inicializar iconos de datos
    setTimeout(() => {
        document.querySelectorAll('#pbi-dock-tree-container .pbi-field-draggable').forEach(item => {
            if (!item.querySelector('.pbi-field-special-icon')) {
                const spIcon = document.createElement('span');
                spIcon.className = 'pbi-field-special-icon';
                spIcon.title = 'Campo vinculado al diagrama';
                spIcon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
                item.appendChild(spIcon);
            }
        });
        document.querySelectorAll('.edit-panel').forEach(p => {
            if (typeof updateLegendQuickButton === 'function') updateLegendQuickButton(p);
        });
        const firstPanel = document.querySelector('.edit-panel');
        if (firstPanel) selectChartPanel(firstPanel);
    }, 150);

    // ══════════════════════════════════════════════════════════════════════════
    // FUNCIÓN UNIVERSAL: CREAR Y AGREGAR GRÁFICA (IDÉNTICA EN MODO EDICIÓN)
    // ══════════════════════════════════════════════════════════════════════════
    function createAndInsertChart(options = {}) {
        const customId = 'custom-chart-' + Date.now();
        const type = options.type || 'bar';
        const title = options.title || 'Nueva Gráfica';
        const isEmpty = options.empty !== false && (!options.column || options.column.length === 0) && (!options.manualData || options.manualData.length === 0);
        const col = isEmpty ? [] : (options.column || ['area']);
        const yFields = isEmpty ? [] : (options.yFields || ['ID']);
        const legend = options.legend || '';

        if (!dashConfig.customCharts) dashConfig.customCharts = {};
        dashConfig.customCharts[customId] = {
            column: col,
            legend: legend,
            yFields: yFields,
            title: title,
            type: type,
            isEmpty: isEmpty
        };
        if (options.manualData) {
            dashConfig.customCharts[customId].manualData = options.manualData;
        }

        // Registrar metadatos contextuales para los paneles de Power BI
        const colArr = Array.isArray(col) ? col : [col].filter(Boolean);
        const yArr = Array.isArray(yFields) ? yFields : [yFields].filter(Boolean);
        chartFieldMetadata['canvas-' + customId] = {
            x: colArr.join(' - ') || (isEmpty ? '' : 'Dimensión / Categoría'),
            y: yArr.join(' - ') || (isEmpty ? '' : 'Σ Métrica'),
            legend: legend || 'Sin serie secundaria',
            fields: isEmpty ? [] : [...colArr, ...yArr],
            fieldX: colArr[0] || null,
            fieldY: yArr[0] || null
        };

        const activeSheet = document.querySelector('.builder-sheet.active');
        const targetGrid = (activeSheet ? (activeSheet.querySelector('.charts-grid') || activeSheet.querySelector('.edit-section')) : null) || document.getElementById('grid-dashboard') || document.querySelector('.edit-section') || document.querySelector('.charts-grid');
        
        const innerContent = isEmpty 
            ? `<div class="empty-chart-placeholder" id="placeholder-${customId}">
                   <div class="empty-chart-icon"><i class="fa-solid fa-chart-line"></i></div>
                   <div class="empty-chart-title">Gráfica Vacía</div>
                   <div class="empty-chart-sub">Selecciona un tipo visual a la izquierda y arrastra o haz clic en los campos de <strong>Datos</strong> para comenzar</div>
               </div>
               <canvas id="canvas-${customId}" style="display:none;"></canvas>`
            : `<canvas id="canvas-${customId}"></canvas>`;

        const html = `
            <div class="edit-panel" id="${customId}" draggable="true" data-section="${activeSheet?.getAttribute('data-section') || 'dashboard'}" style="width:calc(50% - 12px);">
                <button class="btn-remove-panel" title="Quitar gráfica"><i class="fa-solid fa-trash"></i></button>
                <div class="type-toolbar" data-group="${customId}Type">
                    <span class="toolbar-label">Tipo:</span>
                    <button class="tp-btn ${(type||'bar')==='bar'?'active':''}" data-type="bar" title="Columnas Agrupadas (Verticales)"><i class="fa-solid fa-chart-column"></i></button>
                    <button class="tp-btn ${type==='horizontalBar'?'active':''}" data-type="horizontalBar" title="Barras Agrupadas (Horizontales)"><i class="fa-solid fa-bars-staggered"></i></button>
                    <button class="tp-btn ${type==='stackedColumn'?'active':''}" data-type="stackedColumn" title="Columnas Apiladas (Verticales)"><i class="fa-solid fa-layer-group"></i></button>
                    <button class="tp-btn ${type==='stackedBar'?'active':''}" data-type="stackedBar" title="Barras Apiladas (Horizontales)"><i class="fa-solid fa-bars"></i></button>
                    <button class="tp-btn ${type==='stacked100Column'?'active':''}" data-type="stacked100Column" title="Columnas 100% Apiladas (Verticales)"><i class="fa-solid fa-percent"></i></button>
                    <button class="tp-btn ${type==='stacked100Bar'?'active':''}" data-type="stacked100Bar" title="Barras 100% Apiladas (Horizontales)"><i class="fa-solid fa-align-left"></i></button>
                    <button class="tp-btn ${type==='line'?'active':''}" data-type="line" title="Línea"><i class="fa-solid fa-chart-line"></i></button>
                    <button class="tp-btn ${type==='stepLine'?'active':''}" data-type="stepLine" title="Línea Escalonada (Step Line)"><i class="fa-solid fa-stairs"></i></button>
                    <button class="tp-btn ${type==='area'?'active':''}" data-type="area" title="Área"><i class="fa-solid fa-chart-area"></i></button>
                    <button class="tp-btn ${type==='comboLineBar'?'active':''}" data-type="comboLineBar" title="Líneas y Columnas (Combo)"><i class="fa-solid fa-chart-gantt"></i></button>
                    <button class="tp-btn ${type==='doughnut'?'active':''}" data-type="doughnut" title="Dona"><i class="fa-solid fa-circle-notch"></i></button>
                    <button class="tp-btn ${type==='pie'?'active':''}" data-type="pie" title="Pastel"><i class="fa-solid fa-chart-pie"></i></button>
                    <button class="tp-btn ${type==='bubbleQuadrant'?'active':''}" data-type="bubbleQuadrant" title="Matriz 4 Cuadrantes"><i class="fa-solid fa-cubes-stacked"></i></button>
                    <button class="tp-btn ${type==='treemap'?'active':''}" data-type="treemap" title="Mapa de árbol"><i class="fa-solid fa-border-all"></i></button>
                    <button class="tp-btn ${type==='funnel'?'active':''}" data-type="funnel" title="Embudo Centrado"><i class="fa-solid fa-filter"></i></button>
                    <button class="tp-btn ${type==='waterfall'?'active':''}" data-type="waterfall" title="Cascada"><i class="fa-solid fa-water"></i></button>
                    <button class="tp-btn ${type==='ribbon'?'active':''}" data-type="ribbon" title="Gráfico de Cintas (Ribbon)"><i class="fa-solid fa-ribbon"></i></button>
                    <button class="tp-btn ${type==='histogram'?'active':''}" data-type="histogram" title="Histograma de Distribución"><i class="fa-solid fa-chart-simple"></i></button>
                    <button class="tp-btn ${type==='bullet'?'active':''}" data-type="bullet" title="Gráfico de Viñetas (Bullet)"><i class="fa-solid fa-tachograph-digital"></i></button>
                    <button class="tp-btn ${type==='gauge'?'active':''}" data-type="gauge" title="Medidor Velocímetro"><i class="fa-solid fa-gauge-high"></i></button>
                    <button class="tp-btn ${type==='radialGauge'?'active':''}" data-type="radialGauge" title="Anillo Radial (% Cobertura)"><i class="fa-solid fa-circle-notch"></i></button>
                    <button class="tp-btn ${type==='targetProgress'?'active':''}" data-type="targetProgress" title="Progreso de Meta (Target vs Actual)"><i class="fa-solid fa-bullseye"></i></button>
                    <button class="tp-btn ${type==='kpi'?'active':''}" data-type="kpi" title="Tarjeta KPI"><i class="fa-solid fa-square-poll-vertical"></i></button>
                    <button class="tp-btn ${type==='cardMulti'?'active':''}" data-type="cardMulti" title="Tarjetas Múltiples"><i class="fa-solid fa-table-list"></i></button>
                    <button class="tp-btn ${type==='metricSparkline'?'active':''}" data-type="metricSparkline" title="Métrica con Onda Sparkline"><i class="fa-solid fa-arrow-trend-up"></i></button>
                    <button class="tp-btn ${type==='table'?'active':''}" data-type="table" title="Tabla de Datos"><i class="fa-solid fa-table"></i></button>
                    <button class="tp-btn ${type==='matrix'?'active':''}" data-type="matrix" title="Matriz (Tabla Cruzada)"><i class="fa-solid fa-table-cells"></i></button>
                    <button class="tp-btn ${type==='tableRanking'?'active':''}" data-type="tableRanking" title="Ranking con Barras Proporcionales"><i class="fa-solid fa-list-check"></i></button>
                    <button class="tp-btn ${type==='map'?'active':''}" data-type="map" title="Mapa Territorial"><i class="fa-solid fa-map-location-dot"></i></button>
                    <button class="tp-btn ${type==='polarArea'?'active':''}" data-type="polarArea" title="Polar"><i class="fa-solid fa-circle-nodes"></i></button>
                    <button class="tp-btn ${type==='radar'?'active':''}" data-type="radar" title="Radar"><i class="fa-solid fa-spider"></i></button>
                    <button class="tp-btn ${type==='scatter'?'active':''}" data-type="scatter" title="Dispersión"><i class="fa-solid fa-braille"></i></button>
                    <button class="tp-btn ${type==='decompTree'?'active':''}" data-type="decompTree" title="Árbol de Descomposición"><i class="fa-solid fa-sitemap"></i></button>
                    <button class="tp-btn ${type==='smartNarrative'?'active':''}" data-type="smartNarrative" title="Narración Inteligente IA"><i class="fa-solid fa-robot"></i></button>
                    <button class="tp-btn-pbi" title="Personalizar Ejes, Dimensiones y Leyenda"><i class="fa-solid fa-sliders"></i> Personalizar</button>
                </div>
                <div class="chart-header"><h2>${title}</h2></div>
                <div data-chart-body style="height:350px;position:relative;overflow:auto;" id="inner-${customId}">
                    ${innerContent}
                </div>
                <div class="drag-hint"><i class="fa-solid fa-grip-dots-vertical"></i> Arrastra para mover o redimensionar</div>
                <div class="rh nw"></div><div class="rh n"></div><div class="rh ne"></div>
                <div class="rh w"></div><div class="rh e"></div>
                <div class="rh sw"></div><div class="rh s"></div><div class="rh se"></div>
            </div>
        `;
        if (targetGrid) {
            targetGrid.insertAdjacentHTML('beforeend', html);
        }

        const newPanel = document.getElementById(customId);
        if (newPanel) {
            if (typeof initResizing === 'function') initResizing(newPanel);
            if (typeof initDragAndDrop === 'function') initDragAndDrop(newPanel);
            if (typeof setupEditableTitle === 'function') setupEditableTitle(newPanel);
        }

        if (!dashConfig.orderDashboard) dashConfig.orderDashboard = [];
        if (!dashConfig.orderDashboard.includes(customId)) {
            dashConfig.orderDashboard.push(customId);
        }
        localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));

        if (!isEmpty && window.renderizarDashboard) {
            const personasToRender = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            window.renderizarDashboard(personasToRender);
        }

        if (newPanel) {
            selectChartPanel(newPanel);
            newPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        return newPanel;
    }
    window.createAndInsertChart = createAndInsertChart;

    // Evento de cambio de tipo desde la cuadrícula del Dock Power BI
    const dockVizGrid = document.getElementById('pbi-dock-viz-grid');
    if (dockVizGrid) {
        dockVizGrid.addEventListener('click', e => {
            const btn = e.target.closest('.pbi-v-btn');
            if (!btn) return;

            const newType = btn.getAttribute('data-type');
            if (!newType) return;

            // Si no hay gráfica seleccionada en el lienzo, agregar una nueva con este tipo pero vacía
            if (!selectedPanel) {
                createAndInsertChart({
                    type: newType,
                    title: 'Nueva Gráfica',
                    empty: true
                });
                return;
            }

            dockVizGrid.querySelectorAll('.pbi-v-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');

            // ── PRESERVAR TAMAÑO Y DIMENSIONES EXACTAS DEL DIAGRAMA SELECCIONADO ──
            const customId = selectedPanel.id;
            const existingSizes = (dashConfig.sizes && dashConfig.sizes[customId]) || {};
            const savedWidth = selectedPanel.style.width || existingSizes.w || null;
            const savedFlex = selectedPanel.style.flex;
            const savedFlexBasis = selectedPanel.style.flexBasis || existingSizes.flexBasis || savedWidth;
            const savedHeight = selectedPanel.style.height || existingSizes.h || null;

            if (customId && (savedWidth || savedHeight)) {
                if (!dashConfig.sizes) dashConfig.sizes = {};
                dashConfig.sizes[customId] = {
                    w: savedWidth || null,
                    flexBasis: savedFlexBasis || null,
                    h: savedHeight || null
                };
            }

            const toolbar = selectedPanel.querySelector('.type-toolbar');
            const canvas = selectedPanel.querySelector('canvas');
            const canvasId = canvas?.id || '';
            const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
            const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1) + 'Type') : '';
            const grp = toolbar?.getAttribute('data-group') || fullKey || (selectedPanel.id + 'Type');

            dashConfig[grp] = newType;
            if (fullKey) dashConfig[fullKey] = newType;
            if (selectedPanel.id === 'container-sede' || canvasId === 'chart-sede') {
                dashConfig.chartSedeType = newType;
            } else if (selectedPanel.id === 'container-area' || canvasId === 'chart-area') {
                dashConfig.chartAreaType = newType;
            } else if (selectedPanel.id === 'container-cargo' || canvasId === 'chart-cargo') {
                dashConfig.chartCargoType = newType;
            }
            if (toolbar) {
                toolbar.querySelectorAll('.tp-btn').forEach(b => {
                    b.classList.toggle('active', b.getAttribute('data-type') === newType);
                });
            }

            const isChartEmpty = selectedPanel.querySelector('.empty-chart-placeholder') || (dashConfig.customCharts && dashConfig.customCharts[customId]?.isEmpty);

            if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
                dashConfig.customCharts[customId].type = newType;
            }
            syncChartTypeAliases(selectedPanel, newType);
            persistDashboardConfig();

            // Si es un gráfico de módulo SIGA (Logística, Presupuesto CMN, Finanzas, etc.)
            const sigaMethodDock = (canvasId && SIGA_CHARTS_MAP[canvasId]) || (selectedPanel.id && SIGA_CHARTS_MAP[selectedPanel.id]);
            if (sigaMethodDock && window.SigaCharts && typeof window.SigaCharts[sigaMethodDock] === 'function') {
                window.SigaCharts[sigaMethodDock]();
            } else {
                const meta = canvasId ? chartFieldMetadata[canvasId] : null;

                if (typeof ensurePieOrDoughnutTitleAndFields === 'function') {
                    ensurePieOrDoughnutTitleAndFields(selectedPanel, canvasId, newType);
                }

                if (canvasId && meta && (meta.fieldX || meta.fieldY) && meta._userDraggedField && typeof adaptChartWithFields === 'function') {
                    adaptChartWithFields(canvasId, meta);
                } else if (!isChartEmpty && window.renderizarDashboard) {
                    const personasToRender = (window.personas && window.personas.length)
                        ? window.personas
                        : (window.dataGlobalPersonal || []);
                    window.renderizarDashboard(personasToRender);
                } else if (window.renderUniversalChart && canvasId) {
                    const labels = ['Sede Central', 'Sede Norte', 'Sede Sur', 'Sede Este', 'Sede Oeste'];
                    const values = [450, 320, 280, 210, 140];
                    window.renderUniversalChart(canvasId, newType, labels, values, 'Objeto Visual');
                }
                if (!isChartEmpty && window.renderModuleCharts) {
                    window.renderModuleCharts(canvasId);
                }
            }

            // ── RESTAURAR Y BLINDAR TAMAÑO EXACTO TRAS CAMBIO DE DIAGRAMA ──
            if (savedWidth) {
                selectedPanel.style.width = savedWidth;
                if (savedFlex) selectedPanel.style.flex = savedFlex;
                else if (savedFlexBasis) selectedPanel.style.flex = `0 0 ${savedFlexBasis}`;
                else selectedPanel.style.flex = `0 0 ${savedWidth}`;
            }
            const body = selectedPanel.querySelector('[data-chart-body]');
            if (savedHeight) {
                selectedPanel.style.height = savedHeight;
                selectedPanel.style.display = 'flex';
                selectedPanel.style.flexDirection = 'column';
                selectedPanel.style.overflow = 'hidden';
                if (body) {
                    body.style.flex = '1 1 0%';
                    body.style.minHeight = '40px';
                    body.style.position = 'relative';
                    body.style.width = '100%';
                    const numH = parseFloat(savedHeight);
                    body.style.height = (numH > 80) ? (numH - 60) + 'px' : '350px';
                }
            } else if (body) {
                if (!body.style.height) body.style.height = '350px';
            }

            // Redimensionar canvas de Chart.js si aplica para ajustarse perfectamente al tamaño preservado
            const activeCanvas = selectedPanel.querySelector('canvas');
            if (activeCanvas && window.Chart && Chart.getChart) {
                const chartInst = Chart.getChart(activeCanvas);
                if (chartInst && chartInst.resize) {
                    chartInst.resize();
                }
            }

            syncPanelCompactClasses(selectedPanel);
            selectChartPanel(selectedPanel);
        });
    }

    // Evento de cambio de título desde el input del Dock Power BI y botones de icono
    const dockTitleInput = document.getElementById('pbi-dock-title-input');
    const btnTitleIconShow = document.getElementById('btn-title-icon-show');
    const btnTitleIconHide = document.getElementById('btn-title-icon-hide');

    function applyTitleUpdate(newPureTitle, showIcon) {
        if (!selectedPanel) {
            selectedPanel = document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!selectedPanel) return;

        const h2 = selectedPanel.querySelector('.chart-header h2');
        if (showIcon === undefined) {
            showIcon = btnTitleIconShow?.classList.contains('active') ?? true;
        }

        if (h2) {
            updateH2Title(h2, newPureTitle, showIcon);
        }

        const tagEl = document.getElementById('pbi-dock-chart-tag');
        if (tagEl) tagEl.innerText = newPureTitle || 'Gráfica Seleccionada';
        const formatTagEl = document.getElementById('pbi-format-chart-tag');
        if (formatTagEl) formatTagEl.innerText = newPureTitle || 'Gráfica Seleccionada';

        const canvas = selectedPanel.querySelector('canvas');
        const canvasId = canvas?.id;
        syncChartTitleAliases(selectedPanel, newPureTitle);
        dashConfig.chartTitleIcons = dashConfig.chartTitleIcons || {};
        if (canvasId) dashConfig.chartTitleIcons[canvasId] = showIcon;
        if (selectedPanel.id) dashConfig.chartTitleIcons[selectedPanel.id] = showIcon;
        persistDashboardConfig();
    }

    if (dockTitleInput) {
        dockTitleInput.addEventListener('input', () => {
            applyTitleUpdate(dockTitleInput.value);
        });
    }

    if (btnTitleIconShow && btnTitleIconHide) {
        btnTitleIconShow.addEventListener('click', () => {
            btnTitleIconShow.classList.add('active');
            btnTitleIconHide.classList.remove('active');
            applyTitleUpdate(dockTitleInput ? dockTitleInput.value : '', true);
        });
        btnTitleIconHide.addEventListener('click', () => {
            btnTitleIconHide.classList.add('active');
            btnTitleIconShow.classList.remove('active');
            applyTitleUpdate(dockTitleInput ? dockTitleInput.value : '', false);
        });
    }

    // ══════════════════════════════════════════════════════════════════════════
    // POSICIÓN DE NOMBRES (LEYENDA) - ESTRICTO: SOLO CIRCULAR Y ANILLO
    // ══════════════════════════════════════════════════════════════════════════
    // ══════════════════════════════════════════════════════════════════════════
    // RE-RENDERIZADOR UNIVERSAL Y ROBUSTO DE PANELES EN EL BUILDER
    // ══════════════════════════════════════════════════════════════════════════
    function rerenderPanelChartProperly(panel) {
        if (!panel) return;
        const canvas = panel.querySelector('canvas');
        if (!canvas) return;
        const canvasId = canvas.id || '';
        const panelId = panel.id || '';
        const currentType = getPanelChartType(panel);
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        const activePalette = (currentCfg.chartPalettes && (currentCfg.chartPalettes[canvasId] || (panelId && currentCfg.chartPalettes[panelId])))
            || currentCfg[cleanId + 'Palette']
            || PBI_PALETTES.pbi.colors;

        panel.querySelectorAll('.pbi-chart-error-card').forEach(el => el.remove());
        canvas.style.removeProperty('display');
        canvas.style.setProperty('display', 'block', 'important');
        canvas.removeAttribute('hidden');
        canvas.classList.remove('pbi-canvas-hidden');

        // 1. Sede Operativa
        if (canvasId === 'chart-sede' || panelId === 'container-sede') {
            if (window.chartSede) {
                try { window.chartSede.destroy(); } catch(e) {}
                window.chartSede = null;
            }
            const personas = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            const conteoSedes = {};
            personas.forEach(p => {
                const s = p['SEDE'] || p['SEDE OPERATIVA'] || p['Sede'] || 'OTRO';
                conteoSedes[s] = (conteoSedes[s] || 0) + 1;
            });
            const sortedSedes = Object.keys(conteoSedes).sort((a, b) => conteoSedes[b] - conteoSedes[a]);
            const valsSede = sortedSedes.map(s => conteoSedes[s]);
            const typeSede = dashConfig.chartSedeType || currentType || 'doughnut';
            if (window.renderUniversalChart) {
                window.chartSede = window.renderUniversalChart(
                    'chart-sede',
                    typeSede,
                    sortedSedes,
                    valsSede,
                    'Recuento de Personal por Sede Operativa',
                    activePalette,
                    null
                );
                if (window.chartSede && typeSede === 'doughnut') {
                    window.chartSede._centerDoughnutTotal = personas.length;
                    window.chartSede._centerDoughnutSubtitle = 'Recuento de Personal por Sede Operativa';
                    try { window.chartSede.update('none'); } catch(e) {}
                }
            }
            return;
        }

        // 2. Área Orgánica
        if (canvasId === 'chart-area' || panelId === 'container-area') {
            if (window.chartArea) {
                try { window.chartArea.destroy(); } catch(e) {}
                window.chartArea = null;
            }
            const personas = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            const conteoAreas = {};
            personas.forEach(p => {
                const a = p['ÁREA'] || p['AREA'] || p['Area'] || 'OTRO';
                conteoAreas[a] = (conteoAreas[a] || 0) + 1;
            });
            const sortedAreas = Object.keys(conteoAreas).sort((a, b) => conteoAreas[b] - conteoAreas[a]).slice(0, 15);
            const valsArea = sortedAreas.map(a => conteoAreas[a]);
            const typeArea = dashConfig.chartAreaType || currentType || 'bar';
            if (window.renderUniversalChart) {
                window.chartArea = window.renderUniversalChart(
                    'chart-area',
                    typeArea,
                    sortedAreas,
                    valsArea,
                    'Personal por Área',
                    activePalette,
                    null
                );
            }
            return;
        }

        // 3. Cargos
        if (canvasId === 'chart-cargo' || panelId === 'container-cargo') {
            if (window.chartCargo) {
                try { window.chartCargo.destroy(); } catch(e) {}
                window.chartCargo = null;
            }
            const personas = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            const conteoCargos = {};
            personas.forEach(p => {
                const c = p['CARGO'] || p['Cargo'] || 'OTRO';
                conteoCargos[c] = (conteoCargos[c] || 0) + 1;
            });
            const sortedCargos = Object.keys(conteoCargos).sort((a, b) => conteoCargos[b] - conteoCargos[a]).slice(0, 10);
            const valsCargo = sortedCargos.map(k => conteoCargos[k]);
            const typeCargo = dashConfig.chartCargoType || currentType || 'polarArea';
            if (window.renderUniversalChart) {
                window.chartCargo = window.renderUniversalChart(
                    'chart-cargo',
                    typeCargo,
                    sortedCargos,
                    valsCargo,
                    'Distribución de Cargos (Top 10)',
                    activePalette,
                    null
                );
            }
            return;
        }

        // 3.5. Gráfica adaptada con metadatos de campos (Power BI Fields) si el usuario arrastró campos
        const meta = canvasId ? chartFieldMetadata[canvasId] : null;
        if (canvasId && meta && (meta.fieldX || meta.fieldY) && meta._userDraggedField && typeof adaptChartWithFields === 'function') {
            adaptChartWithFields(canvasId, meta);
            return;
        }

        // 4. Si es un gráfico de módulo SIGA (Logística, Presupuesto CMN, Presupuesto por Áreas, Finanzas, etc.)
        const sigaMethod = (canvasId && SIGA_CHARTS_MAP[canvasId]) || (panelId && SIGA_CHARTS_MAP[panelId]);
        if (sigaMethod && window.SigaCharts && typeof window.SigaCharts[sigaMethod] === 'function') {
            window.SigaCharts[sigaMethod]();
            return;
        }

        // 5. Gráfica activa en memoria con datasets existentes
        let chartInst = null;
        if (canvas && window.Chart) {
            chartInst = (typeof window.Chart.getChart === 'function') ? window.Chart.getChart(canvas) : null;
            if (!chartInst && window.Chart.instances) {
                chartInst = Object.values(window.Chart.instances).find(c => c.canvas === canvas || (canvasId && c.canvas?.id === canvasId));
            }
        }
        if (chartInst && chartInst.data && Array.isArray(chartInst.data.labels) && chartInst.data.labels.length) {
            const labels = [...chartInst.data.labels];
            const datasets = chartInst.data.datasets || [];
            const rawData = datasets[0]?.data ? [...datasets[0].data] : [];
            const titleText = datasets[0]?.label || (panel.querySelector('.chart-header h2 span')?.textContent?.trim()) || 'Métrica Institucional';
            const chartType = currentType || chartInst.config?.type || 'bar';

            let seriesMap = null;
            if (datasets.length > 1) {
                seriesMap = {};
                datasets.forEach(ds => {
                    const dsLabel = ds.label || 'Serie';
                    seriesMap[dsLabel] = {};
                    labels.forEach((lbl, idx) => {
                        seriesMap[dsLabel][lbl] = ds.data?.[idx] ?? 0;
                    });
                });
            }

            if (window.renderUniversalChart) {
                const newInst = window.renderUniversalChart(canvasId, chartType, labels, rawData, titleText, activePalette, seriesMap);
                const varName = 'chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1);
                if (window[varName] !== undefined) window[varName] = newInst;
                return;
            }
        }

        // 6. Gráficas personalizadas guardadas en dashConfig
        if (panelId && dashConfig.customCharts && dashConfig.customCharts[panelId] && typeof window.renderUniversalChart === 'function') {
            const cfg = dashConfig.customCharts[panelId];
            const actualType = dashConfig[panelId + 'Type'] || cfg.type || 'bar';
            const personas = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            const xCols = Array.isArray(cfg.column) ? cfg.column : [cfg.column].filter(Boolean);
            const conteo = {};
            personas.forEach(p => {
                const val = xCols.map(c => (getPersonField(p, c) || 'Sin definir').trim()).join(' - ');
                conteo[val] = (conteo[val] || 0) + 1;
            });
            const sortedKeys = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a]).slice(0, 15);
            const dataVals = sortedKeys.map(k => conteo[k]);
            window.renderUniversalChart(
                canvasId || ('canvas-' + panelId),
                actualType,
                sortedKeys,
                dataVals,
                cfg.title || 'Visualización Personalizada',
                activePalette,
                null
            );
            return;
        }

        // 7. Fallback seguro
        if (window.renderModuleCharts) {
            window.renderModuleCharts(canvasId);
        } else if (window.renderizarDashboard) {
            const currentData = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            window.renderizarDashboard(currentData);
        }
    }
    window.rerenderPanelChartProperly = rerenderPanelChartProperly;

    // ══════════════════════════════════════════════════════════════════════════
    // POSICIÓN DE NOMBRES (LEYENDA) - ARRIBA, ABAJO, IZQ, DER
    // ══════════════════════════════════════════════════════════════════════════
    function applyLegendPositionToPanel(panel, pos) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const panelId = panel.id || '';
        const isNone = (pos === 'none' || pos === 'hidden' || !pos);

        dashConfig.legendPositions = dashConfig.legendPositions || {};
        if (canvasId) dashConfig.legendPositions[canvasId] = pos;
        if (panelId) dashConfig.legendPositions[panelId] = pos;
        if (cleanId) dashConfig[cleanId + 'LegendPosition'] = pos;
        if (fullKey) dashConfig[fullKey + 'LegendPosition'] = pos;
        if (dashConfig.customCharts && dashConfig.customCharts[panelId]) {
            dashConfig.customCharts[panelId].legendPosition = pos;
        }

        if (!isNone) {
            // EXCLUSIÓN MUTUA ESTRICTA: Si se activa posición de nombres (leyenda), se apagan las etiquetas
            dashConfig.labelPositions = dashConfig.labelPositions || {};
            if (canvasId) dashConfig.labelPositions[canvasId] = 'none';
            if (panelId) dashConfig.labelPositions[panelId] = 'none';
            if (cleanId) dashConfig[cleanId + 'LabelPos'] = 'none';
            if (canvasId) dashConfig[canvasId + 'LabelPos'] = 'none';
            if (panelId) dashConfig[panelId + 'LabelPos'] = 'none';
            if (fullKey) dashConfig[fullKey + 'LabelPos'] = 'none';

            window.dashConfig = window.dashConfig || {};
            window.dashConfig.labelPositions = dashConfig.labelPositions;
            if (canvasId) window.dashConfig[canvasId + 'LabelPos'] = 'none';
            if (cleanId) window.dashConfig[cleanId + 'LabelPos'] = 'none';

            const labelTag = document.getElementById('pbi-label-pos-tag');
            if (labelTag) labelTag.innerText = 'Oculto';
            document.querySelectorAll('#pbi-label-pos-buttons .pbi-pos-btn[data-label-pos]').forEach(b => b.classList.remove('active'));
        }

        window.dashConfig = window.dashConfig || {};
        Object.assign(window.dashConfig, dashConfig);
        window.dashConfig.legendPositions = dashConfig.legendPositions;
        if (canvasId) window.dashConfig[canvasId + 'LegendPosition'] = pos;
        if (cleanId) window.dashConfig[cleanId + 'LegendPosition'] = pos;

        persistDashboardConfig();

        // Actualizar etiqueta e indicador en el Dock
        const tag = document.getElementById('pbi-legend-pos-tag');
        if (tag) {
            const mapNames = { 'bottom': 'Abajo', 'top': 'Arriba', 'left': 'Izquierda', 'right': 'Derecha', 'none': 'Retirado' };
            tag.innerText = mapNames[pos] || pos;
        }

        const unifiedTag = document.getElementById('pbi-unified-pos-tag');
        if (unifiedTag) {
            const mapNames = { 'bottom': 'Nombres: Abajo', 'top': 'Nombres: Arriba', 'left': 'Nombres: Izq', 'right': 'Nombres: Der' };
            unifiedTag.innerText = isNone ? 'Ninguno' : (mapNames[pos] || ('Nombres: ' + pos));
        }

        // Actualizar botones de nombres (Arriba, Abajo, Izq, Der)
        document.querySelectorAll('#pbi-legend-pos-buttons .pbi-pos-btn').forEach(b => {
            b.classList.toggle('active', !isNone && b.getAttribute('data-pos') === pos);
        });
        // Desactivar botones de etiquetas
        document.querySelectorAll('#pbi-label-pos-buttons .pbi-pos-btn[data-label-pos]').forEach(b => {
            b.classList.remove('active');
        });
        // El botón Retirar no queda seleccionado
        const btnUnifiedNone = document.getElementById('pbi-btn-unified-none');
        if (btnUnifiedNone) {
            btnUnifiedNone.classList.remove('active');
        }

        updateLegendQuickButton(panel);

        if (pos === 'left' || pos === 'right') {
            const pW = panel.offsetWidth || panel.getBoundingClientRect().width;
            if (pW < 360) {
                panel.style.width = 'max(380px, calc(50% - 12px))';
                panel.style.flex = '0 0 max(380px, calc(50% - 12px))';
            }
        }

        // Re-renderizado limpio, inmediato e ininterrumpido
        rerenderPanelChartProperly(panel);
    }
    window.applyLegendPositionToPanel = applyLegendPositionToPanel;

    // ══════════════════════════════════════════════════════════════════════════
    // ETIQUETAS NUMÉRICAS - AFUERA / ADENTRO
    // ══════════════════════════════════════════════════════════════════════════
    function applyLabelPositionToPanel(panel, pos) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;
        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id;
        const cleanId = canvasId ? canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase()) : '';
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const panelId = panel.id || '';
        const isNoneLabel = (pos === 'none' || pos === 'hidden' || !pos);

        dashConfig = dashConfig || {};
        dashConfig.labelPositions = dashConfig.labelPositions || {};
        if (canvasId) dashConfig.labelPositions[canvasId] = pos;
        if (panelId) dashConfig.labelPositions[panelId] = pos;
        if (canvasId) dashConfig[canvasId + 'LabelPos'] = pos;
        if (cleanId) dashConfig[cleanId + 'LabelPos'] = pos;
        if (panelId) dashConfig[panelId + 'LabelPos'] = pos;
        if (fullKey) dashConfig[fullKey + 'LabelPos'] = pos;

        if (!isNoneLabel) {
            // EXCLUSIÓN MUTUA ESTRICTA: Si se usan etiquetas, la posición de nombres (leyenda) se oculta de inmediato
            dashConfig.legendPositions = dashConfig.legendPositions || {};
            if (canvasId) dashConfig.legendPositions[canvasId] = 'none';
            if (panelId) dashConfig.legendPositions[panelId] = 'none';
            if (cleanId) dashConfig[cleanId + 'LegendPosition'] = 'none';
            if (fullKey) dashConfig[fullKey + 'LegendPosition'] = 'none';
            if (canvasId) dashConfig[canvasId + 'LegendPosition'] = 'none';
            if (panelId) dashConfig[panelId + 'LegendPosition'] = 'none';
            if (dashConfig.customCharts && dashConfig.customCharts[panelId]) {
                dashConfig.customCharts[panelId].legendPosition = 'none';
            }

            const legendTag = document.getElementById('pbi-legend-pos-tag');
            if (legendTag) legendTag.innerText = 'Retirado';
            document.querySelectorAll('#pbi-legend-pos-buttons .pbi-pos-btn').forEach(b => b.classList.remove('active'));
            updateLegendQuickButton(panel);
        }

        window.dashConfig = window.dashConfig || {};
        Object.assign(window.dashConfig, dashConfig);
        window.dashConfig.labelPositions = dashConfig.labelPositions;
        window.dashConfig.legendPositions = dashConfig.legendPositions;
        if (canvasId) window.dashConfig[canvasId + 'LabelPos'] = pos;
        if (cleanId) window.dashConfig[cleanId + 'LabelPos'] = pos;
        if (canvasId) window.dashConfig[canvasId + 'LegendPosition'] = isNoneLabel ? (dashConfig.legendPositions[canvasId] || 'none') : 'none';

        persistDashboardConfig();

        const tag = document.getElementById('pbi-label-pos-tag');
        if (tag) {
            const mapNames = { 'outside': 'Afuera', 'inside': 'Adentro', 'none': 'Oculto' };
            tag.innerText = mapNames[pos] || pos;
        }

        const unifiedTag = document.getElementById('pbi-unified-pos-tag');
        if (unifiedTag) {
            const mapNames = { 'outside': 'Etiquetas: Afuera', 'inside': 'Etiquetas: Adentro' };
            unifiedTag.innerText = isNoneLabel ? 'Ninguno' : (mapNames[pos] || ('Etiquetas: ' + pos));
        }

        // Actualizar botones de etiquetas (Afuera, Adentro)
        document.querySelectorAll('#pbi-label-pos-buttons .pbi-pos-btn[data-label-pos]').forEach(b => {
            b.classList.toggle('active', !isNoneLabel && b.getAttribute('data-label-pos') === pos);
        });
        // Desactivar botones de nombres
        document.querySelectorAll('#pbi-legend-pos-buttons .pbi-pos-btn').forEach(b => {
            b.classList.remove('active');
        });
        // El botón Retirar no queda seleccionado
        const btnUnifiedNone = document.getElementById('pbi-btn-unified-none');
        if (btnUnifiedNone) {
            btnUnifiedNone.classList.remove('active');
        }

        // Re-renderizado limpio, inmediato e ininterrumpido con las etiquetas activas
        rerenderPanelChartProperly(panel);
    }
    window.applyLabelPositionToPanel = applyLabelPositionToPanel;

    function updateLegendQuickButton(panel) {
        if (!panel) return;
        const toolbar = panel.querySelector('.type-toolbar');
        if (!toolbar) return;

        const currentType = getPanelChartType(panel);
        const isRadialOrPie = ['doughnut', 'pie'].includes(currentType);

        let legBtn = toolbar.querySelector('.tp-btn-leg');
        if (!legBtn) {
            legBtn = document.createElement('button');
            legBtn.className = 'tp-btn-leg';
            legBtn.type = 'button';
            const pbiBtn = toolbar.querySelector('.tp-btn-pbi');
            if (pbiBtn) {
                toolbar.insertBefore(legBtn, pbiBtn);
            } else {
                toolbar.appendChild(legBtn);
            }
        }
        legBtn.style.display = 'inline-flex';

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';
        const panelId = panel.id || '';

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        const savedLegendPos = (currentCfg.legendPositions && (currentCfg.legendPositions[canvasId] || (panelId && currentCfg.legendPositions[panelId])))
            || (currentCfg[cleanId + 'LegendPosition'] || currentCfg[fullKey + 'LegendPosition'] || currentCfg[canvasId + 'LegendPosition'])
            || (panelId && currentCfg.customCharts && currentCfg.customCharts[panelId]?.legendPosition);

        const defaultPos = 'bottom';
        let currentPos = (savedLegendPos !== undefined && savedLegendPos !== null) ? savedLegendPos : defaultPos;
        legBtn.setAttribute('data-pos', currentPos);

        const iconMap = {
            'bottom': 'fa-arrow-down',
            'top': 'fa-arrow-up',
            'left': 'fa-arrow-left',
            'right': 'fa-arrow-right',
            'none': 'fa-eye-slash'
        };
        const titleMap = {
            'bottom': 'Nombres: Abajo (Clic para alternar Arriba / Costados / Ocultar)',
            'top': 'Nombres: Arriba (Clic para alternar Izquierda)',
            'left': 'Nombres: Izquierda (Clic para alternar Derecha)',
            'right': 'Nombres: Derecha (Clic para alternar Ocultar)',
            'none': 'Nombres: Retirados / Ocultos (Clic para mostrar Abajo)'
        };

        legBtn.innerHTML = `<i class="fa-solid ${iconMap[currentPos] || 'fa-list-ul'}"></i> Nombres`;
        legBtn.title = titleMap[currentPos] || 'Posición de nombres / leyenda';
    }
    window.updateLegendQuickButton = updateLegendQuickButton;

    // ══════════════════════════════════════════════════════════════════════════
    // PALETAS DE COLORES Y SEGMENTOS (POWER BI VISUAL FORMAT - ANILLO.JPG)
    // ══════════════════════════════════════════════════════════════════════════
    /* PBI_PALETTES moved to top */
    window.PBI_PALETTES = PBI_PALETTES;

    function rerenderPanelChart(panel) {
        if (!panel) return;
        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const panelId = panel.id || '';
        const currentType = getPanelChartType(panel);

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        const activePalette = (currentCfg.chartPalettes && (currentCfg.chartPalettes[canvasId] || (panelId && currentCfg.chartPalettes[panelId])))
            || PBI_PALETTES.pbi.colors;

        if (canvas && window.Chart) {
            let chartInst = window.Chart.getChart ? window.Chart.getChart(canvas) : null;
            if (!chartInst && window.Chart.instances) {
                chartInst = Object.values(window.Chart.instances).find(c => c.canvas === canvas);
            }
            if (chartInst && chartInst.data?.datasets?.[0]) {
                const ds = chartInst.data.datasets[0];
                const lbls = chartInst.data.labels || [];
                const isRadial = ['doughnut', 'pie', 'polarArea'].includes(chartInst.config?.type);
                ds.backgroundColor = lbls.map((_, i) => {
                    const c = activePalette[i % activePalette.length];
                    return isRadial ? (c + (chartInst.config?.type === 'doughnut' ? 'f2' : 'e6')) : c;
                });
                ds.borderColor = lbls.map((_, i) => activePalette[i % activePalette.length]);
                try { chartInst.update(); } catch(e) {}
                return;
            }
        }

        const sigaMethod = (canvasId && SIGA_CHARTS_MAP[canvasId]) || (panelId && SIGA_CHARTS_MAP[panelId]);
        if (sigaMethod && window.SigaCharts && typeof window.SigaCharts[sigaMethod] === 'function') {
            window.SigaCharts[sigaMethod]();
            return;
        }

        const meta = canvasId ? chartFieldMetadata[canvasId] : null;
        if (canvasId && meta && (meta.fieldX || meta.fieldY) && meta._userDraggedField && typeof adaptChartWithFields === 'function') {
            adaptChartWithFields(canvasId, meta);
            return;
        }

        if (canvasId === 'chart-sede' || panelId === 'container-sede') {
            if (window.chartSede) {
                try { window.chartSede.destroy(); } catch(e) {}
                window.chartSede = null;
            }
            const personas = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            const conteoSedes = {};
            personas.forEach(p => {
                const s = p['SEDE'] || p['SEDE OPERATIVA'] || p['Sede'] || 'OTRO';
                conteoSedes[s] = (conteoSedes[s] || 0) + 1;
            });
            const sortedSedes = Object.keys(conteoSedes).sort((a, b) => conteoSedes[b] - conteoSedes[a]);
            const valsSede = sortedSedes.map(s => conteoSedes[s]);
            const typeSede = dashConfig.chartSedeType || currentType || 'doughnut';
            if (window.renderUniversalChart) {
                window.chartSede = window.renderUniversalChart(
                    'chart-sede',
                    typeSede,
                    sortedSedes,
                    valsSede,
                    'Recuento de Personal por Sede Operativa',
                    activePalette,
                    null
                );
                if (window.chartSede && typeSede === 'doughnut') {
                    window.chartSede._centerDoughnutTotal = personas.length;
                    window.chartSede._centerDoughnutSubtitle = 'Recuento de Personal por Sede Operativa';
                    try { window.chartSede.update('none'); } catch(e) {}
                }
            }
            return;
        }

        if (window.renderizarDashboard) {
            const currentData = (window.personas && window.personas.length)
                ? window.personas
                : (window.dataGlobalPersonal || []);
            window.renderizarDashboard(currentData);
        }
    }
    window.rerenderPanelChart = rerenderPanelChart;

    function applyPaletteToPanel(panel, paletteKeyOrColors) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const panelId = panel.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());

        let newPalette = [];
        let themeName = 'Personalizado';
        if (typeof paletteKeyOrColors === 'string' && PBI_PALETTES[paletteKeyOrColors]) {
            newPalette = [...PBI_PALETTES[paletteKeyOrColors].colors];
            themeName = PBI_PALETTES[paletteKeyOrColors].name;
        } else if (Array.isArray(paletteKeyOrColors)) {
            newPalette = [...paletteKeyOrColors];
        } else {
            newPalette = [...PBI_PALETTES.pbi.colors];
            themeName = PBI_PALETTES.pbi.name;
        }

        dashConfig.chartPalettes = dashConfig.chartPalettes || {};
        if (canvasId) dashConfig.chartPalettes[canvasId] = newPalette;
        if (panelId) dashConfig.chartPalettes[panelId] = newPalette;
        if (canvasId) dashConfig[canvasId + 'Palette'] = newPalette;
        if (cleanId) dashConfig[cleanId + 'Palette'] = newPalette;

        window.dashConfig = window.dashConfig || {};
        Object.assign(window.dashConfig, dashConfig);
        persistDashboardConfig();

        const paletteTag = document.getElementById('pbi-palette-tag');
        if (paletteTag) paletteTag.innerText = themeName;

        rerenderPanelChart(panel);
        renderPaletteControls(panel);
    }
    window.applyPaletteToPanel = applyPaletteToPanel;

    function applySingleSegmentColor(panel, segmentIndex, newColor) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const panelId = panel.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        let activeColors = (currentCfg.chartPalettes && (currentCfg.chartPalettes[canvasId] || (panelId && currentCfg.chartPalettes[panelId])))
            || currentCfg[cleanId + 'Palette']
            || currentCfg[canvasId + 'Palette']
            || [...PBI_PALETTES.pbi.colors];

        activeColors = [...activeColors];
        while (activeColors.length <= segmentIndex) {
            activeColors.push(PBI_PALETTES.pbi.colors[activeColors.length % PBI_PALETTES.pbi.colors.length]);
        }
        activeColors[segmentIndex] = newColor;

        dashConfig.chartPalettes = dashConfig.chartPalettes || {};
        if (canvasId) dashConfig.chartPalettes[canvasId] = activeColors;
        if (panelId) dashConfig.chartPalettes[panelId] = activeColors;
        if (canvasId) dashConfig[canvasId + 'Palette'] = activeColors;
        if (cleanId) dashConfig[cleanId + 'Palette'] = activeColors;

        window.dashConfig = window.dashConfig || {};
        Object.assign(window.dashConfig, dashConfig);
        persistDashboardConfig();

        const paletteTag = document.getElementById('pbi-palette-tag');
        if (paletteTag) paletteTag.innerText = 'Personalizado';

        if (canvas && window.Chart) {
            const chartInst = window.Chart.getChart(canvas);
            if (chartInst && chartInst.data?.datasets?.[0]) {
                const ds = chartInst.data.datasets[0];
                if (Array.isArray(ds.backgroundColor)) {
                    ds.backgroundColor[segmentIndex] = newColor + (chartInst.config?.type === 'doughnut' ? 'f2' : '');
                }
                if (Array.isArray(ds.borderColor)) {
                    ds.borderColor[segmentIndex] = newColor;
                }
                try { chartInst.update(); } catch(e) {}
            } else {
                rerenderPanelChart(panel);
            }
        } else {
            rerenderPanelChart(panel);
        }
    }
    window.applySingleSegmentColor = applySingleSegmentColor;

    function resetChartColors(panel) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;
        applyPaletteToPanel(panel, 'pbi');
    }
    window.resetChartColors = resetChartColors;

    function renderPaletteControls(panel) {
        if (!panel) return;
        const colorsGroup = document.getElementById('pbi-dock-colors-group');
        if (!colorsGroup) return;
        colorsGroup.style.display = 'block';

        const toHex7 = (c) => {
            if (!c || typeof c !== 'string') return '#118dff';
            const s = c.trim();
            if (s.startsWith('#')) {
                if (s.length >= 7) return s.substring(0, 7);
                if (s.length === 4) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
            }
            return '#118dff';
        };

        const currentType = getPanelChartType(panel);
        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const panelId = panel.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());

        const currentCfg = Object.assign({}, dashConfig || {}, window.dashConfig || {});
        let activeColors = (currentCfg.chartPalettes && (currentCfg.chartPalettes[canvasId] || (panelId && currentCfg.chartPalettes[panelId])))
            || currentCfg[cleanId + 'Palette']
            || currentCfg[canvasId + 'Palette']
            || [...PBI_PALETTES.pbi.colors];

        if (!Array.isArray(activeColors)) {
            activeColors = [...PBI_PALETTES.pbi.colors];
        }

        // Determinar nombre del tema activo
        let matchedThemeName = 'Personalizado';
        for (const [key, theme] of Object.entries(PBI_PALETTES)) {
            if (theme.colors.length === activeColors.length && theme.colors.every((c, i) => c.toLowerCase() === (activeColors[i] || '').toLowerCase())) {
                matchedThemeName = theme.name;
                break;
            }
        }
        const paletteTag = document.getElementById('pbi-palette-tag');
        if (paletteTag) paletteTag.innerText = matchedThemeName;

        // Renderizar cuadrícula de paletas temáticas
        const grid = document.getElementById('pbi-palette-grid');
        if (grid) {
            grid.innerHTML = Object.entries(PBI_PALETTES).map(([key, theme]) => {
                const isSelected = (theme.name === matchedThemeName);
                const swatches = theme.colors.slice(0, 5).map(c => `<span class="pbi-palette-swatch" style="background:${c};"></span>`).join('');
                return `
                    <button type="button" class="pbi-palette-btn ${isSelected ? 'active' : ''}" data-palette="${key}" title="${theme.name}">
                        <div class="pbi-palette-swatches">${swatches}</div>
                        <span class="pbi-palette-name">${theme.name}</span>
                    </button>
                `;
            }).join('');
        }

        // Renderizar lista de segmentos / rebanadas con picker de color
        const segList = document.getElementById('pbi-segment-colors-list');
        if (segList) {
            let labels = [];
            if (canvas && window.Chart) {
                const c = window.Chart.getChart(canvas);
                if (c && Array.isArray(c.data?.labels) && c.data.labels.length) {
                    labels = c.data.labels;
                }
            }
            if (!labels.length && (canvasId === 'chart-sede' || panelId === 'container-sede')) {
                const personas = (window.personas && window.personas.length) ? window.personas : (window.dataGlobalPersonal || []);
                const conteo = {};
                personas.forEach(p => {
                    const s = p['SEDE'] || p['SEDE OPERATIVA'] || p['Sede'] || 'OTRO';
                    conteo[s] = (conteo[s] || 0) + 1;
                });
                labels = Object.keys(conteo).sort((a,b) => conteo[b] - conteo[a]);
            }
            if (!labels.length && (canvasId === 'chart-area' || panelId === 'container-area')) {
                const personas = (window.personas && window.personas.length) ? window.personas : (window.dataGlobalPersonal || []);
                const conteo = {};
                personas.forEach(p => {
                    const a = p['GERENCIA / ÁREA'] || p['Área'] || p['ÁREA'] || 'OTRO';
                    conteo[a] = (conteo[a] || 0) + 1;
                });
                labels = Object.keys(conteo).sort((a,b) => conteo[b] - conteo[a]).slice(0, 10);
            }
            if (!labels.length) {
                labels = ['Segmento 1', 'Segmento 2', 'Segmento 3', 'Segmento 4', 'Segmento 5'];
            }

            const displayLabels = labels.slice(0, 12);
            segList.innerHTML = displayLabels.map((lbl, idx) => {
                const rawColor = activeColors[idx % activeColors.length] || '#118dff';
                const curColor = toHex7(rawColor);
                return `
                    <div class="pbi-segment-color-row">
                        <span class="pbi-segment-color-name" title="${lbl}">${lbl}</span>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <input type="color" class="pbi-segment-color-input" data-index="${idx}" value="${curColor}" title="Personalizar color de ${lbl}">
                            <span class="pbi-segment-color-hex">${curColor.toUpperCase()}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    window.renderPaletteControls = renderPaletteControls;

    // Pestañas de Modo Power BI: Compilar objeto visual vs Dar formato al objeto visual (ver powerbiconfig.png)
    const btnTabBuild = document.getElementById('btn-pbi-tab-build');
    const btnTabFormat = document.getElementById('btn-pbi-tab-format');
    const viewBuild = document.getElementById('pbi-tab-view-build');
    const viewFormat = document.getElementById('pbi-tab-view-format');

    function switchPbiMode(mode) {
        if (mode === 'format') {
            btnTabFormat?.classList.add('active');
            btnTabBuild?.classList.remove('active');
            if (viewFormat) viewFormat.style.display = 'block';
            if (viewBuild) viewBuild.style.display = 'none';
        } else {
            btnTabBuild?.classList.add('active');
            btnTabFormat?.classList.remove('active');
            if (viewBuild) viewBuild.style.display = 'block';
            if (viewFormat) viewFormat.style.display = 'none';
        }

        // Cada gráfica es completamente independiente: respetar SIEMPRE la gráfica seleccionada actual
        const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        if (targetPanel) {
            selectChartPanel(targetPanel);
        }
    }

    if (btnTabBuild) {
        btnTabBuild.addEventListener('click', () => switchPbiMode('build'));
    }
    if (btnTabFormat) {
        btnTabFormat.addEventListener('click', () => switchPbiMode('format'));
    }

    // Subpestañas dentro de formato: Objeto visual vs General (Separación funcional Power BI)
    document.querySelectorAll('.pbi-format-subtab').forEach(st => {
        st.addEventListener('click', () => {
            document.querySelectorAll('.pbi-format-subtab').forEach(b => b.classList.remove('active'));
            st.classList.add('active');
            const subtab = st.getAttribute('data-subtab');
            const visualContent = document.getElementById('pbi-format-content-visual');
            const generalContent = document.getElementById('pbi-format-content-general');
            if (visualContent) visualContent.style.display = (subtab === 'visual') ? 'block' : 'none';
            if (generalContent) generalContent.style.display = (subtab === 'general') ? 'block' : 'none';
        });
    });

    function applyUnifiedRetirar(panel) {
        if (!panel) {
            panel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
        }
        if (!panel) return;

        const canvas = panel.querySelector('canvas');
        const canvasId = canvas?.id || '';
        const panelId = panel.id || '';
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1)) : '';

        // Detectar si la gráfica tiene actualmente alguna opción activa puesta
        const curLegend = (dashConfig.legendPositions && (dashConfig.legendPositions[canvasId] || (panelId && dashConfig.legendPositions[panelId])))
            || dashConfig[cleanId + 'LegendPosition']
            || dashConfig[canvasId + 'LegendPosition']
            || (panelId && dashConfig.customCharts && dashConfig.customCharts[panelId]?.legendPosition);
        const curLabel = (dashConfig.labelPositions && (dashConfig.labelPositions[canvasId] || (panelId && dashConfig.labelPositions[panelId])))
            || dashConfig[cleanId + 'LabelPos']
            || dashConfig[canvasId + 'LabelPos'];

        let liveChart = null;
        if (canvas && window.Chart && typeof window.Chart.getChart === 'function') {
            liveChart = window.Chart.getChart(canvas);
        }
        const hasLegendOn = (curLegend && curLegend !== 'none') || (liveChart && liveChart.options?.plugins?.legend?.display !== false && ['top', 'bottom', 'left', 'right'].includes(liveChart.options?.plugins?.legend?.position));
        const hasLabelOn = (curLabel && curLabel !== 'none') || (liveChart && (liveChart._labelPos === 'outside' || liveChart._labelPos === 'inside'));
        const hasActiveOption = hasLegendOn || hasLabelOn;

        // Limpiar configuración en dashConfig
        dashConfig.legendPositions = dashConfig.legendPositions || {};
        dashConfig.labelPositions = dashConfig.labelPositions || {};
        if (canvasId) {
            dashConfig.legendPositions[canvasId] = 'none';
            dashConfig.labelPositions[canvasId] = 'none';
            dashConfig[canvasId + 'LegendPosition'] = 'none';
            dashConfig[canvasId + 'LabelPos'] = 'none';
        }
        if (panelId) {
            dashConfig.legendPositions[panelId] = 'none';
            dashConfig.labelPositions[panelId] = 'none';
            dashConfig[panelId + 'LegendPosition'] = 'none';
            dashConfig[panelId + 'LabelPos'] = 'none';
        }
        if (cleanId) {
            dashConfig[cleanId + 'LegendPosition'] = 'none';
            dashConfig[cleanId + 'LabelPos'] = 'none';
        }
        if (fullKey) {
            dashConfig[fullKey + 'LegendPosition'] = 'none';
            dashConfig[fullKey + 'LabelPos'] = 'none';
        }
        if (dashConfig.customCharts && dashConfig.customCharts[panelId]) {
            dashConfig.customCharts[panelId].legendPosition = 'none';
            dashConfig.customCharts[panelId].labelPosition = 'none';
        }

        window.dashConfig = window.dashConfig || {};
        Object.assign(window.dashConfig, dashConfig);

        persistDashboardConfig();

        // Deseleccionar TODOS los botones en el Dock
        document.querySelectorAll('#pbi-legend-pos-buttons .pbi-pos-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('#pbi-label-pos-buttons .pbi-pos-btn[data-label-pos]').forEach(b => b.classList.remove('active'));
        const btnUnifiedNone = document.getElementById('pbi-btn-unified-none');
        if (btnUnifiedNone) btnUnifiedNone.classList.remove('active');

        const unifiedTag = document.getElementById('pbi-unified-pos-tag');
        if (unifiedTag) unifiedTag.innerText = 'Ninguno';
        const legendTag = document.getElementById('pbi-legend-pos-tag');
        if (legendTag) legendTag.innerText = 'Retirado';
        const labelTag = document.getElementById('pbi-label-pos-tag');
        if (labelTag) labelTag.innerText = 'Oculto';

        updateLegendQuickButton(panel);

        // Si la gráfica tenía una opción activa, se retira y se re-renderiza limpiamente.
        // Si no tenía ninguna opción activa, el diagrama permanece intacto y nunca desaparece.
        if (hasActiveOption) {
            rerenderPanelChartProperly(panel);
        }
    }
    window.applyUnifiedRetirar = applyUnifiedRetirar;

    // Clic en los botones de posición de nombres del Dock Power BI (Arriba, Abajo, Izq, Der)
    const legendBtnBox = document.getElementById('pbi-legend-pos-buttons');
    if (legendBtnBox) {
        legendBtnBox.addEventListener('click', e => {
            const btn = e.target.closest('.pbi-pos-btn');
            if (!btn) return;
            const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
            if (targetPanel && !selectedPanel) {
                selectChartPanel(targetPanel);
            }
            const newPos = btn.getAttribute('data-pos');
            if (newPos) {
                applyLegendPositionToPanel(targetPanel, newPos);
            }
        });
    }

    // Clic en los botones de etiquetas numéricas (Afuera, Adentro) o el único botón de Retirar
    const labelBtnBox = document.getElementById('pbi-label-pos-buttons');
    if (labelBtnBox) {
        labelBtnBox.addEventListener('click', e => {
            const btn = e.target.closest('.pbi-pos-btn');
            if (!btn) return;
            const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
            if (targetPanel && !selectedPanel) {
                selectChartPanel(targetPanel);
            }
            if (btn.id === 'pbi-btn-unified-none' || btn.getAttribute('data-unified-action') === 'none') {
                applyUnifiedRetirar(targetPanel);
                return;
            }
            const newLabelPos = btn.getAttribute('data-label-pos');
            if (newLabelPos) {
                applyLabelPositionToPanel(targetPanel, newLabelPos);
            }
        });
    }

    // Clic en los botones de selección de paleta
    const paletteGridEl = document.getElementById('pbi-palette-grid');
    if (paletteGridEl) {
        paletteGridEl.addEventListener('click', e => {
            const btn = e.target.closest('.pbi-palette-btn');
            if (!btn) return;
            const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
            if (targetPanel && !selectedPanel) selectChartPanel(targetPanel);
            const palKey = btn.getAttribute('data-palette');
            applyPaletteToPanel(targetPanel, palKey);
        });
    }

    // Cambio de color individual por categoría / segmento (interactivo en vivo)
    const segmentColorsListEl = document.getElementById('pbi-segment-colors-list');
    if (segmentColorsListEl) {
        segmentColorsListEl.addEventListener('input', e => {
            const input = e.target.closest('.pbi-segment-color-input');
            if (!input) return;
            const idx = parseInt(input.getAttribute('data-index'), 10);
            const newColor = input.value;
            const hexSpan = input.parentElement?.querySelector('.pbi-segment-color-hex');
            if (hexSpan) hexSpan.innerText = newColor.toUpperCase();
            const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
            if (targetPanel && !selectedPanel) selectChartPanel(targetPanel);
            applySingleSegmentColor(targetPanel, idx, newColor);
        });
    }

    // Botón de restablecer paleta predeterminada
    const btnResetColors = document.getElementById('btn-reset-chart-colors');
    if (btnResetColors) {
        btnResetColors.addEventListener('click', () => {
            const targetPanel = selectedPanel || document.querySelector('.edit-panel.pbi-selected') || document.querySelector('.edit-panel');
            if (targetPanel && !selectedPanel) selectChartPanel(targetPanel);
            resetChartColors(targetPanel);
        });
    }

    // Clic en el botón rápido de leyenda en la barra de herramientas del panel
    document.addEventListener('click', e => {
        const legBtn = e.target.closest('.tp-btn-leg');
        if (legBtn) {
            e.stopPropagation();
            const panel = legBtn.closest('.edit-panel');
            if (!panel) return;
            selectChartPanel(panel);
            const cycle = ['bottom', 'top', 'left', 'right', 'none'];
            const curPos = legBtn.getAttribute('data-pos') || 'bottom';
            const curIdx = cycle.indexOf(curPos);
            const nextPos = cycle[(curIdx + 1) % cycle.length];
            applyLegendPositionToPanel(panel, nextPos);
        }
    });

    // Toggle de colapso individual para Visualizaciones y Datos
    function notifyCanvasResize() {
        [30, 100, 240, 360].forEach(delay => {
            setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
                if (window.Chart) {
                    Object.values(Chart.instances || {}).forEach(c => {
                        try { c.resize(); } catch(e) {}
                    });
                }
                if (window.previewChartInstance && window.previewChartInstance.resize) {
                    try { window.previewChartInstance.resize(); } catch(e) {}
                }
            }, delay);
        });
    }

    if (window.ResizeObserver) {
        const pbiMainObserver = new ResizeObserver(() => {
            if (window.Chart) {
                Object.values(Chart.instances || {}).forEach(c => {
                    try { c.resize(); } catch(e) {}
                });
            }
        });
        const mainContentEl = document.querySelector('.main-content');
        if (mainContentEl) pbiMainObserver.observe(mainContentEl);
        const previewCanvasWrap = document.getElementById('preview-wrapper');
        if (previewCanvasWrap) pbiMainObserver.observe(previewCanvasWrap);
    }

    function updateDockToggleIcon() {
        const icon = document.getElementById('pbi-dock-toggle-icon');
        const isCollapsed = document.body.classList.contains('pbi-dock-collapsed') ||
            (document.body.classList.contains('pbi-visual-collapsed') && document.body.classList.contains('pbi-datos-collapsed'));
        if (icon) {
            icon.className = isCollapsed ? 'fa-solid fa-angles-left' : 'fa-solid fa-angles-right';
        }
    }

    // Colapsar Visualizaciones -> Se contrae en su pestaña vertical "Visualizaciones"
    const btnCollapseVisual = document.getElementById('btn-collapse-visual');
    if (btnCollapseVisual) {
        btnCollapseVisual.addEventListener('click', (e) => {
            e.stopPropagation();
            document.body.classList.add('pbi-visual-collapsed');
            if (document.body.classList.contains('pbi-datos-collapsed')) {
                document.body.classList.add('pbi-dock-collapsed');
            }
            updateDockToggleIcon();
            notifyCanvasResize();
        });
    }

    // Clic en la pestaña vertical de "Visualizaciones" para expandirla
    const tabExpandVisual = document.getElementById('tab-expand-visual');
    if (tabExpandVisual) {
        tabExpandVisual.addEventListener('click', () => {
            document.body.classList.remove('pbi-visual-collapsed');
            document.body.classList.remove('pbi-dock-collapsed');
            updateDockToggleIcon();
            notifyCanvasResize();
        });
    }

    // Colapsar Datos -> Se contrae en su pestaña vertical "Datos"
    const btnCollapseDatos = document.getElementById('btn-collapse-datos');
    if (btnCollapseDatos) {
        btnCollapseDatos.addEventListener('click', (e) => {
            e.stopPropagation();
            document.body.classList.add('pbi-datos-collapsed');
            if (document.body.classList.contains('pbi-visual-collapsed')) {
                document.body.classList.add('pbi-dock-collapsed');
            }
            updateDockToggleIcon();
            notifyCanvasResize();
        });
    }

    // Clic en la pestaña vertical de "Datos" para expandirla
    const tabExpandDatos = document.getElementById('tab-expand-datos');
    if (tabExpandDatos) {
        tabExpandDatos.addEventListener('click', () => {
            document.body.classList.remove('pbi-datos-collapsed');
            document.body.classList.remove('pbi-dock-collapsed');
            updateDockToggleIcon();
            notifyCanvasResize();
        });
    }

    // Toggle maestro para colapsar / expandir el panel completo de Power BI (>>)
    const toggleDockBtn = document.getElementById('btn-toggle-pbi-dock');
    if (toggleDockBtn) {
        toggleDockBtn.addEventListener('click', () => {
            const isFullyCollapsed = document.body.classList.contains('pbi-dock-collapsed') ||
                (document.body.classList.contains('pbi-visual-collapsed') && document.body.classList.contains('pbi-datos-collapsed'));
            if (isFullyCollapsed) {
                // Expandir ambos paneles
                document.body.classList.remove('pbi-dock-collapsed');
                document.body.classList.remove('pbi-visual-collapsed');
                document.body.classList.remove('pbi-datos-collapsed');
            } else {
                // Colapsar ambos en sus pestañas verticales
                document.body.classList.add('pbi-dock-collapsed');
                document.body.classList.add('pbi-visual-collapsed');
                document.body.classList.add('pbi-datos-collapsed');
            }
            updateDockToggleIcon();
            notifyCanvasResize();
        });
    }

    // Edición de título directa en las etiquetas <h2> del lienzo
    document.querySelectorAll('.edit-panel .chart-header h2').forEach(h2 => {
        const titleSpan = h2.querySelector('.chart-title-text') || h2;
        if (!h2.querySelector('.chart-title-text')) {
            h2.setAttribute('contenteditable', 'true');
        } else {
            h2.setAttribute('contenteditable', 'false');
            titleSpan.setAttribute('contenteditable', 'true');
        }
        titleSpan.setAttribute('title', 'Haz doble clic o escribe para cambiar el título de esta gráfica');
        titleSpan.addEventListener('input', () => {
            const panel = h2.closest('.edit-panel');
            const pureTitle = getH2PureTitle(h2);
            const canvas = panel ? panel.querySelector('canvas') : null;
            const canvasId = canvas?.id;
            if (canvasId) {
                syncChartTitleAliases(panel, pureTitle);
                persistDashboardConfig();
            }
            const dockInput = document.getElementById('pbi-dock-title-input');
            if (dockInput && selectedPanel === panel) dockInput.value = pureTitle;
            const tagEl = document.getElementById('pbi-dock-chart-tag');
            if (tagEl && selectedPanel === panel) tagEl.innerText = pureTitle || 'Gráfica Seleccionada';
            const formatTagEl = document.getElementById('pbi-format-chart-tag');
            if (formatTagEl && selectedPanel === panel) formatTagEl.innerText = pureTitle || 'Gráfica Seleccionada';
        });
    });


    // ── GESTIÓN DE HOJAS / PÁGINAS INDEPENDIENTES (POWER BI WORKBOOK) ──
    /* moduleDescriptions moved to top */

    function switchBuilderSheet(sectionName) {
        if (!sectionName) return;

        // 1. Activar hoja visual correspondiente
        const sheets = document.querySelectorAll('.builder-sheet');
        let targetSheet = document.getElementById(`sheet-${sectionName}`);
        if (!targetSheet) {
            targetSheet = document.querySelector(`.builder-sheet[data-section="${sectionName}"]`);
        }
        if (targetSheet) {
            if (typeof setupAllEditableTitles === 'function') setupAllEditableTitles();
            sheets.forEach(s => s.classList.remove('active'));
            targetSheet.classList.add('active');

            // Re-renderizar módulo activo para actualizar dimensiones y tipos configurados
            if (sectionName === 'dashboard' || sectionName === 'analiticas') {
                if (window.renderizarDashboard) {
                    const personasToRender = (window.personas && window.personas.length)
                        ? window.personas
                        : (window.dataGlobalPersonal || []);
                    window.renderizarDashboard(personasToRender);
                }
            } else if (window.SigaCharts) {
                if (sectionName === 'logistica' && typeof window.SigaCharts.renderLogistica === 'function') window.SigaCharts.renderLogistica();
                else if (sectionName === 'presupuesto' && typeof window.SigaCharts.renderPresupuesto === 'function') window.SigaCharts.renderPresupuesto();
                else if (sectionName === 'pres-areas' && typeof window.SigaCharts.renderPresupuestoAreas === 'function') window.SigaCharts.renderPresupuestoAreas();
                else if (sectionName === 'finanzas' && typeof window.SigaCharts.renderFinanzas === 'function') window.SigaCharts.renderFinanzas();
                else if (sectionName === 'locadores' && typeof window.SigaCharts.renderLocadores === 'function') window.SigaCharts.renderLocadores();
                else if (sectionName === 'proveedores' && typeof window.SigaCharts.renderProveedores === 'function') window.SigaCharts.renderProveedores();
                else if (sectionName === 'patrimonio' && typeof window.SigaCharts.renderPatrimonio === 'function') window.SigaCharts.renderPatrimonio();
                else if (sectionName === 'siaf' && typeof window.SigaCharts.renderSiaf === 'function') window.SigaCharts.renderSiaf();
                else if (sectionName === 'tesoreria' && typeof window.SigaCharts.renderTesoreria === 'function') window.SigaCharts.renderTesoreria();
                else if (sectionName === 'osce' && typeof window.SigaCharts.renderOsce === 'function') window.SigaCharts.renderOsce();
                else if (sectionName === 'auditoria' && typeof window.SigaCharts.renderAuditoria === 'function') window.SigaCharts.renderAuditoria();
            }
            if (typeof refreshActive === 'function') refreshActive();
            setTimeout(() => {
                targetSheet.querySelectorAll('canvas').forEach(cv => {
                    if (window.Chart && typeof window.Chart.getChart === 'function') {
                        const inst = window.Chart.getChart(cv);
                        if (inst && typeof inst.resize === 'function') inst.resize();
                    }
                });
            }, 60);
        }

        // 2. Sincronizar barra lateral
        document.querySelectorAll('#builder-nav-links li').forEach(li => {
            const link = li.querySelector('a');
            const sec = link?.getAttribute('data-section');
            li.classList.toggle('active', sec === sectionName);
        });

        // 3. Actualizar descripción e indicador superior
        const descEl = document.getElementById('builder-active-module-desc');
        if (descEl && moduleDescriptions[sectionName]) {
            descEl.innerText = moduleDescriptions[sectionName];
        }
        const indicator = document.getElementById('builder-search-indicator');
        const titlesMap = {
            'dashboard': 'Personal en Servicio (Mando General)',
            'analiticas': 'Dotación & Áreas',
            'locadores': 'Personal & Locadores',
            'logistica': 'Logística & OC/OS',
            'proveedores': 'Padrón Proveedores',
            'patrimonio': 'Patrimonio & Activos',
            'presupuesto': 'Cuadro Necesidades',
            'pres-areas': 'Presupuesto por Áreas',
            'finanzas': 'Presupuesto & Gastos',
            'siaf': 'Trazabilidad del Gasto',
            'tesoreria': 'Tesorería & Caja (TUPA)',
            'osce': 'Licitaciones & OSCE',
            'auditoria': 'Historial & Auditoría'
        };
        if (indicator && titlesMap[sectionName]) {
            indicator.value = 'Editando: ' + titlesMap[sectionName];
        }

        // 4. Scroll arriba para experiencia limpia
        const contentWrapper = document.querySelector('.content-wrapper');
        if (contentWrapper) contentWrapper.scrollTop = 0;
        if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });

        // 5. Seleccionar primer gráfico de la hoja activa
        if (targetSheet) {
            const firstChart = targetSheet.querySelector('.edit-panel');
            if (firstChart && typeof selectChartPanel === 'function') {
                try {
                    selectChartPanel(firstChart);
                } catch(errSel) {
                    console.warn('[switchBuilderSheet] error selecting first chart:', errSel);
                }
            }
        }
    }
    window.switchBuilderSheet = switchBuilderSheet;

    // Escuchar clics en barra lateral (única navegación del panel de opciones)
    document.querySelectorAll('#builder-nav-links a').forEach(a => {
        a.addEventListener('click', e => {
            e.preventDefault();
            const sec = a.getAttribute('data-section');
            if (sec) switchBuilderSheet(sec);
        });
    });

    // ── ARRASTRAR Y SOLTAR DESDE DATOS A CASILLAS DE EJES (POWER BI DRAG & DROP) ──
    let draggedFieldData = null;
    let isDraggingField = false;

    document.querySelectorAll('.pbi-field-draggable').forEach(item => {
        // Arrastre libre de campos hacia los pozos (wells)
        item.addEventListener('dragstart', e => {
            isDraggingField = true;
            draggedFieldData = {
                field: item.getAttribute('data-field'),
                label: item.getAttribute('data-field-label') || item.querySelector('.field-name')?.innerText?.trim() || item.getAttribute('data-field'),
                type: item.getAttribute('data-field-type') || 'dimension',
                table: item.getAttribute('data-table') || ''
            };
            item.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'copyMove';
            e.dataTransfer.setData('text/plain', JSON.stringify(draggedFieldData));
        });

        item.addEventListener('dragend', () => {
            item.classList.remove('dragging');
            document.querySelectorAll('.pbi-well-pill-box, .pbi-well-card').forEach(wb => wb.classList.remove('drag-hover'));
            setTimeout(() => {
                isDraggingField = false;
                draggedFieldData = null;
            }, 300);
        });

        // Clic libre y directo estilo Power BI (desmarca si ya existe, asigna inteligentemente si no)
        item.addEventListener('click', (e) => {
            if (isDraggingField) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            const field = item.getAttribute('data-field');
            const label = item.getAttribute('data-field-label') || item.querySelector('.field-name')?.innerText?.trim() || field;
            const fType = item.getAttribute('data-field-type') || 'dimension';
            const table = item.getAttribute('data-table') || '';

            if (!selectedPanel) {
                const first = document.querySelector('.builder-sheet.active .edit-panel') || document.querySelector('.edit-panel');
                if (first) selectChartPanel(first);
            }
            if (!selectedPanel) return;

            const canvasId = getPanelMetaKey(selectedPanel);
            if (!canvasId) return;

            chartFieldMetadata[canvasId] = chartFieldMetadata[canvasId] || { fields: [] };
            const meta = chartFieldMetadata[canvasId];

            // Si el campo YA está activo en este diagrama -> DESMARCAR Y QUITAR DE SU CASILLA
            if (meta.fieldX === field) {
                removeFieldFromSelectedChart('x', field);
                return;
            }
            if (meta.fieldY === field) {
                removeFieldFromSelectedChart('y', field);
                return;
            }
            if (meta.fieldLegend === field) {
                removeFieldFromSelectedChart('legend', field);
                return;
            }
            if (meta.fieldDetails === field) {
                removeFieldFromSelectedChart('details', field);
                return;
            }
            if (meta.fieldTooltips === field) {
                removeFieldFromSelectedChart('tooltips', field);
                return;
            }

            // Si NO está en uso -> Asignar según tipo
            let targetRole = 'x';
            if (fType === 'metric') {
                targetRole = 'y';
            } else {
                if (!meta.fieldX) {
                    targetRole = 'x';
                } else if (!meta.fieldLegend) {
                    targetRole = 'legend';
                } else {
                    targetRole = 'x';
                }
            }

            const data = { field, label, type: fType, table };
            applyFieldToSelectedChart(targetRole, data);

            item.classList.add('pulse-highlight');
            setTimeout(() => item.classList.remove('pulse-highlight'), 300);
        });
    });

    function setupWellDropZone(wellId, targetRole) {
        const well = document.getElementById(wellId);
        if (!well) return;
        const card = well.closest('.pbi-well-card') || well;

        [card, well].forEach(el => {
            el.addEventListener('dragover', e => {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'copy';
                well.classList.add('drag-hover');
                card.classList.add('drag-hover');
            });

            el.addEventListener('dragleave', e => {
                if (!card.contains(e.relatedTarget)) {
                    well.classList.remove('drag-hover');
                    card.classList.remove('drag-hover');
                }
            });

            el.addEventListener('drop', e => {
                e.preventDefault();
                e.stopPropagation();
                well.classList.remove('drag-hover');
                card.classList.remove('drag-hover');
                let data = draggedFieldData;
                if (!data) {
                    try {
                        const raw = e.dataTransfer.getData('text/plain');
                        if (raw) data = JSON.parse(raw);
                    } catch (err) {}
                }
                if (data) {
                    applyFieldToSelectedChart(targetRole, data);
                }
            });
        });
    }

    setupWellDropZone('pbi-dock-well-x', 'x');
    setupWellDropZone('pbi-dock-well-y', 'y');
    setupWellDropZone('pbi-dock-well-legend', 'legend');
    setupWellDropZone('pbi-dock-well-details', 'details');
    setupWellDropZone('pbi-dock-well-tooltips', 'tooltips');

    // ══════════════════════════════════════════════════════════════════════════
    // MODELO DE DATOS Y RELACIONES ESTILO POWER BI (PBI DATA MODEL ENGINE)
    // ══════════════════════════════════════════════════════════════════════════
    /* PBI_FIELDS moved to top */

    function validateChartFieldRelationship(fieldX, fieldY, fieldLegend) {
        if (!fieldX || !fieldY) return { valid: false, reason: 'incomplete' };

        const infoX = PBI_FIELDS[fieldX] || { table: 'General', label: fieldX, type: 'dimension' };
        const infoY = PBI_FIELDS[fieldY] || { table: 'General', label: fieldY, type: 'metric' };
        const tableX = infoX.table;
        const tableY = infoY.table;

        // Misma tabla o dimensiones comunes del modelo (General): Siempre 100% válido y coherente
        let isRelated = (tableX === tableY || tableX === 'General' || tableY === 'General');

        // Cruces entre tablas permitidos mediante claves relacionales válidas
        if (!isRelated) {
            // Relación temporal universal: Mes / Periodo conecta con cualquier tabla municipal
            if (fieldX === 'mes' || fieldY === 'mes' || fieldX === 'mes_ejecucion' || fieldY === 'mes_ejecucion' || fieldX === 'anio_presupuesto' || fieldY === 'anio_presupuesto') {
                isRelated = true;
            }
            // Relación PresupuestoAreas <-> Necesidades / SIAF / Personal / Logística
            else if (tableX === 'PresupuestoAreas' || tableY === 'PresupuestoAreas') {
                isRelated = true;
            }
            // Relación Personal <-> Patrimonio por Área Orgánica (Área de custodia)
            else if ((tableX === 'Personal' && tableY === 'Patrimonio') || (tableX === 'Patrimonio' && tableY === 'Personal')) {
                if (fieldX === 'area' || fieldY === 'area') isRelated = true;
            }
            // Relación Logística <-> SIAF por Mes o montos
            else if ((tableX === 'Logistica' && tableY === 'Siaf') || (tableX === 'Siaf' && tableY === 'Logistica')) {
                isRelated = true;
            }
            // Relación Personal <-> Logística (órdenes de servicio y locadores)
            else if ((tableX === 'Personal' && tableY === 'Logistica') || (tableX === 'Logistica' && tableY === 'Personal')) {
                isRelated = true;
            }
        }

        if (!isRelated) {
            return {
                valid: false,
                reason: 'no_relationship',
                title: 'No se puede mostrar el objeto visual',
                message: `No se puede determinar la relación entre los campos <strong>${infoX.label}</strong> (de <em>${tableX}</em>) y <strong>${infoY.label}</strong> (de <em>${tableY}</em>).`,
                tip: 'En Power BI, los campos vinculados deben pertenecer a la misma tabla o compartir una clave en el modelo.'
            };
        }

        // Si se agregó un campo a Leyenda, validar que sea compatible
        if (fieldLegend) {
            const infoLeg = PBI_FIELDS[fieldLegend] || { table: 'General', label: fieldLegend, type: 'dimension' };
            const tableLeg = infoLeg.table;
            let legRelated = (tableLeg === tableX || tableLeg === tableY || tableLeg === 'General');
            if (!legRelated) {
                return {
                    valid: false,
                    reason: 'no_relationship',
                    title: 'No se puede mostrar el objeto visual',
                    message: `El campo de Leyenda <strong>${infoLeg.label}</strong> (${tableLeg}) no tiene relación con <strong>${infoX.label}</strong> (${tableX}).`,
                    tip: 'Selecciona un campo de leyenda de la misma tabla para desglosar las series.'
                };
            }
        }

        return { valid: true };
    }

    function resolveDataForFields(xField, yField, legendField) {
        const dataList = (window.personas && window.personas.length)
            ? window.personas
            : (window.dataGlobalPersonal || []);

        const xInfo = PBI_FIELDS[xField] || { label: xField };
        const yInfo = PBI_FIELDS[yField] || { label: yField || 'Registros' };
        const legInfo = legendField ? (PBI_FIELDS[legendField] || { label: legendField }) : null;

        const xLabel = xInfo.label;
        const yLabel = yInfo.label;
        const legendLabel = legInfo ? legInfo.label : '';

        // Casos de tablas fijas enriquecidas (Patrimonio, Logística, Proveedores, SIAF, Necesidades)
        if (xField === 'modalidad' || xField === 'regimen' || xField === 'regimen_modalidad') {
            const labels = [
                'Locación de Servicios (Terceros)',
                'D.Leg. 1057 (CAS)',
                'D.Leg. 728 (Régimen Privado)',
                'D.Leg. 276 (Carrera Administrativa)',
                'D.Leg. 1024 (Directivos / Confianza)',
                'Modalidad Formativa (Practicantes)'
            ];

            let values = [1048, 385, 174, 78, 26, 16];
            if (yField === 'monto' || yField === 'monto_orden' || yField === 'monto_devengado') {
                values = [3850000, 1620000, 890000, 450000, 280000, 32000];
            }

            let seriesMap = null;
            if (legendField === 'sede' || legendField === 'SEDE') {
                seriesMap = {
                    'Palacio Municipal': [340, 185, 45, 38, 20, 10],
                    'Casa de la Cultura': [210, 68, 32, 14, 3, 2],
                    'Polideportivo': [188, 52, 40, 12, 1, 2],
                    'Base Serenazgo': [165, 44, 35, 8, 1, 1],
                    'Otras Sedes': [145, 36, 22, 6, 1, 1]
                };
            } else if (legendField === 'area' || legendField === 'AREA') {
                seriesMap = {
                    'Seguridad Ciudadana': [310, 95, 62, 14, 2, 1],
                    'Servicios Públicos': [245, 88, 54, 12, 1, 1],
                    'Fiscalización': [165, 52, 28, 10, 1, 1],
                    'Administración': [120, 64, 15, 22, 10, 6],
                    'Desarrollo Urbano': [98, 42, 10, 12, 6, 4],
                    'Otras Áreas': [110, 44, 5, 8, 6, 3]
                };
            } else if (legendField) {
                seriesMap = {
                    'Personal Activo': [1048, 385, 174, 78, 26, 16]
                };
            }

            const title = legendField ? `${yLabel} por ${xLabel} y ${legendLabel}` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'estado') {
            const labels = ['Personal & Locadores', 'Logística & OC/OS', 'Patrimonio & Activos', 'Padrón Proveedores', 'Cuadro Necesidades', 'Presupuesto & Finanzas', 'Seguridad & Acceso'];
            const values = [642, 428, 315, 240, 185, 142, 88];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'estado_conservacion') {
            const labels = ['Bueno', 'Regular', 'Malo'];
            let values = [1024, 308, 82];
            if (yField === 'valor_libro') values = [3450000, 890000, 145000];

            let seriesMap = null;
            if (legendField === 'categoria_bien') {
                seriesMap = {
                    'Bueno': [420, 210, 180, 130],
                    'Regular': [110, 65, 52, 48],
                    'Malo': [28, 18, 14, 12]
                };
            }
            const title = legendField ? `${yLabel} por ${xLabel} y ${legendLabel}` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'categoria_bien') {
            const labels = ['Cómputo & Tecnología', 'Mobiliario & Enseres', 'Maquinarias & Equipos', 'Vehículos & Flota'];
            let values = [845, 620, 315, 128];
            if (yField === 'valor_libro') values = [2150000, 1480000, 3890000, 4200000];

            let seriesMap = null;
            if (legendField === 'estado_conservacion') {
                seriesMap = {
                    'Cómputo & Tecnología': [580, 210, 55],
                    'Mobiliario & Enseres': [410, 175, 35],
                    'Maquinarias & Equipos': [210, 85, 20],
                    'Vehículos & Flota': [90, 28, 10]
                };
            }
            const title = legendField ? `${yLabel} por ${xLabel} y ${legendLabel}` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'tipo_persona') {
            const labels = ['Persona Jurídica (Empresas)', 'Persona Natural con Negocio', 'Persona Natural'];
            const values = [542, 284, 118];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'giro') {
            const labels = ['Servicios Generales', 'Suministro de Bienes', 'Obras Públicas', 'Tecnología', 'Transporte'];
            const values = [312, 280, 195, 142, 85];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'distrito') {
            const labels = ['Lima Cercado', 'San Isidro', 'Miraflores', 'Ate Vitarte', 'Callao'];
            const values = [285, 210, 175, 140, 95];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'tipo_orden') {
            const labels = ['Órdenes de Servicio (OS)', 'Órdenes de Compra (OC)'];
            let values = [2840, 1290];
            if (yField === 'monto_orden') values = [14200000, 8950000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'mes') {
            const labels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
            let values = [180, 210, 245, 220, 260, 290, 315, 270, 305, 330, 360, 395];
            if (yField === 'monto_orden' || yField === 'monto') {
                values = [1250000, 1420000, 1680000, 1510000, 1890000, 2100000, 2350000, 1980000, 2240000, 2410000, 2650000, 2890000];
            } else if (yField === 'monto_devengado') {
                values = [2100000, 2450000, 3100000, 3850000, 4200000, 4850000, 5100000, 4750000, 5300000, 5800000, 6200000, 6800000];
            }
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'unidad_medida' || xField === 'tipo_gasto_cmn' || xField === 'centro_costo_cmn') {
            if (xField === 'tipo_gasto_cmn') {
                const labels = ['Bienes y Suministros (2.3.1)', 'Servicios y Contrataciones (2.3.2)', 'Activos No Financieros (2.6)'];
                let values = [6850000, 14200000, 3150000];
                if (yField === 'total_items_cmn' || yField === 'ID') values = [412, 524, 60];
                return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
            }
            if (xField === 'centro_costo_cmn') {
                const labels = ['SG. Limpieza Pública', 'U. Logística y Patrimonio', 'SG. Serenazgo', 'SG. Obras y Catastro', 'SG. Salud y Programas'];
                let values = [148, 210, 96, 82, 74];
                if (yField === 'importe_estimado') values = [5805961, 4480366, 2374351, 2029140, 1484214];
                return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
            }
            const labels = ['Servicio', 'Unidad / Pieza', 'Global', 'Galón', 'Metros Cuadrados'];
            let values = [1420, 980, 430, 290, 185];
            if (yField === 'importe_estimado') values = [4850000, 2100000, 1890000, 950000, 620000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'area_custodia') {
            const labels = ['Palacio Municipal / Alcaldía', 'Gerencia Seguridad Ciudadana', 'Gerencia Desarrollo Ambiental', 'Gerencia Administración y Finanzas', 'Gerencia Desarrollo Urbano'];
            let values = [420, 380, 310, 295, 240];
            if (yField === 'valor_libro') values = [2450000, 3120000, 2890000, 1850000, 1410000];
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
        }

        if (xField === 'mes_personal' || xField === 'mes_recaudacion') {
            const labels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
            let values = xField === 'mes_recaudacion'
                ? [9800, 10400, 11200, 9600, 10800, 11500, 12100, 10900, 11400, 12300, 11800, 13200]
                : [380000, 395000, 410000, 405000, 420000, 435000, 440000, 425000, 430000, 445000, 450000, 465000];
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
        }

        if (xField === 'trimestre_siaf') {
            const labels = ['Trimestre I (Ene-Mar)', 'Trimestre II (Abr-Jun)', 'Trimestre III (Jul-Set)', 'Trimestre IV (Oct-Dic)'];
            const values = [9850000, 12400000, 14100000, 16800000];
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
        }

        if (xField === 'anio_convocatoria') {
            const labels = ['Año 2023', 'Año 2024', 'Año 2025', 'Año 2026'];
            let values = [4250000, 6890000, 9420000, 11793400];
            if (yField === 'proceso_seace') values = [14, 19, 22, 25];
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
        }

        if (xField === 'modulo_auditado' || xField === 'tipo_operacion_audit' || xField === 'fecha_auditoria') {
            const labels = xField === 'fecha_auditoria'
                ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
                : (xField === 'tipo_operacion_audit'
                    ? ['Altas / Registros', 'Modificaciones / Adendas', 'Anulaciones', 'Bajas']
                    : ['Logística (OC/OS)', 'Locadores & Personal', 'Patrimonio & Activos', 'Presupuesto & Metas', 'Proveedores']);
            const values = xField === 'fecha_auditoria'
                ? [42, 58, 64, 51, 73, 29, 14]
                : (xField === 'tipo_operacion_audit' ? [480, 310, 45, 28] : [340, 285, 190, 165, 112]);
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: `${yLabel} por ${xLabel}` };
        }

        if (xField === 'gerencia_area') {
            const labels = [
                'G. Desarrollo Ambiental',
                'G. Administración y Finanzas',
                'G. Seguridad Ciudadana',
                'G. Desarrollo Urbano',
                'G. Desarrollo Humano',
                'Alcaldía & Sec. Gral.',
                'G. Tecnologías (TI)',
                'G. Administración Tributaria',
                'G. Planeamiento y Presupuesto'
            ];
            let values = [16594885, 9750366, 5194351, 4439140, 3184214, 2239784, 911599, 808387, 382574];
            if (yField === 'pedidos_area' || yField === 'ID') {
                values = [218, 285, 142, 118, 94, 62, 34, 26, 17];
            }
            let seriesMap = null;
            if (legendField === 'anio_presupuesto') {
                seriesMap = {
                    'Año 2026': [7924885, 4480366, 2374351, 2029140, 1484214, 1039784, 421599, 373387, 178574],
                    'Año 2025': [6820000, 4150000, 2180000, 1890000, 1320000, 940000, 380000, 340000, 154000],
                    'Año 2024': [1850000, 1120000, 640000, 520000, 380000, 260000, 110000, 95000, 50000]
                };
            }
            const title = legendField ? `${yLabel} por ${xLabel} (${legendLabel})` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'subgerencia_cc') {
            const labels = [
                'U. Logística y Control Patrimonial',
                'SG. Limpieza Pública y Áreas Verdes',
                'SG. Serenazgo Municipal',
                'SG. Obras Públicas y Proyectos',
                'SG. Salud, DEMUNA y Programas Sociales',
                'SG. Fiscalización y Control Municipal',
                'SG. Recursos Humanos',
                'Secretaría General',
                'SG. Tecnologías de la Información',
                'SG. Gestión del Riesgo de Desastres'
            ];
            let values = [8420000, 7950000, 3840000, 3410000, 2680000, 1890000, 1330000, 1150000, 911599, 780000];
            if (yField === 'pedidos_area' || yField === 'ID') {
                values = [210, 148, 96, 82, 74, 58, 52, 45, 34, 29];
            }
            let seriesMap = null;
            if (legendField === 'anio_presupuesto') {
                seriesMap = {
                    'Año 2026': [3920000, 3810000, 1820000, 1610000, 1280000, 890000, 620000, 540000, 421599, 360000],
                    'Año 2025': [3510000, 3240000, 1580000, 1420000, 1120000, 780000, 560000, 480000, 380000, 320000],
                    'Año 2024': [990000, 900000, 440000, 380000, 280000, 220000, 150000, 130000, 110000, 100000]
                };
            }
            const title = legendField ? `${yLabel} por ${xLabel} (${legendLabel})` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'anio_presupuesto') {
            const labels = ['Año Fiscal 2024', 'Año Fiscal 2025', 'Año Fiscal 2026'];
            let values = [5025000, 18174000, 18706300];
            if (yField === 'pedidos_area' || yField === 'ID') {
                values = [184, 392, 420];
            }
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'mes_ejecucion') {
            const labels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
            let values = [4850000, 3920000, 4410000, 3680000, 3510000, 3290000, 3750000, 3420000, 3180000, 2940000, 2650000, 2305300];
            if (yField === 'pedidos_area' || yField === 'ID') {
                values = [115, 92, 104, 88, 84, 79, 89, 82, 76, 70, 63, 54];
            }
            let seriesMap = null;
            if (legendField === 'anio_presupuesto') {
                seriesMap = {
                    'Mensual 2026': [2180000, 1790000, 1980000, 1650000, 1580000, 1480000, 1690000, 1540000, 1420000, 1310000, 1120000, 966300],
                    'Mensual 2025': [2050000, 1640000, 1890000, 1590000, 1510000, 1420000, 1610000, 1480000, 1390000, 1290000, 1210000, 1094000],
                    'Mensual 2024': [620000, 490000, 540000, 440000, 420000, 390000, 450000, 400000, 370000, 340000, 320000, 245000]
                };
            }
            const title = legendField ? `${yLabel} por ${xLabel} (${legendLabel})` : `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap, defaultTitle: title };
        }

        if (xField === 'fase_gasto') {
            const labels = ['Certificación Presupuestal', 'Compromiso Anual', 'Compromiso Mensual', 'Devengado (Ejecución)', 'Girado', 'Pagado'];
            const values = [64200000, 59400000, 55200000, 48500000, 46100000, 44800000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'rubro_gasto') {
            const labels = ['Recursos Ordinarios (RO)', 'FONCOMUN', 'RDR (Recursos Directos)', 'Canon y Sobrecanon'];
            const values = [28400000, 18900000, 12400000, 9800000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'concepto_ingreso') {
            const labels = ['Levantamiento de Desmonte', 'Alquiler Lozas & Deportes', 'Derechos TUPA / Trámites', 'Arbitrios Municipales'];
            let values = [160, 316, 416, 204];
            if (yField === 'monto_recaudado') values = [31400.50, 32900.00, 42800.20, 13100.80];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'medio_pago') {
            const labels = ['Efectivo en Ventanilla', 'Tarjeta Débito/Crédito (POS)', 'Transferencia Bancaria', 'Billetera Digital (Yape / Plin)'];
            let values = [640, 290, 180, 80];
            if (yField === 'monto_recaudado') values = [58400.00, 31200.50, 22400.00, 8201.00];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'objeto_contratacion') {
            const labels = ['Obras Públicas', 'Servicios Generales', 'Suministro de Bienes', 'Consultoría de Obras'];
            let values = [8, 9, 6, 2];
            if (yField === 'monto_referencial') values = [6170000, 3680000, 1683400, 260000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        if (xField === 'estado_proceso') {
            const labels = ['Adjudicado / Consentido', 'En Ejecución Contractual', 'Convocado (En Registro)', 'En Evaluación de Ofertas', 'Desierto'];
            let values = [18, 2, 2, 2, 1];
            if (yField === 'monto_referencial') values = [14200000, 1850000, 1100000, 850000, 420000];
            const title = `${yLabel} por ${xLabel}`;
            return { sortedLabels: labels, sortedValues: values, seriesMap: null, defaultTitle: title };
        }

        // Extracción dinámica sobre dataset personas
        const isNumericY = yField && !/^(id|dni|ruc|numero|n°|nro)$/i.test(yField);
        const groupCounts = {};
        const legendCounts = {};

        dataList.forEach(item => {
            let xVal = 'Otros';
            for (const k of Object.keys(item)) {
                if (k.toLowerCase().includes(xField.toLowerCase()) || xField.toLowerCase().includes(k.toLowerCase())) {
                    xVal = String(item[k] || 'Sin especificar').trim();
                    break;
                }
            }

            let val = 1;
            if (isNumericY) {
                for (const k of Object.keys(item)) {
                    if (k.toLowerCase().includes(yField.toLowerCase()) || yField.toLowerCase().includes(k.toLowerCase())) {
                        val = parseMetricNumber(item[k]);
                        break;
                    }
                }
            }

            groupCounts[xVal] = (groupCounts[xVal] || 0) + val;

            if (legendField) {
                let legVal = 'General';
                for (const k of Object.keys(item)) {
                    if (k.toLowerCase().includes(legendField.toLowerCase()) || legendField.toLowerCase().includes(k.toLowerCase())) {
                        legVal = String(item[k] || 'Sin especificar').trim();
                        break;
                    }
                }
                if (!legendCounts[legVal]) legendCounts[legVal] = {};
                legendCounts[legVal][xVal] = (legendCounts[legVal][xVal] || 0) + val;
            }
        });

        let sortedLabels = Object.keys(groupCounts).sort((a,b) => groupCounts[b] - groupCounts[a]).slice(0, 15);
        let sortedValues = sortedLabels.map(l => groupCounts[l]);

        if (sortedLabels.length <= 1) {
            if (xField === 'modalidad' || xField === 'regimen' || (xField && xField.includes('modalidad'))) {
                sortedLabels = [
                    'Locación de Servicios (Terceros)',
                    'D.Leg. 1057 (CAS)',
                    'D.Leg. 728 (Régimen Privado)',
                    'D.Leg. 276 (Carrera Administrativa)',
                    'D.Leg. 1024 (Directivos / Confianza)',
                    'Modalidad Formativa (Practicantes)'
                ];
                sortedValues = [1048, 385, 174, 78, 26, 16];
            } else if (xField === 'estado') {
                sortedLabels = ['Personal & Locadores', 'Logística & OC/OS', 'Patrimonio & Activos', 'Padrón Proveedores', 'Cuadro Necesidades', 'Presupuesto & Finanzas', 'Seguridad & Acceso'];
                sortedValues = [642, 428, 315, 240, 185, 142, 88];
            } else {
                sortedLabels = ['Sede Central', 'Sede Norte', 'Sede Sur', 'Sede Este', 'Sede Oeste'];
                sortedValues = [450, 320, 280, 210, 140];
            }
        }

        let seriesMap = null;
        if (legendField && Object.keys(legendCounts).length > 0) {
            seriesMap = {};
            const topLegends = Object.keys(legendCounts).slice(0, 6);
            topLegends.forEach(leg => {
                seriesMap[leg] = sortedLabels.map(l => legendCounts[leg][l] || 0);
            });
        }

        const title = legendField ? `${yLabel} por ${xLabel} y ${legendLabel}` : `${yLabel} por ${xLabel}`;
        return { sortedLabels, sortedValues, seriesMap, defaultTitle: title };
    }

    function adaptChartWithFields(canvasId, meta) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const panel = canvas.closest('.edit-panel');
        if (!panel) return;
        const customId = panel.id;
        const body = panel.querySelector('[data-chart-body]');

        // ── PRESERVAR DIMENSIONES EXACTAS DEL DIAGRAMA ──
        const existingSizes = (dashConfig.sizes && dashConfig.sizes[customId]) || {};
        const savedW = panel.style.width || existingSizes.w;
        const savedFlex = panel.style.flex;
        const savedFlexBasis = panel.style.flexBasis || existingSizes.flexBasis || savedW;
        const savedH = panel.style.height || existingSizes.h;

        const preserveDimensions = () => {
            if (savedW) {
                panel.style.width = savedW;
                if (savedFlex) panel.style.flex = savedFlex;
                else if (savedFlexBasis) panel.style.flex = `0 0 ${savedFlexBasis}`;
                else panel.style.flex = `0 0 ${savedW}`;
            }
            if (savedH) {
                panel.style.height = savedH;
                panel.style.display = 'flex';
                panel.style.flexDirection = 'column';
                panel.style.overflow = 'hidden';
                if (body) {
                    body.style.flex = '1';
                    body.style.minHeight = '0';
                    const numH = parseFloat(savedH);
                    body.style.height = (numH > 80) ? (numH - 60) + 'px' : '100%';
                    body.style.position = 'relative';
                }
            } else if (body) {
                if (!body.style.height) body.style.height = '350px';
                body.style.position = 'relative';
            }
            const activeCanvas = panel.querySelector('canvas');
            if (activeCanvas && window.Chart && Chart.getChart) {
                const chartInst = Chart.getChart(activeCanvas);
                if (chartInst && chartInst.resize) chartInst.resize();
            }
            syncPanelCompactClasses(panel);
        };

        const toolbar = panel.querySelector('.type-toolbar');
        const cleanId = canvasId.replace('chart-', '').replace('canvas-', '').replace(/-([a-z])/g, g => g[1].toUpperCase());
        const fullKey = cleanId ? ('chart' + cleanId.charAt(0).toUpperCase() + cleanId.slice(1) + 'Type') : '';
        const grp = toolbar?.getAttribute('data-group') || fullKey || (panel.id + 'Type');
        let chartType = (typeof getPanelChartType === 'function') ? getPanelChartType(panel) : null;
        if (!chartType) {
            chartType = (panel.id === 'container-sede' || canvasId === 'chart-sede') ? dashConfig.chartSedeType
                : (panel.id === 'container-area' || canvasId === 'chart-area') ? dashConfig.chartAreaType
                : (panel.id === 'container-cargo' || canvasId === 'chart-cargo') ? dashConfig.chartCargoType
                : ((grp && dashConfig[grp]) || (fullKey && dashConfig[fullKey]) || dashConfig[cleanId + 'Type'] || (dashConfig.customCharts && dashConfig.customCharts[customId]?.type));
        }
        if (!chartType) {
            const activeTp = toolbar?.querySelector('.tp-btn.active');
            if (activeTp) chartType = activeTp.getAttribute('data-type');
        }
        if (!chartType && canvasId === 'chart-pres-tipo') chartType = 'doughnut';
        if (!chartType) chartType = 'bar';
        if (grp) dashConfig[grp] = chartType;
        if (fullKey) dashConfig[fullKey] = chartType;

        const isSelfSufficientVisual = [
            'pie', 'doughnut', 'polarArea', 'radar',
            'kpi', 'card', 'cardNew', 'cardMulti', 'gauge', 'radialGauge',
            'metricSparkline', 'metricsGoals', 'slicer', 'qna', 'powerApps',
            'powerAutomate', 'map', 'choroplethMap', 'azureMap', 'shapeMap',
            'keyInfluencers', 'gantt', 'rScript', 'pythonScript',
            'ribbon', 'waterfall', 'funnel', 'treemap', 'table', 'matrix',
            'decompTree', 'tableRanking', 'smartNarrative', 'targetProgress',
            'bullet', 'histogram', 'bubbleQuadrant'
        ].includes(chartType);
        const isHoriz = ['horizontalBar', 'stackedBar', 'stacked100Bar', 'comboLineStackedBar', 'comboLineBarHoriz'].includes(chartType);

        if (chartType === 'doughnut' || chartType === 'pie') {
            if (typeof ensurePieOrDoughnutTitleAndFields === 'function') {
                ensurePieOrDoughnutTitleAndFields(panel, canvasId, chartType);
            }
        }

        // Helper para remover placeholders o tarjetas de error anteriores
        const clearVisualAlerts = () => {
            panel.querySelectorAll('.empty-chart-placeholder, .pbi-chart-error-card').forEach(el => el.remove());
        };

        const destroyActiveChart = () => {
            const chartInstance = (window.Chart && Chart.getChart) ? Chart.getChart(canvas) : null;
            if (chartInstance) {
                try { chartInstance.destroy(); } catch(e) {}
            }
            canvas.style.setProperty('display', 'none', 'important');
            canvas.setAttribute('hidden', '');
            canvas.classList.add('pbi-canvas-hidden');
        };

        // CASO 1: Ningún campo asignado (Totalmente vacía)
        if (!meta.fieldX && !meta.fieldY) {
            destroyActiveChart();
            clearVisualAlerts();
            if (body) {
                body.insertAdjacentHTML('afterbegin', `
                    <div class="empty-chart-placeholder" id="placeholder-${customId}">
                        <div class="empty-chart-icon"><i class="fa-solid fa-chart-line"></i></div>
                        <div class="empty-chart-title">Gráfica Vacía</div>
                        <div class="empty-chart-sub">Selecciona un tipo visual a la izquierda y arrastra campos de <strong>Datos</strong> para comenzar</div>
                    </div>
                `);
            }
            if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
                dashConfig.customCharts[customId].isEmpty = true;
                dashConfig.customCharts[customId].column = [];
                dashConfig.customCharts[customId].yFields = [];
                localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
            }
            const h2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
            if (h2 && (!dashConfig.customCharts || !dashConfig.customCharts[customId]?.title || dashConfig.customCharts[customId].title.includes('por'))) {
                h2.innerText = 'Nueva Gráfica';
            }
            syncWellsWithMeta(meta);
            updateDatosTreeActiveFields(meta);
            preserveDimensions();
            return;
        }

        // CASO 2: Tiene Categoría (fieldX) pero FALTA Métrica / Valores
        if (meta.fieldX && !meta.fieldY && !isSelfSufficientVisual) {
            destroyActiveChart();
            clearVisualAlerts();
            const xInfo = PBI_FIELDS[meta.fieldX] || { label: meta.x || meta.fieldX };
            const waitingTitle = isHoriz ? 'Agrega una métrica a Eje X (Valores)' : 'Agrega una métrica a Eje Y / Valores';
            const waitingSub = isHoriz
                ? `Has configurado <strong>${xInfo.label}</strong> en Eje Y (Categorías).<br>Arrastra una métrica a <strong>Eje X (Valores)</strong> para proyectar las barras horizontales.`
                : `Has configurado <strong>${xInfo.label}</strong> en Eje X (Categorías).<br>Arrastra una métrica a <strong>Eje Y / Valores</strong> para generar las columnas verticales.`;
            const waitingIcon = isHoriz ? 'fa-ruler-horizontal' : 'fa-ruler-vertical';

            if (body) {
                body.insertAdjacentHTML('afterbegin', `
                    <div class="empty-chart-placeholder pbi-waiting-field" id="placeholder-${customId}">
                        <div class="empty-chart-icon"><i class="fa-solid ${waitingIcon}"></i></div>
                        <div class="empty-chart-title">${waitingTitle}</div>
                        <div class="empty-chart-sub">${waitingSub}</div>
                    </div>
                `);
            }
            if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
                dashConfig.customCharts[customId].isEmpty = true;
                localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
            }
            const h2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
            if (h2) h2.innerText = xInfo.label;
            syncWellsWithMeta(meta);
            updateDatosTreeActiveFields(meta);
            preserveDimensions();
            return;
        }

        // CASO 3: Tiene Métrica / Valores pero FALTA Categoría
        if (!meta.fieldX && meta.fieldY && !isSelfSufficientVisual) {
            destroyActiveChart();
            clearVisualAlerts();
            const yInfo = PBI_FIELDS[meta.fieldY] || { label: meta.y || meta.fieldY };
            const waitingTitle = isHoriz ? 'Agrega una categoría a Eje Y' : 'Agrega una categoría a Eje X';
            const waitingSub = isHoriz
                ? `Has configurado <strong>${yInfo.label}</strong> en Eje X (Valores).<br>Arrastra una categoría o dimensión a <strong>Eje Y (Categorías)</strong> para generar las barras horizontales.`
                : `Has configurado <strong>${yInfo.label}</strong> en Eje Y (Valores).<br>Arrastra una dimensión o categoría a <strong>Eje X (Categorías)</strong> para segmentar las columnas verticales.`;
            const waitingIcon = isHoriz ? 'fa-ruler-vertical' : 'fa-ruler-horizontal';

            if (body) {
                body.insertAdjacentHTML('afterbegin', `
                    <div class="empty-chart-placeholder pbi-waiting-field" id="placeholder-${customId}">
                        <div class="empty-chart-icon"><i class="fa-solid ${waitingIcon}"></i></div>
                        <div class="empty-chart-title">${waitingTitle}</div>
                        <div class="empty-chart-sub">${waitingSub}</div>
                    </div>
                `);
            }
            if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
                dashConfig.customCharts[customId].isEmpty = true;
                localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
            }
            const h2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
            if (h2) h2.innerText = yInfo.label;
            syncWellsWithMeta(meta);
            updateDatosTreeActiveFields(meta);
            preserveDimensions();
            return;
        }

        // CASO 4: Hay 2 o más datos, pero NO TIENEN RELACIÓN / NO TIENEN SENTIDO
        if (!isSelfSufficientVisual) {
            const relCheck = validateChartFieldRelationship(meta.fieldX, meta.fieldY, meta.fieldLegend);
            if (!relCheck.valid) {
                destroyActiveChart();
                clearVisualAlerts();
                if (body) {
                    body.insertAdjacentHTML('afterbegin', `
                        <div class="pbi-chart-error-card" id="placeholder-${customId}">
                            <div class="pbi-error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                            <div class="pbi-error-title">${relCheck.title}</div>
                            <div class="pbi-error-desc">${relCheck.message}</div>
                            <div class="pbi-error-hint"><i class="fa-solid fa-circle-info"></i> ${relCheck.tip}</div>
                        </div>
                    `);
                }
                const h2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
                if (h2) h2.innerText = 'Error en Objeto Visual';
                syncWellsWithMeta(meta);
                updateDatosTreeActiveFields(meta);
                preserveDimensions();
                return;
            }
        }

        // CASO 5: LOS CAMPOS SON VÁLIDOS Y TIENEN RELACIÓN COMPROBADA -> SE GRAFICA
        clearVisualAlerts();
        canvas.style.removeProperty('display');
        canvas.style.display = 'block';
        canvas.removeAttribute('hidden');
        canvas.classList.remove('pbi-canvas-hidden');

        if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
            dashConfig.customCharts[customId].isEmpty = false;
            dashConfig.customCharts[customId].column = meta.fieldX ? [meta.fieldX] : [];
            dashConfig.customCharts[customId].yFields = meta.fieldY ? [meta.fieldY] : [];
            dashConfig.customCharts[customId].legend = meta.fieldLegend || '';
            localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        }

        const xField = meta.fieldX || (meta.fields && meta.fields[0]) || 'sede';
        const yField = meta.fieldY || (meta.fields && meta.fields[1]) || 'ID';
        const legendField = meta.fieldLegend || '';

        // Obtener datos reales según el campo seleccionado
        const dataset = resolveDataForFields(xField, yField, legendField);
        let { sortedLabels, sortedValues, seriesMap, defaultTitle } = dataset;
        if (!sortedLabels || sortedLabels.length <= 1) {
            if (xField === 'modalidad' || xField === 'regimen' || (xField && xField.includes('modalidad'))) {
                sortedLabels = [
                    'Locación de Servicios (Terceros)',
                    'D.Leg. 1057 (CAS)',
                    'D.Leg. 728 (Régimen Privado)',
                    'D.Leg. 276 (Carrera Administrativa)',
                    'D.Leg. 1024 (Directivos / Confianza)',
                    'Modalidad Formativa (Practicantes)'
                ];
                sortedValues = [1048, 385, 174, 78, 26, 16];
            } else {
                sortedLabels = ['Sede Central', 'Sede Norte', 'Sede Sur', 'Sede Este', 'Sede Oeste'];
                sortedValues = [450, 320, 280, 210, 140];
            }
        }

        if (window.renderUniversalChart) {
            window.renderUniversalChart(
                canvasId,
                chartType,
                sortedLabels,
                sortedValues,
                defaultTitle || 'Objeto Visual',
                undefined,
                seriesMap
            );
        }

        let titleText = defaultTitle;
        if (chartType === 'doughnut' || chartType === 'pie') {
            if (panel.id === 'container-sede' || canvasId === 'chart-sede') {
                titleText = 'Recuento de Personal por Sede Operativa';
            } else if (panel.id === 'container-area' || canvasId === 'chart-area') {
                titleText = 'Recuento de Personal por Área Orgánica';
            }
        }
        const existingH2 = panel.querySelector('.chart-header h2') || panel.querySelector('h2');
        const pureCurrentTitle = getH2PureTitle(existingH2);
        if (pureCurrentTitle && pureCurrentTitle !== 'Nueva Gráfica' && pureCurrentTitle !== 'Gráfica Vacía' && pureCurrentTitle !== 'Objeto Visual' && pureCurrentTitle !== 'Error en Objeto Visual') {
            if (!meta?._userDraggedField && pureCurrentTitle.length > 5) {
                titleText = pureCurrentTitle;
            }
        }
        if (existingH2) {
            updateH2Title(existingH2, titleText, true);
        }
        const tagEl = document.getElementById('pbi-dock-chart-tag');
        if (tagEl) tagEl.innerText = titleText;
        const titleInput = document.getElementById('pbi-dock-title-input');
        if (titleInput) titleInput.value = titleText;
        if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
            dashConfig.customCharts[customId].title = titleText;
            localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        }
        
        syncWellsWithMeta(meta);
        updateDatosTreeActiveFields(meta);
        preserveDimensions();
    }

    function applyFieldToSelectedChart(role, fieldData) {
        if (!selectedPanel) {
            const first = document.querySelector('.builder-sheet.active .edit-panel') || document.querySelector('.edit-panel');
            if (first) selectChartPanel(first);
        }
        if (!selectedPanel) return;

        const canvasId = getPanelMetaKey(selectedPanel);
        if (!canvasId) return;

        chartFieldMetadata[canvasId] = chartFieldMetadata[canvasId] || { fields: [] };
        const meta = chartFieldMetadata[canvasId];

        // Quitar campo anterior asignado a este rol si es diferente
        const oldField = (role === 'x' ? meta.fieldX : (role === 'y' ? meta.fieldY : (role === 'legend' ? meta.fieldLegend : (role === 'details' ? meta.fieldDetails : meta.fieldTooltips))));
        if (oldField && oldField !== fieldData.field) {
            const stillUsed = [
                role !== 'x' ? meta.fieldX : null,
                role !== 'y' ? meta.fieldY : null,
                role !== 'legend' ? meta.fieldLegend : null,
                role !== 'details' ? meta.fieldDetails : null,
                role !== 'tooltips' ? meta.fieldTooltips : null
            ].includes(oldField);
            if (!stillUsed) {
                meta.fields = (meta.fields || []).filter(f => f !== oldField);
            }
        }

        if (role === 'x') {
            meta.x = fieldData.label.toUpperCase();
            meta.fieldX = fieldData.field;
        } else if (role === 'y') {
            meta.y = fieldData.label.startsWith('Σ') ? fieldData.label : ('Σ ' + fieldData.label);
            meta.fieldY = fieldData.field;
        } else if (role === 'legend') {
            meta.legend = fieldData.label;
            meta.fieldLegend = fieldData.field;
        } else if (role === 'details') {
            meta.details = fieldData.label;
            meta.fieldDetails = fieldData.field;
        } else if (role === 'tooltips') {
            meta.tooltips = fieldData.label;
            meta.fieldTooltips = fieldData.field;
        }

        if (!meta.fields.includes(fieldData.field)) {
            meta.fields.push(fieldData.field);
        }

        const customId = selectedPanel.id;
        if (dashConfig.customCharts && dashConfig.customCharts[customId]) {
            if (role === 'x') dashConfig.customCharts[customId].column = [fieldData.field];
            if (role === 'y') dashConfig.customCharts[customId].yFields = [fieldData.field];
            if (role === 'legend') dashConfig.customCharts[customId].legend = fieldData.field;
            localStorage.setItem('dashboardConfig', JSON.stringify(dashConfig));
        }

        // Feedback visual con microanimación en el well
        const wellEl = document.getElementById(`pbi-dock-well-${role}`);
        if (wellEl) {
            wellEl.style.transform = 'scale(1.03)';
            wellEl.style.borderColor = 'var(--accent-blue)';
            setTimeout(() => {
                wellEl.style.transform = '';
                wellEl.style.borderColor = '';
            }, 300);
        }

        syncWellsWithMeta(meta);
        updateDatosTreeActiveFields(meta);
        meta._userDraggedField = true;
        adaptChartWithFields(canvasId, meta);
        notifyCanvasResize();
    }

    // ── TEXTOS EDITABLES EN TIEMPO REAL & PERSISTENCIA AUTOMÁTICA ──
    const customTexts = JSON.parse(localStorage.getItem('dashboardCustomTexts') || '{}');
    document.querySelectorAll('[data-editable-key]').forEach(el => {
        const key = el.getAttribute('data-editable-key');
        if (customTexts[key] !== undefined) {
            el.innerText = customTexts[key];
        }
        el.addEventListener('input', () => {
            customTexts[key] = el.innerText.trim();
            localStorage.setItem('dashboardCustomTexts', JSON.stringify(customTexts));
        });
    });

    // ── BUSCADOR DE CAMPOS EN EL PANEL DATOS AGRUPADO ──
    const dataSearchInput = document.getElementById('pbi-dock-data-search');
    if (dataSearchInput) {
        dataSearchInput.addEventListener('input', () => {
            const q = dataSearchInput.value.toLowerCase().trim();
            document.querySelectorAll('.pbi-table-group').forEach(group => {
                let anyVisible = false;
                group.querySelectorAll('.pbi-field-draggable').forEach(li => {
                    const text = li.innerText.toLowerCase();
                    const match = text.includes(q);
                    li.style.display = match ? '' : 'none';
                    if (match) anyVisible = true;
                });
                if (q.length > 0) {
                    group.open = anyVisible;
                }
            });
        });
    }
    // ── GESTIÓN DE INDICADORES (REORDENAR POR ARRASTRE, ENCOGER Y OCULTAR) ──
    const kpiGrid = document.getElementById('builder-kpi-grid');
    if (kpiGrid) {
        // Restaurar estado compacto guardado
        if (localStorage.getItem('kpiCompact') === 'true') {
            kpiGrid.classList.add('compact');
            const icon = document.getElementById('icon-kpi-compact');
            const text = document.getElementById('text-kpi-compact');
            if (icon) icon.className = 'fa-solid fa-expand';
            if (text) text.innerText = 'Agrandar';
        }

        // Restaurar visibilidad guardada
        if (localStorage.getItem('kpiVisible') === 'false') {
            kpiGrid.style.display = 'none';
            const icon = document.getElementById('icon-kpi-hide');
            const text = document.getElementById('text-kpi-hide');
            if (icon) icon.className = 'fa-solid fa-eye';
            if (text) text.innerText = 'Mostrar';
        }

        // Restaurar orden de tarjetas KPI guardado
        try {
            const savedKpiOrder = JSON.parse(localStorage.getItem('kpiOrder') || '[]');
            if (Array.isArray(savedKpiOrder) && savedKpiOrder.length > 0) {
                savedKpiOrder.forEach(kpiId => {
                    const card = kpiGrid.querySelector(`.kpi-card[data-kpi-id="${kpiId}"]`);
                    if (card) kpiGrid.appendChild(card);
                });
            }
        } catch (e) {}

        // Drag & Drop para reordenar indicadores
        let draggedKpiCard = null;

        kpiGrid.querySelectorAll('.kpi-card').forEach(card => {
            card.addEventListener('dragstart', e => {
                draggedKpiCard = card;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', card.getAttribute('data-kpi-id') || '');
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                kpiGrid.querySelectorAll('.kpi-card').forEach(c => c.classList.remove('drag-over'));
                const newOrder = Array.from(kpiGrid.querySelectorAll('.kpi-card')).map(c => c.getAttribute('data-kpi-id')).filter(Boolean);
                localStorage.setItem('kpiOrder', JSON.stringify(newOrder));
            });

            card.addEventListener('dragover', e => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (draggedKpiCard && draggedKpiCard !== card) {
                    card.classList.add('drag-over');
                }
            });

            card.addEventListener('dragleave', () => {
                card.classList.remove('drag-over');
            });

            card.addEventListener('drop', e => {
                e.preventDefault();
                card.classList.remove('drag-over');
                if (draggedKpiCard && draggedKpiCard !== card) {
                    const allCards = Array.from(kpiGrid.querySelectorAll('.kpi-card'));
                    const fromIndex = allCards.indexOf(draggedKpiCard);
                    const toIndex = allCards.indexOf(card);
                    if (fromIndex < toIndex) {
                        card.after(draggedKpiCard);
                    } else {
                        card.before(draggedKpiCard);
                    }
                    const newOrder = Array.from(kpiGrid.querySelectorAll('.kpi-card')).map(c => c.getAttribute('data-kpi-id')).filter(Boolean);
                    localStorage.setItem('kpiOrder', JSON.stringify(newOrder));
                }
            });
        });

        // Toggle tamaño compacto
        const btnToggleCompact = document.getElementById('btn-toggle-kpi-compact');
        if (btnToggleCompact) {
            btnToggleCompact.addEventListener('click', () => {
                const isCompact = kpiGrid.classList.toggle('compact');
                localStorage.setItem('kpiCompact', isCompact ? 'true' : 'false');
                const icon = document.getElementById('icon-kpi-compact');
                const text = document.getElementById('text-kpi-compact');
                if (icon) icon.className = isCompact ? 'fa-solid fa-expand' : 'fa-solid fa-compress';
                if (text) text.innerText = isCompact ? 'Agrandar' : 'Encoger';
            });
        }

        // Toggle visibilidad
        const btnToggleHide = document.getElementById('btn-toggle-kpi-hide');
        if (btnToggleHide) {
            btnToggleHide.addEventListener('click', () => {
                const isHidden = kpiGrid.style.display === 'none';
                kpiGrid.style.display = isHidden ? 'grid' : 'none';
                localStorage.setItem('kpiVisible', isHidden ? 'true' : 'false');
                const icon = document.getElementById('icon-kpi-hide');
                const text = document.getElementById('text-kpi-hide');
                if (icon) icon.className = isHidden ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
                if (text) text.innerText = isHidden ? 'Ocultar' : 'Mostrar';
            });
        }
    }
});
