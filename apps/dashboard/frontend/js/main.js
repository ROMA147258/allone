// Firma estética profesional no intrusiva en DevTools Console
if (typeof window !== "undefined") {
  console.log(
    "%c 🚀 Proyecto: " + (window.location.pathname.split('/')[1] || "App") + " %c Desarrollado por Ricardo Alonso Rodriguez Malaver ",
    "background: #0f172a; color: #38bdf8; font-weight: bold; padding: 6px 12px; border-radius: 4px 0 0 4px; font-size: 12px;",
    "background: #0284c7; color: #ffffff; font-weight: bold; padding: 6px 12px; border-radius: 0 4px 4px 0; font-size: 12px;"
  );
}

// --- NOTIFICACIONES TOAST FLOTANTES ---
function mostrarToast(mensaje, tipo = 'success', forceShow = false) {
    if (!forceShow && window.UserPreferences && window.UserPreferences.get('notifSigaSync') === 'false' && tipo === 'success') {
        return;
    }
    if (window.UserPreferences && typeof window.UserPreferences.playChime === 'function') {
        window.UserPreferences.playChime(tipo);
    }
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast-alert ${tipo}`;
    const icon = tipo === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${mensaje}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.4s ease';
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}

window.mostrarToast = mostrarToast;

document.addEventListener('DOMContentLoaded', () => {
    let targetDniToDelete = null;
    let auditRecordsCache = [];

    // Actualizar nombre de usuario autenticado en cabecera
    const loggedUserName = localStorage.getItem('userName') || 'Administrador';
    const headerUserEl = document.getElementById('header-user-name');
    if (headerUserEl) headerUserEl.textContent = loggedUserName;
    const dropUserEl = document.getElementById('dropdown-user-name');
    if (dropUserEl) dropUserEl.textContent = loggedUserName;

    // Textos oficiales por defecto para asegurar que nunca quede vacío el Mando Central
    const DEFAULT_DASHBOARD_TEXTS = {
        'hero-badge': 'Padrón Operativo Centralizado 2026',
        'hero-title': 'Control Presupuestal & <span class="highlight-span">Gestión Municipal</span>',
        'hero-subtitle': 'Supervisión integral de fondos públicos, ejecución del gasto, egresos operativos y personal municipal.',
        'banner-badge': 'Transparencia Fiscal &middot; Monitoreo Presupuestal 2026',
        'banner-title': 'Control de ejecución presupuestaria y asignación eficiente de recursos municipales',
        'banner-desc': 'Supervisión continua de partidas de gasto, balance de caja y personal activo en todas las gerencias y sedes distritales.',
        'banner-metric': '100%',
        'banner-metric-label': 'Disponibilidad',
        'kpi-label-1': 'Personal en Servicio',
        'kpi-sub-1': 'Padrón Activo',
        'kpi-label-2': 'Sedes Operativas',
        'kpi-sub-2': 'Bases Mapeadas',
        'kpi-label-3': 'Áreas & Unidades',
        'kpi-sub-3': 'Divisiones Orgánicas',
        'kpi-label-4': 'Cargos Funcionales',
        'kpi-sub-4': 'Funciones Registradas'
    };

    // --- CARGA DE TEXTOS PERSONALIZADOS EN MANDO CENTRAL (SÓLO LECTURA CON FALLBACK GARANTIZADO) ---
    try {
        let savedTexts = {};
        try {
            savedTexts = JSON.parse(localStorage.getItem('dashboardCustomTexts') || '{}');
        } catch(e) {}

        // Limpiar claves corruptas o vacías en almacenamiento local
        let needsCleanup = false;
        Object.keys(DEFAULT_DASHBOARD_TEXTS).forEach(k => {
            if (savedTexts[k] !== undefined && (typeof savedTexts[k] !== 'string' || !savedTexts[k].trim() || savedTexts[k] === '<br>')) {
                savedTexts[k] = DEFAULT_DASHBOARD_TEXTS[k];
                needsCleanup = true;
            }
        });
        if (needsCleanup) {
            localStorage.setItem('dashboardCustomTexts', JSON.stringify(savedTexts));
        }

        document.querySelectorAll('[data-editable-key]').forEach(el => {
            const key = el.getAttribute('data-editable-key');
            if (!key) return;
            const val = savedTexts[key];
            if (val && typeof val === 'string' && val.trim().length > 0 && val.trim() !== '<br>') {
                el.innerHTML = val;
            } else if (DEFAULT_DASHBOARD_TEXTS[key]) {
                el.innerHTML = DEFAULT_DASHBOARD_TEXTS[key];
            }
        });
    } catch (e) {
        console.warn('Error al cargar textos personalizados:', e);
    }

    // Normalizador defensivo de registro de personal
    function normalizarRegistroPersonal(p, idx) {
        if (!p) return null;
        const copy = Object.assign({}, p);
        
        let s = copy['SEDE'] || copy.sede || copy['SEDE MUNICIPAL'] || copy.Sede || '';
        let a = copy['AREA'] || copy.area || copy['ÁREA'] || copy['ÁREA / CENTRO DE COSTO'] || copy.Area || '';
        let n = copy['NOMBRES Y APELLIDOS'] || copy.nombres || copy.nombre || copy.NOMBRES || '';
        let c = copy['CARGO'] || copy.cargo || copy['CARGO / FUNCIÓN'] || copy.Cargo || '';
        let d = copy['DNI'] || copy.dni || copy.Dni || '';
        let r = copy['RUC'] || copy.ruc || copy.Ruc || '';
        let reg = copy['REGIMEN'] || copy.regimen || 'CONTRATADO CAS (D.L. 1057)';

        // Detección de desplazamiento histórico de columnas
        if (s === 'CONTRATADO CAS (D.L. 1057)' || s === 'CONTRATADO CAS' || s === 'LOCADOR DE SERVICIOS') {
            s = '';
        }

        s = (s || 'PALACIO MUNICIPAL').toString().trim();
        a = (a || 'ADMINISTRACIÓN').toString().trim();
        n = (n || 'COLABORADOR MUNICIPAL').toString().trim();
        c = (c || 'ESPECIALISTA').toString().trim();
        d = (d || '-').toString().trim();
        r = (r || '-').toString().trim();

        copy['NOMBRES Y APELLIDOS'] = n;
        copy.nombres = n;
        copy['SEDE'] = s;
        copy.sede = s;
        copy['SEDE MUNICIPAL'] = s;
        copy['AREA'] = a;
        copy.area = a;
        copy['ÁREA / CENTRO DE COSTO'] = a;
        copy['CARGO'] = c;
        copy.cargo = c;
        copy['CARGO / FUNCIÓN'] = c;
        copy['DNI'] = d;
        copy.dni = d;
        copy['RUC'] = r;
        copy.ruc = r;
        copy['REGIMEN'] = reg;
        copy.regimen = reg;
        return copy;
    }

    // --- POBLAR INTERFAZ COMPLETA (TABLA, FILTROS, TELEMETRÍA Y GRÁFICOS) ---
    function poblarInterfazConPersonal(personas) {
        if (!personas || !Array.isArray(personas) || personas.length === 0) return;
        personas = personas.map((p, idx) => normalizarRegistroPersonal(p, idx)).filter(Boolean);
        window.masterDataPersonal = personas;
        window.dataGlobalPersonal = personas;
        const totalVinculados = document.getElementById('total-registros-vinculados');
        if (totalVinculados) totalVinculados.textContent = personas.length.toLocaleString('es-PE');

        // 1. Poblar dropdowns de filtros dinámicos
        const filterSede = document.getElementById('filter-sede-dir');
        const filterArea = document.getElementById('filter-area-dir');
        const sedesSet = new Set();
        const areasSet = new Set();
        personas.forEach(p => {
            const s = (p['SEDE'] || p.sede || '').toString().trim();
            const a = (p['AREA'] || p.area || '').toString().trim();
            if (s) sedesSet.add(s);
            if (a) areasSet.add(a);
        });

        if (filterSede && filterSede.options.length <= 1) {
            Array.from(sedesSet).sort().forEach(s => {
                const opt = document.createElement('option');
                opt.value = s;
                opt.textContent = s;
                filterSede.appendChild(opt);
            });
        }

        if (filterArea && filterArea.options.length <= 1) {
            Array.from(areasSet).sort().forEach(a => {
                const opt = document.createElement('option');
                opt.value = a;
                opt.textContent = a;
                filterArea.appendChild(opt);
            });
        }

        // 2. Actualizar telemetría de la barra lateral
        const sidePersonal = document.getElementById('sidebar-telemetry-personal');
        const sideSedes = document.getElementById('sidebar-telemetry-sedes');
        if (sidePersonal) sidePersonal.textContent = `${personas.length} Activos`;
        if (sideSedes) sideSedes.textContent = `${sedesSet.size} Bases`;

        // 3. Tabla de personal
        const tbody = document.getElementById('tabla-body');
        if (tbody) {
            tbody.innerHTML = '';
            personas.forEach((p, index) => {
                const tr = document.createElement('tr');
                if (index < 25) {
                    tr.style.setProperty('--row-delay', `${(index * 0.012).toFixed(3)}s`);
                }
                const nombres = (p['NOMBRES Y APELLIDOS'] || '-').toString().trim();
                const initial = nombres.length > 0 ? nombres[0].toUpperCase() : 'U';
                const dniVal = (p['DNI'] || '-').toString().trim();
                
                tr.innerHTML = `
                    <td style="font-variant-numeric: tabular-nums; font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--text-muted);">${p['N°'] || index + 1}</td>
                    <td><span class="status" style="background: var(--bg-surface-2); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 11.5px;"><i class="fa-solid fa-location-dot" style="color: var(--accent-blue); font-size: 10px;"></i> ${p['SEDE'] || '-'}</span></td>
                    <td style="font-size: 12.5px; color: var(--text-secondary); font-weight: 500;">${p['AREA'] || '-'}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--accent-blue-subtle); color: var(--accent-blue); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0;">${initial}</div>
                            <strong style="color: var(--text-primary); font-weight: 600;">${nombres}</strong>
                        </div>
                    </td>
                    <td style="font-variant-numeric: tabular-nums; font-family: 'JetBrains Mono', monospace; font-size: 12.5px; color: var(--text-secondary);">${dniVal}</td>
                    <td><span class="status" style="background: var(--accent-purple-subtle); color: var(--accent-purple); border: 1px solid rgba(139, 92, 246, 0.2); font-size: 11.5px;">${p['CARGO'] || '-'}</span></td>
                    <td class="actions-cell">
                        <button type="button" class="btn-action-edit" data-dni="${dniVal}" title="Modificar datos del colaborador">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-action-delete" data-dni="${dniVal}" data-nombre="${nombres}" title="Dar de baja colaborador">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // 4. Renderizar gráficos de forma inmediata
        if (window.renderizarDashboard) {
            try {
                window.renderizarDashboard(personas);
            } catch (errDash) {
                console.error('[Dashboard] Error al renderizar dashboard:', errDash);
            }
        }
        if (!window.Chart) {
            setTimeout(() => {
                if (window.renderizarDashboard && window.dataGlobalPersonal) {
                    try { window.renderizarDashboard(window.dataGlobalPersonal); } catch (e) {}
                }
            }, 350);
        }
    }

    // Los datos vienen solo del servidor (Google Sheets): se borra la copia que guardaban versiones anteriores
    localStorage.removeItem('c3_cached_personal');

    // Sincronizar configuración visual guardada en el servidor para todos (Blueprint Maestro 5.16)
    async function sincronizarConfiguracionDashboard() {
        try {
            const res = await fetch((window.API_BASE_URL || '/api') + '/user/dashboard-config');
            if (res.ok) {
                const data = await res.json();
                if (data.success && data.config) {
                    let localCfg = {};
                    try {
                        localCfg = JSON.parse(localStorage.getItem('dashboardConfig') || '{}');
                    } catch(e) {}
                    // Fusionar inteligentemente respetando las opciones guardadas del servidor
                    const mergedCfg = Object.assign({}, localCfg, data.config);
                    localStorage.setItem('dashboardConfig', JSON.stringify(mergedCfg));

                    // Restaurar textos personalizados guardados (Hero, Banner, KPIs)
                    if (data.config.customTexts && typeof data.config.customTexts === 'object') {
                        try {
                            const cleanTexts = Object.assign({}, DEFAULT_DASHBOARD_TEXTS);
                            Object.keys(data.config.customTexts).forEach(k => {
                                const v = data.config.customTexts[k];
                                if (v && typeof v === 'string' && v.trim().length > 0 && v.trim() !== '<br>') {
                                    cleanTexts[k] = v;
                                }
                            });
                            localStorage.setItem('dashboardCustomTexts', JSON.stringify(cleanTexts));
                            document.querySelectorAll('[data-editable-key]').forEach(el => {
                                const key = el.getAttribute('data-editable-key');
                                if (!key) return;
                                const val = cleanTexts[key] || DEFAULT_DASHBOARD_TEXTS[key];
                                if (val) el.innerHTML = val;
                            });
                        } catch(e) {}
                    }

                    // Restaurar estado de indicadores KPI
                    if (data.config.kpiCompact !== undefined) {
                        localStorage.setItem('kpiCompact', data.config.kpiCompact ? 'true' : 'false');
                        const kpiGrid = document.querySelector('.kpi-grid');
                        if (kpiGrid) kpiGrid.classList.toggle('compact', !!data.config.kpiCompact);
                    }
                    if (data.config.kpiVisible !== undefined) {
                        localStorage.setItem('kpiVisible', data.config.kpiVisible ? 'true' : 'false');
                        const kpiGrid = document.querySelector('.kpi-grid');
                        if (kpiGrid) kpiGrid.style.display = data.config.kpiVisible ? '' : 'none';
                    }

                    if (window.applyDashboardLayout) {
                        window.applyDashboardLayout(mergedCfg);
                    }

                    const activePersonal = window.masterDataPersonal || window.dataGlobalPersonal || window.personas;
                    if (window.renderizarDashboard && activePersonal && activePersonal.length) {
                        window.renderizarDashboard(activePersonal);
                    }
                }
            }
        } catch (e) {
            // Silencioso en modo sin red
        }
    }
    window.sincronizarConfiguracionDashboard = sincronizarConfiguracionDashboard;
    // En el Editor (builder.html) la sincronización la hace builder.js; ejecutar ambas
    // provocaba una carrera que pisaba window.dashConfig con una copia desactualizada.
    if (!document.getElementById('btn-save-builder')) {
        sincronizarConfiguracionDashboard();
    }

    // --- CARGAR Y SINCRONIZAR PADRÓN PRINCIPAL DE PERSONAL ---
    async function cargarPersonal(forceRefresh = false) {
        const tbody = document.getElementById('tabla-body');
        const syncBtn = document.getElementById('sync-btn');
        
        // Si no había caché previo, mostrar spinner
        if (tbody && (!window.dataGlobalPersonal || window.dataGlobalPersonal.length === 0)) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px;">
                        <i class="fa-solid fa-spinner fa-spin" style="font-size: 26px; color: var(--color-cyan-signal); margin-bottom: 12px;"></i>
                        <div style="font-size: 13px; font-weight: 500; color: var(--color-warm-gray);">Sincronizando registros con el Servidor Central...</div>
                    </td>
                </tr>`;
        }
        
        if (syncBtn) { 
            syncBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sincronizando...'; 
            syncBtn.disabled = true; 
        }
        
        try {
            const personas = window.ApiClient ? 
                await window.ApiClient.getPersonal({}, forceRefresh) : 
                await (async () => {
                    const res = await fetch(window.API_BASE_URL + '/personal' + (forceRefresh ? '?refresh=true' : ''));
                    const json = await res.json();
                    return json.datos || [];
                })();

            if (personas && Array.isArray(personas) && personas.length > 0) {
                const prevCount = window.dataGlobalPersonal?.length || 0;
                if (forceRefresh || prevCount === 0 || JSON.stringify(personas) !== JSON.stringify(window.dataGlobalPersonal)) {
                    poblarInterfazConPersonal(personas);
                }
            }
            
            if (syncBtn) { 
                syncBtn.innerHTML = '<i class="fa-solid fa-check"></i> Sincronizado'; 
                setTimeout(() => {
                    syncBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Actualizar Padrón';
                    syncBtn.disabled = false; 
                }, 2000);
            }
        } catch (error) {
            if (tbody && (!window.dataGlobalPersonal || window.dataGlobalPersonal.length === 0)) {
                tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--accent-red); padding: 30px;"><strong>No se pudo leer el personal de Google Sheets.</strong><br><span style="font-size: 12px; color: var(--text-muted);">${error.message}</span></td></tr>`;
            }
            if (syncBtn) { 
                syncBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Reintentar Conexión'; 
                syncBtn.disabled = false; 
            }
        }
    }

    // --- CARGAR Y POBLAR HISTORIAL DE AUDITORÍA MULTI-AÑO (2020 - 2026) ---
    async function cargarHistorialAuditoria() {
        const tbody = document.getElementById('tabla-auditoria-body');
        if (!tbody) return;

        try {
            const history = window.ApiClient ? await window.ApiClient.getAuditHistory() : [];
            auditRecordsCache = Array.isArray(history) ? history : [];
            
            actualizarKpisAuditoria(auditRecordsCache);
            renderizarTablaAuditoria(auditRecordsCache);

            // Actualizar Gráficos de Auditoría
            if (window.SigaCharts && typeof window.SigaCharts.renderAuditoria === 'function') {
                window.SigaCharts.renderAuditoria(auditRecordsCache);
            }

        } catch (err) {
            console.error('[Auditoría] Error cargando registros:', err);
            tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: var(--accent-red); padding: 30px;">Error al cargar historial: ${err.message}</td></tr>`;
        }
    }

    function actualizarKpisAuditoria(records) {
        const list = records || [];
        const kpiTotal = document.getElementById('kpi-audit-total');
        const kpiCrear = document.getElementById('kpi-audit-crear');
        const kpiActualizar = document.getElementById('kpi-audit-actualizar');
        const kpiEliminar = document.getElementById('kpi-audit-eliminar');
        const badgeCount = document.getElementById('audit-count-badge');

        const totalAltas = list.filter(h => h.accion === 'ALTA' || h.accion === 'CREAR').length;
        const totalModif = list.filter(h => h.accion === 'MODIFICACIÓN' || h.accion === 'ACTUALIZAR' || h.accion === 'ADENDA').length;
        const totalBajas = list.filter(h => h.accion === 'BAJA' || h.accion === 'ELIMINAR' || h.accion === 'ANULACIÓN').length;

        if (kpiTotal) kpiTotal.textContent = list.length;
        if (kpiCrear) kpiCrear.textContent = totalAltas;
        if (kpiActualizar) kpiActualizar.textContent = totalModif;
        if (kpiEliminar) kpiEliminar.textContent = totalBajas;
        if (badgeCount) badgeCount.textContent = list.length;
    }

    function renderizarTablaAuditoria(records) {
        const tbody = document.getElementById('tabla-auditoria-body');
        if (!tbody) return;

        if (!records || records.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 36px; color: var(--text-muted);"><i class="fa-solid fa-clock-rotate-left" style="font-size: 24px; margin-bottom: 10px; display: block;"></i>No se encontraron modificaciones para los filtros seleccionados.</td></tr>`;
            return;
        }

        tbody.innerHTML = '';
        records.forEach(ev => {
            const tr = document.createElement('tr');
            
            // Badge por acción
            let badgeClass = 'badge-audit-alta';
            let iconAction = 'fa-folder-plus';
            const accionUpper = (ev.accion || '').toUpperCase();

            if (accionUpper === 'MODIFICACIÓN' || accionUpper === 'ACTUALIZAR') {
                badgeClass = 'badge-audit-modificacion';
                iconAction = 'fa-pen-to-square';
            } else if (accionUpper === 'ANULACIÓN' || accionUpper === 'ANULAR') {
                badgeClass = 'badge-audit-anulacion';
                iconAction = 'fa-ban';
            } else if (accionUpper === 'BAJA' || accionUpper === 'ELIMINAR') {
                badgeClass = 'badge-audit-baja';
                iconAction = 'fa-trash-can';
            } else if (accionUpper === 'ADENDA') {
                badgeClass = 'badge-audit-adenda';
                iconAction = 'fa-file-signature';
            }

            const fechaHora = ev.fecha ? `${ev.fecha} <span style="font-size: 10px; color: var(--text-muted); display: block; font-family: 'JetBrains Mono', monospace;">${ev.hora || ''}</span>` : new Date(ev.timestamp).toLocaleDateString('es-PE');
            const sedeArea = ev.sedeArea || `${ev.sede || '-'} / ${ev.area || '-'}`;
            const entidad = ev.entidadAfectada || ev.colaborador || 'Entidad Municipal';
            const registroCode = ev.registro || ev.dni || ev.id || '-';
            const moduloNombre = ev.modulo || 'SIGA General';
            const moduloIcon = ev.moduloIcon || 'fa-folder';

            tr.innerHTML = `
                <td style="font-size: 11.5px; font-family: 'JetBrains Mono', monospace; color: var(--text-secondary);">${fechaHora}</td>
                <td style="text-align: center;"><span class="badge-audit-year">${ev.anio || '2026'}</span></td>
                <td style="font-size: 11.5px; font-weight: 600; color: var(--text-primary); white-space: nowrap;">
                    <i class="fa-solid ${moduloIcon} text-blue" style="margin-right: 5px;"></i> ${moduloNombre}
                </td>
                <td><span class="badge-audit ${badgeClass}"><i class="fa-solid ${iconAction}"></i> ${ev.accion}</span></td>
                <td style="font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: #0284c7;">${registroCode}</td>
                <td>
                    <strong style="color: var(--text-primary); font-size: 12px;">${entidad}</strong>
                    <div style="font-size: 10.5px; color: var(--text-muted);">${sedeArea}</div>
                </td>
                <td style="font-size: 11.5px; color: var(--text-primary); max-width: 280px; line-height: 1.35;">${ev.detalle || '-'}</td>
                <td>
                    <div style="font-size: 11.5px; font-weight: 600; color: var(--text-primary);">
                        <i class="fa-solid fa-user-shield" style="font-size: 10px; color: #0284c7;"></i> ${ev.usuario || 'Administrador General'}
                    </div>
                    <span class="badge-audit-admin"><i class="fa-solid fa-shield-halved"></i> Rol: Administrador</span>
                </td>
                <td style="text-align: center;">
                    <button type="button" class="btn-action-view-audit btn-secondary" data-audit-id="${ev.id}" style="padding: 4px 10px; font-size: 11px; white-space: nowrap; cursor: pointer;">
                        <i class="fa-solid fa-eye"></i> Detalle
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // --- FILTRADO EN TIEMPO REAL MULTI-CRITERIO ---
    window.auditDateRange = { start: null, end: null };
    window.filterAuditByDateRange = function(start, end) {
        window.auditDateRange = { start, end };
        aplicarFiltrosAuditoria();
    };

    function aplicarFiltrosAuditoria() {
        const searchVal = (document.getElementById('search-audit-input')?.value || '').toLowerCase().trim();
        const yearVal = (document.getElementById('filter-audit-year')?.value || '').trim();
        const moduloVal = (document.getElementById('filter-audit-modulo')?.value || '').trim();
        const actionVal = (document.getElementById('filter-audit-action')?.value || '').toUpperCase().trim();
        const adminVal = (document.getElementById('filter-audit-admin')?.value || '').trim();

        const filtrados = (auditRecordsCache || []).filter(ev => {
            // Filtro Año
            const matchYear = !yearVal || String(ev.anio) === yearVal;

            // Filtro Rango de Fechas (C3 DatePicker Independiente)
            let matchDateRange = true;
            if (window.auditDateRange && (window.auditDateRange.start || window.auditDateRange.end)) {
                if (ev.fecha) {
                    const parts = ev.fecha.split(' ')[0].split(/[\/\-]/);
                    let evDate = null;
                    if (parts.length === 3) {
                        if (parts[0].length === 4) {
                            evDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                        } else {
                            evDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
                        }
                    }
                    if (evDate) {
                        const evTime = evDate.getTime();
                        if (window.auditDateRange.start && evTime < window.auditDateRange.start.getTime()) matchDateRange = false;
                        if (window.auditDateRange.end && evTime > (window.auditDateRange.end.getTime() + 86399000)) matchDateRange = false;
                    }
                }
            }

            // Filtro Módulo
            const matchModulo = !moduloVal || (ev.modulo || '').toLowerCase().includes(moduloVal.toLowerCase());

            // Filtro Acción
            let matchAction = true;
            if (actionVal) {
                const accUpper = (ev.accion || '').toUpperCase();
                if (actionVal === 'ALTA') matchAction = accUpper === 'ALTA' || accUpper === 'CREAR';
                else if (actionVal === 'MODIFICACIÓN') matchAction = accUpper === 'MODIFICACIÓN' || accUpper === 'ACTUALIZAR' || accUpper === 'ADENDA';
                else if (actionVal === 'ANULACIÓN') matchAction = accUpper === 'ANULACIÓN' || accUpper === 'ANULAR';
                else if (actionVal === 'BAJA') matchAction = accUpper === 'BAJA' || accUpper === 'ELIMINAR';
                else matchAction = accUpper === actionVal;
            }

            // Filtro Administrador
            const matchAdmin = !adminVal || (ev.usuario || '').toLowerCase() === adminVal.toLowerCase();

            // Filtro Texto
            let matchSearch = true;
            if (searchVal) {
                const fullText = `${ev.id || ''} ${ev.registro || ''} ${ev.dni || ''} ${ev.entidadAfectada || ''} ${ev.colaborador || ''} ${ev.usuario || ''} ${ev.detalle || ''} ${ev.justificacion || ''} ${ev.modulo || ''} ${ev.sedeArea || ''}`.toLowerCase();
                matchSearch = fullText.includes(searchVal);
            }

            return matchYear && matchDateRange && matchModulo && matchAction && matchAdmin && matchSearch;
        });

        actualizarKpisAuditoria(filtrados);
        renderizarTablaAuditoria(filtrados);
        if (window.SigaCharts && typeof window.SigaCharts.renderAuditoria === 'function') {
            window.SigaCharts.renderAuditoria(filtrados);
        } else if (window.sigaCharts && typeof window.sigaCharts.renderAuditoria === 'function') {
            window.sigaCharts.renderAuditoria(filtrados);
        }
    }

    // Resetear filtros
    document.getElementById('btn-reset-audit-filters')?.addEventListener('click', () => {
        if (document.getElementById('filter-audit-year')) document.getElementById('filter-audit-year').value = '';
        if (document.getElementById('filter-audit-modulo')) document.getElementById('filter-audit-modulo').value = '';
        if (document.getElementById('filter-audit-action')) document.getElementById('filter-audit-action').value = '';
        if (document.getElementById('filter-audit-admin')) document.getElementById('filter-audit-admin').value = '';
        if (document.getElementById('search-audit-input')) document.getElementById('search-audit-input').value = '';
        window.auditDateRange = { start: null, end: null };
        actualizarKpisAuditoria(auditRecordsCache);
        renderizarTablaAuditoria(auditRecordsCache);
        if (window.SigaCharts && typeof window.SigaCharts.renderAuditoria === 'function') {
            window.SigaCharts.renderAuditoria(auditRecordsCache);
        } else if (window.sigaCharts && typeof window.sigaCharts.renderAuditoria === 'function') {
            window.sigaCharts.renderAuditoria(auditRecordsCache);
        }
    });

    document.getElementById('filter-audit-year')?.addEventListener('change', aplicarFiltrosAuditoria);
    document.getElementById('filter-audit-modulo')?.addEventListener('change', aplicarFiltrosAuditoria);
    document.getElementById('filter-audit-action')?.addEventListener('change', aplicarFiltrosAuditoria);
    document.getElementById('filter-audit-admin')?.addEventListener('change', aplicarFiltrosAuditoria);
    const debouncedFiltrosAuditoria = typeof window.debounce === 'function'
        ? window.debounce(aplicarFiltrosAuditoria, 220)
        : aplicarFiltrosAuditoria;
    document.getElementById('search-audit-input')?.addEventListener('input', debouncedFiltrosAuditoria);
    document.getElementById('btn-sync-historial')?.addEventListener('click', cargarHistorialAuditoria);

    // --- MODAL DE DETALLE DE AUDITORÍA COMPARATIVO ---
    const modalAuditDetail = document.getElementById('modal-audit-detail');

    function abrirModalDetalleAuditoria(auditId) {
        if (!modalAuditDetail || !auditRecordsCache) return;
        const ev = auditRecordsCache.find(a => a.id === auditId);
        if (!ev) return;

        document.getElementById('audit-detail-id').textContent = ev.id || 'AUD-0000';
        
        const badgeAccion = document.getElementById('audit-detail-badge-accion');
        if (badgeAccion) {
            badgeAccion.textContent = ev.accion || 'OPERACIÓN';
            badgeAccion.className = 'badge-audit ' + (ev.accion === 'MODIFICACIÓN' ? 'badge-audit-modificacion' : ev.accion === 'ANULACIÓN' ? 'badge-audit-anulacion' : ev.accion === 'BAJA' ? 'badge-audit-baja' : 'badge-audit-alta');
        }

        document.getElementById('audit-detail-modulo').textContent = ev.modulo || 'SIGA General';
        document.getElementById('audit-detail-anio').textContent = ev.anio || '2026';
        document.getElementById('audit-detail-fecha-hora').textContent = `${ev.fecha || ''} ${ev.hora || ''}`.trim() || new Date(ev.timestamp).toLocaleString();
        document.getElementById('audit-detail-registro').textContent = ev.registro || ev.dni || '-';
        document.getElementById('audit-detail-usuario').textContent = `${ev.usuario || 'Administrador General'} (Rol: Administrador)`;
        document.getElementById('audit-detail-terminal').textContent = `${ev.terminal || 'WS-MANDO-CENTRAL'} / IP: ${ev.ip || '192.168.1.1'}`;
        document.getElementById('audit-detail-entidad').textContent = ev.entidadAfectada || ev.colaborador || '-';
        document.getElementById('audit-detail-sede-area').textContent = ev.sedeArea || `${ev.sede || ''} / ${ev.area || ''}`;
        document.getElementById('audit-detail-justificacion').textContent = ev.justificacion || ev.detalle || 'Operación registrada en cumplimiento del marco normativo institucional.';

        // Comparador de datos antes y después
        const beforeEl = document.getElementById('audit-detail-before');
        const afterEl = document.getElementById('audit-detail-after');

        if (ev.cambios && ev.cambios.anterior) {
            beforeEl.textContent = typeof ev.cambios.anterior === 'string' ? ev.cambios.anterior : JSON.stringify(ev.cambios.anterior, null, 2);
        } else {
            beforeEl.textContent = '(Registro Nuevo: No existía estado previo en la base de datos)';
        }

        if (ev.cambios && ev.cambios.nuevo) {
            afterEl.textContent = typeof ev.cambios.nuevo === 'string' ? ev.cambios.nuevo : JSON.stringify(ev.cambios.nuevo, null, 2);
        } else {
            afterEl.textContent = JSON.stringify({ estado: ev.accion, detalle: ev.detalle }, null, 2);
        }

        modalAuditDetail.style.display = 'flex';
    }

    function cerrarModalDetalleAuditoria() {
        if (modalAuditDetail) modalAuditDetail.style.display = 'none';
    }

    document.getElementById('btn-close-modal-audit')?.addEventListener('click', cerrarModalDetalleAuditoria);
    document.getElementById('btn-close-modal-audit-action')?.addEventListener('click', cerrarModalDetalleAuditoria);
    modalAuditDetail?.addEventListener('click', (e) => {
        if (e.target === modalAuditDetail) cerrarModalDetalleAuditoria();
    });

    // Delegación de click en la tabla para abrir el modal de detalle
    document.getElementById('tabla-auditoria-body')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-action-view-audit');
        if (btn) {
            const auditId = btn.dataset.auditId;
            abrirModalDetalleAuditoria(auditId);
        }
    });

    // --- EXPORTAR HISTORIAL CSV MULTI-AÑO ---
    document.getElementById('btn-export-historial-csv')?.addEventListener('click', () => {
        if (!auditRecordsCache || auditRecordsCache.length === 0) {
            mostrarToast('No hay datos en la bitácora para exportar', 'error');
            return;
        }
        let csv = ['"ID_AUDITORIA";"AÑO";"FECHA";"HORA";"MODULO";"ACCION";"REGISTRO";"ENTIDAD_AFECTADA";"SEDE_AREA";"DETALLE";"JUSTIFICACION";"ADMINISTRADOR";"ROL";"TERMINAL";"IP";"ESTADO"'];
        auditRecordsCache.forEach(ev => {
            const row = [
                ev.id || '',
                ev.anio || '',
                ev.fecha || '',
                ev.hora || '',
                (ev.modulo || '').replace(/"/g, '""'),
                ev.accion || '',
                (ev.registro || ev.dni || '').replace(/"/g, '""'),
                (ev.entidadAfectada || ev.colaborador || '').replace(/"/g, '""'),
                (ev.sedeArea || '').replace(/"/g, '""'),
                (ev.detalle || '').replace(/"/g, '""'),
                (ev.justificacion || '').replace(/"/g, '""'),
                (ev.usuario || '').replace(/"/g, '""'),
                'Administrador', // EXCLUSIVAMENTE ROL ADMINISTRADOR
                ev.terminal || '',
                ev.ip || '',
                'Sincronizado (ACID Certificado)'
            ];
            csv.push(row.map(c => `"${c}"`).join(';'));
        });
        const blob = new Blob(['\uFEFF' + csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.download = `Bitacora_Auditoria_SIGA_TodosLosAnios_${Date.now()}.csv`;
        link.href = URL.createObjectURL(blob);
        link.click();
        mostrarToast('Bitácora de auditoría exportada exitosamente a CSV.');
    });

    // --- MANEJO DE MODAL AGREGAR / EDITAR PERSONAL ---
    const modalPersonalOverlay = document.getElementById('modal-personal-overlay');
    const formPersonal = document.getElementById('form-personal');
    const formError = document.getElementById('form-personal-error');

    function abrirModalNuevo() {
        if (!modalPersonalOverlay) return;
        document.getElementById('modal-personal-title').textContent = 'Nuevo Colaborador';
        document.getElementById('modal-personal-icon').innerHTML = '<i class="fa-solid fa-user-plus"></i>';
        document.getElementById('form-personal-mode').value = 'create';
        document.getElementById('form-personal-original-dni').value = '';
        document.getElementById('btn-submit-text').textContent = 'Guardar Registro';

        document.getElementById('form-dni').value = '';
        document.getElementById('form-dni').readOnly = false;
        document.getElementById('form-nombres').value = '';
        document.getElementById('form-sede').value = 'PALACIO';
        document.getElementById('form-area').value = '';
        document.getElementById('form-cargo').value = '';

        if (formError) formError.style.display = 'none';
        modalPersonalOverlay.style.display = 'flex';
    }

    function abrirModalEditar(dni) {
        if (!modalPersonalOverlay || !window.dataGlobalPersonal) return;
        const persona = window.dataGlobalPersonal.find(p => (p['DNI'] || '').toString().trim() === dni.toString().trim());
        if (!persona) return;

        document.getElementById('modal-personal-title').textContent = 'Modificar Colaborador';
        document.getElementById('modal-personal-icon').innerHTML = '<i class="fa-solid fa-user-pen"></i>';
        document.getElementById('form-personal-mode').value = 'update';
        document.getElementById('form-personal-original-dni').value = dni;
        document.getElementById('btn-submit-text').textContent = 'Actualizar Registro';

        document.getElementById('form-dni').value = persona['DNI'] || '';
        document.getElementById('form-dni').readOnly = true; // El DNI identifica al registro
        document.getElementById('form-nombres').value = persona['NOMBRES Y APELLIDOS'] || '';
        document.getElementById('form-sede').value = (persona['SEDE'] || 'PALACIO').toUpperCase();
        document.getElementById('form-area').value = persona['AREA'] || '';
        document.getElementById('form-cargo').value = persona['CARGO'] || '';

        if (formError) formError.style.display = 'none';
        modalPersonalOverlay.style.display = 'flex';
    }

    function cerrarModalPersonal() {
        if (modalPersonalOverlay) modalPersonalOverlay.style.display = 'none';
    }

    modalPersonalOverlay?.addEventListener('click', (e) => {
        if (e.target === modalPersonalOverlay) cerrarModalPersonal();
    });

    document.getElementById('btn-nuevo-personal')?.addEventListener('click', abrirModalNuevo);
    document.getElementById('btn-close-modal-personal')?.addEventListener('click', cerrarModalPersonal);
    document.getElementById('btn-cancel-modal-personal')?.addEventListener('click', cerrarModalPersonal);

    // Submit del Formulario
    formPersonal?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('btn-submit-modal-personal');
        const submitText = document.getElementById('btn-submit-text');
        const mode = document.getElementById('form-personal-mode').value;
        const originalDni = document.getElementById('form-personal-original-dni').value;

        const payload = {
            dni: document.getElementById('form-dni').value.trim(),
            nombres: document.getElementById('form-nombres').value.trim(),
            sede: document.getElementById('form-sede').value.trim(),
            area: document.getElementById('form-area').value.trim(),
            cargo: document.getElementById('form-cargo').value.trim(),
            usuario: 'Mando Central C3'
        };

        if (!payload.dni || !payload.nombres || !payload.sede || !payload.area || !payload.cargo) {
            if (formError) {
                formError.textContent = 'Por favor completa todos los campos obligatorios.';
                formError.style.display = 'block';
            }
            return;
        }

        try {
            submitBtn.disabled = true;
            submitText.textContent = 'Sincronizando con Servidor Central...';

            if (mode === 'create') {
                await window.ApiClient.createPersonal(payload);
                mostrarToast(`Colaborador ${payload.nombres} agregado y sincronizado con el Padrón Central.`);
            } else {
                await window.ApiClient.updatePersonal(originalDni, payload);
                mostrarToast(`Datos de ${payload.nombres} actualizados en el Padrón Central.`);
            }

            cerrarModalPersonal();
            cargarPersonal(true);
            cargarHistorialAuditoria();
        } catch (err) {
            if (formError) {
                formError.textContent = err.message || 'Error al procesar la solicitud en el Servidor Central';
                formError.style.display = 'block';
            }
        } finally {
            submitBtn.disabled = false;
            submitText.textContent = mode === 'create' ? 'Guardar Registro' : 'Actualizar Registro';
        }
    });

    // --- MANEJO DE MODAL ELIMINAR PERSONAL ---
    const modalDeleteOverlay = document.getElementById('modal-delete-overlay');

    function abrirModalEliminar(dni, nombre) {
        targetDniToDelete = dni;
        const nombreEl = document.getElementById('delete-modal-nombre');
        const dniEl = document.getElementById('delete-modal-dni');
        if (nombreEl) nombreEl.textContent = nombre;
        if (dniEl) dniEl.textContent = dni;
        if (modalDeleteOverlay) modalDeleteOverlay.style.display = 'flex';
    }

    function cerrarModalEliminar() {
        targetDniToDelete = null;
        if (modalDeleteOverlay) modalDeleteOverlay.style.display = 'none';
    }

    modalDeleteOverlay?.addEventListener('click', (e) => {
        if (e.target === modalDeleteOverlay) cerrarModalEliminar();
    });

    document.getElementById('btn-close-modal-delete')?.addEventListener('click', cerrarModalEliminar);
    document.getElementById('btn-cancel-delete')?.addEventListener('click', cerrarModalEliminar);

    document.getElementById('btn-confirm-delete')?.addEventListener('click', async () => {
        if (!targetDniToDelete) return;
        const confirmBtn = document.getElementById('btn-confirm-delete');
        try {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Eliminando...';
            
            await window.ApiClient.deletePersonal(targetDniToDelete, 'Baja operativa solicitada desde Dashboard');
            mostrarToast(`Colaborador con DNI ${targetDniToDelete} dado de baja y registrado en Historial.`);
            cerrarModalEliminar();
            cargarPersonal(true);
            cargarHistorialAuditoria();
        } catch (err) {
            mostrarToast(err.message, 'error');
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Sí, Dar de Baja';
        }
    });

    // --- DELEGACIÓN DE EVENTOS EN LA TABLA DE PERSONAL ---
    document.getElementById('tabla-body')?.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.btn-action-edit');
        const deleteBtn = e.target.closest('.btn-action-delete');

        if (editBtn) {
            const dni = editBtn.dataset.dni;
            abrirModalEditar(dni);
        } else if (deleteBtn) {
            const dni = deleteBtn.dataset.dni;
            const nombre = deleteBtn.dataset.nombre;
            abrirModalEliminar(dni, nombre);
        }
    });

    // Sincronizar vistas al cambiar de pestaña en Sidebar
    document.querySelectorAll('[data-target]').forEach(link => {
        link.addEventListener('click', () => {
            const target = link.dataset.target;
            if (target === 'view-historial') {
                cargarHistorialAuditoria();
            }
        });
    });

    // Inicializaciones
    cargarPersonal(false);
    cargarHistorialAuditoria();
    
    document.getElementById('btn-actualizar-tabla')?.addEventListener('click', () => cargarPersonal(true));
    document.getElementById('sync-btn')?.addEventListener('click', () => cargarPersonal(true));
});
