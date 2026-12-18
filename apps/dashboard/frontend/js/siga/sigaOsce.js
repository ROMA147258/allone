/**
 * ==============================================================================
 * MÓDULO DE CONTRATACIONES DEL ESTADO (SEACE / OSCE) & SANCIONES DEL TRIBUNAL
 * ==============================================================================
 * 1. Buscador de Convocatorias y Licitaciones Multianuales (2023 - 2026)
 * 2. Verificador de Antecedentes e Inhabilitaciones en el Tribunal del OSCE
 * 3. Diagramas interactivos y editables sincronizados con filtros
 */

const SigaOsce = {
    initialized: false,
    currentTab: 'licitaciones',
    currentFilter: { search: '', anio: '2026', objeto: 'TODOS', tipoProceso: 'TODOS', estado: 'TODOS', page: 1, limit: 15 },
    sancionesFilter: { search: '', page: 1, limit: 15 },

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadLicitaciones();
    },

    bindEvents() {
        // Pestañas con cambio de color interactivo
        const tabLicitaciones = document.getElementById('tab-osce-licitaciones');
        const tabSanciones = document.getElementById('tab-osce-sanciones');
        const secLicitaciones = document.getElementById('sec-osce-licitaciones');
        const secSanciones = document.getElementById('sec-osce-sanciones');

        const setActiveTab = (tab) => {
            if (tab === 'licitaciones') {
                if (tabLicitaciones) {
                    tabLicitaciones.className = 'btn-primary active';
                    tabLicitaciones.style.background = 'linear-gradient(135deg, #0284c7, #2563eb)';
                    tabLicitaciones.style.color = '#ffffff';
                    tabLicitaciones.style.borderColor = 'rgba(2, 132, 199, 0.4)';
                    tabLicitaciones.style.boxShadow = '0 4px 12px rgba(2, 132, 199, 0.3)';
                }
                if (tabSanciones) {
                    tabSanciones.className = 'btn-secondary';
                    tabSanciones.style.background = 'var(--bg-surface-2)';
                    tabSanciones.style.color = 'var(--text-secondary)';
                    tabSanciones.style.borderColor = 'var(--border-color)';
                    tabSanciones.style.boxShadow = 'none';
                }
                if (secLicitaciones) secLicitaciones.style.display = 'block';
                if (secSanciones) secSanciones.style.display = 'none';
                this.currentTab = 'licitaciones';
                this.loadLicitaciones();
            } else {
                // Modo Verificador: cambio dinámico de color vibrante (Rojo / Alerta / Tribunal)
                if (tabSanciones) {
                    tabSanciones.className = 'btn-primary active';
                    tabSanciones.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
                    tabSanciones.style.color = '#ffffff';
                    tabSanciones.style.borderColor = '#b91c1c';
                    tabSanciones.style.boxShadow = '0 4px 14px rgba(239, 68, 68, 0.4)';
                }
                if (tabLicitaciones) {
                    tabLicitaciones.className = 'btn-secondary';
                    tabLicitaciones.style.background = 'var(--bg-surface-2)';
                    tabLicitaciones.style.color = 'var(--text-secondary)';
                    tabLicitaciones.style.borderColor = 'var(--border-color)';
                    tabLicitaciones.style.boxShadow = 'none';
                }
                if (secLicitaciones) secLicitaciones.style.display = 'none';
                if (secSanciones) secSanciones.style.display = 'block';
                this.currentTab = 'sanciones';
                this.loadSanciones();
            }
        };

        if (tabLicitaciones && tabSanciones) {
            tabLicitaciones.addEventListener('click', () => setActiveTab('licitaciones'));
            tabSanciones.addEventListener('click', () => setActiveTab('sanciones'));
        }

        // Filtro por Año
        const filterAnio = document.getElementById('siga-osce-anio');
        if (filterAnio) {
            filterAnio.addEventListener('change', (e) => {
                this.currentFilter.anio = e.target.value;
                this.currentFilter.page = 1;
                this.loadLicitaciones();
            });
        }

        // Filtro por Objeto
        const filterObjeto = document.getElementById('siga-osce-objeto');
        if (filterObjeto) {
            filterObjeto.addEventListener('change', (e) => {
                this.currentFilter.objeto = e.target.value;
                this.currentFilter.page = 1;
                this.loadLicitaciones();
            });
        }

        // Buscador de Licitaciones
        const searchInput = document.getElementById('siga-osce-search');
        if (searchInput) {
            let debounceTimer;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.currentFilter.search = e.target.value.trim();
                    this.currentFilter.page = 1;
                    this.loadLicitaciones();
                }, 300);
            });
        }

        const btnRefresh = document.getElementById('btn-osce-refresh');
        if (btnRefresh) {
            btnRefresh.addEventListener('click', () => {
                btnRefresh.classList.add('rotating');
                this.loadLicitaciones().finally(() => {
                    setTimeout(() => btnRefresh.classList.remove('rotating'), 600);
                });
            });
        }

        // Buscador de Sanciones en vivo
        const inputRuc = document.getElementById('input-osce-verificar-ruc');
        const btnVerificar = document.getElementById('btn-osce-verificar-ruc');
        if (btnVerificar && inputRuc) {
            const triggerVerify = () => {
                // Feedback visual de color en el botón al presionarse
                btnVerificar.style.background = 'linear-gradient(135deg, #10b981, #059669)';
                btnVerificar.style.boxShadow = '0 0 16px rgba(16, 185, 129, 0.5)';
                this.verificarProveedor(inputRuc.value.trim()).finally(() => {
                    setTimeout(() => {
                        btnVerificar.style.background = '';
                        btnVerificar.style.boxShadow = '';
                    }, 1200);
                });
            };

            btnVerificar.addEventListener('click', triggerVerify);
            inputRuc.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') triggerVerify();
            });
        }

        // Filtro del padrón de sancionados
        const searchSanciones = document.getElementById('siga-sanciones-search');
        if (searchSanciones) {
            let debounceTimer;
            searchSanciones.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.sancionesFilter.search = e.target.value.trim();
                    this.sancionesFilter.page = 1;
                    this.loadSanciones();
                }, 300);
            });
        }

        const btnSancionesRefresh = document.getElementById('btn-sanciones-refresh');
        if (btnSancionesRefresh) {
            btnSancionesRefresh.addEventListener('click', () => {
                btnSancionesRefresh.classList.add('rotating');
                this.loadSanciones().finally(() => {
                    setTimeout(() => btnSancionesRefresh.classList.remove('rotating'), 600);
                });
            });
        }
    },

    async loadLicitaciones() {
        const tbody = document.getElementById('siga-osce-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="7" class="siga-loading" style="text-align: center; padding: 32px;"><i class="fa-solid fa-spinner fa-spin" style="font-size: 20px; color: #0284c7; margin-bottom: 8px;"></i><br>Consultando convocatorias de licitaciones del SEACE/OSCE...</td></tr>`;

        const res = await window.SigaApi.getOsceLicitaciones(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="siga-empty" style="text-align: center; padding: 32px; color: var(--text-muted);"><i class="fa-solid fa-file-contract" style="font-size: 24px; margin-bottom: 8px;"></i><br>No se encontraron procesos de selección con los criterios indicados.</td></tr>`;
            if (window.SigaCharts) {
                window.SigaCharts.renderOsce({ objetosMontos: [0, 0, 0, 0], estadosCounts: [0, 0, 0, 0, 0], aniosMontos: [0, 0, 0, 0] });
            }
            this.renderPagination(1, 1, 0, 'siga-osce-pagination', (p) => { this.currentFilter.page = p; this.loadLicitaciones(); });
            return;
        }

        // KPIs
        if (res.kpis) {
            const kpiTotal = document.getElementById('kpi-osce-total-procesos');
            if (kpiTotal) kpiTotal.textContent = res.kpis.totalProcesos;

            const kpiMonto = document.getElementById('kpi-osce-total-monto');
            if (kpiMonto) kpiMonto.textContent = `S/. ${res.kpis.totalMontoEstimado.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

            const kpiObras = document.getElementById('kpi-osce-total-obras');
            if (kpiObras) kpiObras.textContent = res.kpis.obrasCount;

            const kpiServ = document.getElementById('kpi-osce-total-servicios');
            if (kpiServ) kpiServ.textContent = (res.kpis.serviciosCount || 0) + (res.kpis.bienesCount || 0);
        }

        // Sincronizar Diagramas SEACE con el filtro
        if (window.SigaCharts && res.chartData) {
            window.SigaCharts.renderOsce(res.chartData);
        }

        tbody.innerHTML = res.data.map(l => {
            let objetoBadge = '<span class="badge badge-oc">Servicio</span>';
            if (l.objeto === 'Obra') {
                objetoBadge = '<span class="badge" style="background: rgba(245, 158, 11, 0.18); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.35); font-weight: 700;"><i class="fa-solid fa-person-digging"></i> Obra</span>';
            } else if (l.objeto === 'Bien') {
                objetoBadge = '<span class="badge" style="background: rgba(37, 99, 235, 0.18); color: #60a5fa; border: 1px solid rgba(37, 99, 235, 0.35); font-weight: 700;"><i class="fa-solid fa-box"></i> Bien</span>';
            } else if ((l.objeto || '').includes('Consultoría')) {
                objetoBadge = '<span class="badge" style="background: rgba(139, 92, 246, 0.18); color: #c084fc; border: 1px solid rgba(139, 92, 246, 0.35); font-weight: 700;"><i class="fa-solid fa-compass-drafting"></i> Consultoría</span>';
            }

            let estadoBadge = '<span class="badge-status badge-success">Adjudicado</span>';
            if ((l.estado || '').includes('Convocado')) {
                estadoBadge = '<span class="badge-status" style="background: rgba(2, 132, 199, 0.18); color: #0284c7; border: 1px solid rgba(2, 132, 199, 0.35); font-weight: 700;"><i class="fa-solid fa-bullhorn"></i> Convocado</span>';
            } else if ((l.estado || '').includes('Evaluación')) {
                estadoBadge = '<span class="badge-status badge-warning"><i class="fa-solid fa-clock"></i> En Evaluación</span>';
            } else if ((l.estado || '').includes('Desierto')) {
                estadoBadge = '<span class="badge-status badge-danger"><i class="fa-solid fa-ban"></i> Desierto</span>';
            }

            return `
                <tr>
                    <td style="font-family: var(--font-mono); font-weight: 700; color: #0284c7; white-space: nowrap;">
                        ${l.nroConvocatoria}
                        <div style="font-size: 10px; color: var(--text-muted); font-weight: normal;">${l.tipoProceso} · Año ${l.anio || '2026'}</div>
                    </td>
                    <td style="text-align: center;">${objetoBadge}</td>
                    <td>
                        <strong style="color: var(--text-primary); font-size: 12.5px; display: block; line-height: 1.35;">${l.descripcion}</strong>
                        <span style="font-size: 10.5px; color: var(--text-muted);"><i class="fa-solid fa-landmark"></i> ${l.entidadNombre} (RUC: ${l.entidadRuc})</span>
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-weight: 800; font-size: 12.5px; color: var(--text-primary); white-space: nowrap;">
                        S/. ${(l.valorEstimado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style="text-align: center; white-space: nowrap; font-size: 11.5px; color: var(--text-secondary);">
                        ${l.fechaConvocatoria}
                    </td>
                    <td>
                        <div style="font-size: 11.5px; font-weight: 600; color: var(--text-primary);">${l.ganadorRazonSocial}</div>
                        ${l.ganadorRuc ? `<div style="font-size: 10.5px; font-family: var(--font-mono); color: #0284c7;">RUC: ${l.ganadorRuc}</div>` : ''}
                    </td>
                    <td style="text-align: center; white-space: nowrap;">
                        ${estadoBadge}
                        <div style="margin-top: 5px;">
                            <a href="${l.enlaceSeace}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="display: inline-block; padding: 3px 8px; font-size: 10.5px; text-decoration: none; border-radius: 4px;">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i> Bases SEACE
                            </a>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords, 'siga-osce-pagination', (p) => {
            this.currentFilter.page = p;
            this.loadLicitaciones();
        });
    },

    async loadSanciones() {
        const tbody = document.getElementById('siga-osce-sanciones-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="6" class="siga-loading" style="text-align: center; padding: 32px;"><i class="fa-solid fa-spinner fa-spin" style="font-size: 20px; color: #ef4444; margin-bottom: 8px;"></i><br>Consultando Registro Oficial de Proveedores Sancionados por el Tribunal del OSCE...</td></tr>`;

        const res = await window.SigaApi.getProveedoresSancionados(this.sancionesFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="siga-empty" style="text-align: center; padding: 32px; color: var(--text-muted);"><i class="fa-solid fa-shield-check" style="font-size: 24px; color: #10b981; margin-bottom: 8px;"></i><br>No se registran proveedores sancionados en este filtro.</td></tr>`;
            return;
        }

        tbody.innerHTML = res.data.map(p => {
            const s = p.sancionOsce;
            const esVigente = s.estado && s.estado.includes('Vigente');
            return `
                <tr>
                    <td style="font-family: var(--font-mono); font-weight: 700; color: #ef4444; white-space: nowrap;">${p.ruc}</td>
                    <td>
                        <strong style="color: var(--text-primary); font-size: 12.5px;">${p.razonSocial}</strong>
                        <div style="font-size: 11px; color: var(--text-muted);">${p.giro || 'Servicios Generales'} · ${p.tipoPersona || 'Persona Jurídica'}</div>
                    </td>
                    <td style="text-align: center; white-space: nowrap;">
                        <span class="badge-status ${esVigente ? 'badge-danger' : 'badge-warning'}">
                            <i class="fa-solid ${esVigente ? 'fa-ban' : 'fa-triangle-exclamation'}"></i> ${s.estado}
                        </span>
                    </td>
                    <td style="font-family: var(--font-mono); font-size: 11px; color: #0284c7; white-space: nowrap;">
                        <strong>${s.nroResolucion || 'Res. Tribunal'}</strong>
                        <div style="font-size: 10px; color: var(--text-muted);">${s.tribunal || 'Tribunal OSCE'}</div>
                    </td>
                    <td style="font-size: 11.5px; color: var(--text-secondary); max-width: 320px; line-height: 1.35;">
                        ${s.infraccion || 'Infracción según normativa de contrataciones del Estado'}
                    </td>
                    <td style="font-size: 11px; font-family: var(--font-mono); color: var(--text-primary); white-space: nowrap; text-align: center;">
                        ${s.periodo || 'Temporal'}
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords, 'siga-osce-sanciones-pagination', (p) => {
            this.sancionesFilter.page = p;
            this.loadSanciones();
        });
    },

    async verificarProveedor(ruc) {
        if (!ruc) {
            alert('Por favor ingrese un número de RUC para consultar en el Tribunal de Contrataciones del OSCE.');
            return;
        }

        const box = document.getElementById('resultado-verificacion-osce');
        if (!box) return;

        box.style.display = 'block';
        box.innerHTML = `<div style="text-align: center; padding: 18px; color: var(--text-muted);"><i class="fa-solid fa-spinner fa-spin"></i> Verificando situación legal en el Registro Nacional de Proveedores y Tribunal del OSCE...</div>`;

        const res = await window.SigaApi.verificarSancionOsce(ruc);
        if (!res || !res.success) {
            box.innerHTML = `<div style="padding: 16px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 8px; color: #ef4444;"><i class="fa-solid fa-triangle-exclamation"></i> Error al consultar el servicio del OSCE.</div>`;
            return;
        }

        const s = res.sancion || {};
        const tieneSancion = s.tieneSancion;
        const esVigente = s.estado && s.estado.includes('Vigente');

        box.innerHTML = `
            <div style="padding: 16px; border-radius: 8px; border: 1px solid ${tieneSancion ? (esVigente ? '#ef4444' : '#f59e0b') : '#10b981'}; background: ${tieneSancion ? (esVigente ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)') : 'rgba(16, 185, 129, 0.08)'}; margin-top: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
                    <div>
                        <strong style="font-size: 14.5px; color: var(--text-primary);">${res.razonSocial}</strong>
                        <span style="font-family: var(--font-mono); margin-left: 8px; color: #0284c7; font-weight: 700;">RUC: ${res.ruc}</span>
                    </div>
                    <span class="badge-status ${tieneSancion ? (esVigente ? 'badge-danger' : 'badge-warning') : 'badge-success'}" style="font-size: 12px; padding: 5px 12px; font-weight: 700;">
                        <i class="fa-solid ${tieneSancion ? (esVigente ? 'fa-ban' : 'fa-triangle-exclamation') : 'fa-circle-check'}"></i> ${s.estado || 'Habilitado'}
                    </span>
                </div>
                <div style="font-size: 12px; color: var(--text-secondary); line-height: 1.5; margin-top: 6px;">
                    <div><strong>Estado Legal RNP:</strong> ${s.tipoInhabilitacion || 'Sin inhabilitación'}</div>
                    ${s.nroResolucion ? `<div><strong>Resolución del Tribunal:</strong> <span style="font-family: var(--font-mono); color: #0284c7; font-weight: 700;">${s.nroResolucion}</span> (${s.tribunal || 'OSCE'})</div>` : ''}
                    <div><strong>Detalle / Causal:</strong> ${s.infraccion || 'Conforme a normativa'}</div>
                    ${s.periodo ? `<div><strong>Periodo de Inhabilitación:</strong> <span style="font-family: var(--font-mono); font-weight: 600;">${s.periodo}</span></div>` : ''}
                </div>
            </div>
        `;
    },

    renderPagination(page, totalPages, totalRecords, containerId, onPage) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: containerId,
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 15,
                itemLabel: 'registros',
                onPageChange: (newPage) => {
                    if (onPage) onPage(newPage);
                },
                onPageSizeChange: (newLimit) => {
                    this.currentFilter.limit = newLimit;
                    if (onPage) onPage(1);
                }
            });
        }
    }
};

window.SigaOsce = SigaOsce;
