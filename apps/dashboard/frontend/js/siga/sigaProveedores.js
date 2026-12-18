/**
 * ==============================================================================
 * MÓDULO 2: PADRÓN MAESTRO DE PROVEEDORES SIGA
 * ==============================================================================
 */

const SigaProveedores = {
    initialized: false,
    currentFilter: { search: '', tipoPersona: 'TODOS', giro: '', orden: 'alfa_asc', page: 1, limit: 20 },

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-prov-search');
        if (searchInput) {
            let debounceTimer;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.currentFilter.search = e.target.value;
                    this.currentFilter.page = 1;
                    this.loadData();
                }, 300);
            });
        }

        const filterOrden = document.getElementById('siga-prov-orden');
        if (filterOrden) {
            filterOrden.addEventListener('change', (e) => {
                this.currentFilter.orden = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterTipo = document.getElementById('siga-prov-tipo');
        if (filterTipo) {
            filterTipo.addEventListener('change', (e) => {
                this.currentFilter.tipoPersona = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterGiro = document.getElementById('siga-prov-giro');
        if (filterGiro) {
            filterGiro.addEventListener('change', (e) => {
                this.currentFilter.giro = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }
    },

    async loadData() {
        const tbody = document.getElementById('siga-prov-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="6" class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando padrón de proveedores...</td></tr>`;

        const res = await window.SigaApi.getProveedores(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="siga-empty">No se encontraron proveedores con los filtros seleccionados.</td></tr>`;
            if (window.SigaCharts && res?.chartData) {
                window.SigaCharts.renderProveedores(res.chartData);
            }
            this.renderPagination(1, 1, 0);
            return;
        }

        // Poblar combo de giros si no está poblado
        const filterGiro = document.getElementById('siga-prov-giro');
        if (filterGiro && filterGiro.options.length <= 1 && res.girosDisponibles) {
            res.girosDisponibles.forEach(g => {
                const opt = document.createElement('option');
                opt.value = g;
                opt.textContent = g;
                filterGiro.appendChild(opt);
            });
        }

        if (window.SigaCharts) {
            window.SigaCharts.renderProveedores(res.chartData || res);
        }

        tbody.innerHTML = res.data.map(p => {
            const sancion = p.sancionOsce;
            let osceBadge = '<span class="badge-status badge-success" style="font-size: 11px;"><i class="fa-solid fa-circle-check"></i> Habilitado RNP</span>';
            if (sancion && sancion.tieneSancion) {
                if (sancion.estado.includes('Vigente')) {
                    osceBadge = `<span class="badge-status badge-danger" title="${sancion.infraccion}" style="font-size: 11px; cursor: pointer;"><i class="fa-solid fa-ban"></i> Inhabilitado OSCE</span>`;
                } else {
                    osceBadge = `<span class="badge-status badge-warning" title="${sancion.infraccion}" style="font-size: 11px; cursor: pointer;"><i class="fa-solid fa-triangle-exclamation"></i> Sanción Previa</span>`;
                }
            }

            return `
                <tr>
                    <td style="font-family: var(--font-mono); font-weight: 700; color: var(--accent-blue); text-align: center; white-space: nowrap; min-width: 130px;">${p.ruc || 'N/D'}</td>
                    <td style="font-weight: 700; color: var(--text-primary); min-width: 260px; white-space: normal; word-break: break-word;">${p.razonSocial === '.' ? 'Razón Social no especificada' : p.razonSocial}</td>
                    <td style="text-align: center; min-width: 140px; white-space: nowrap;"><span class="badge ${p.tipoPersona === 'Jurídica' ? 'badge-oc' : 'badge-neutral'}">${p.tipoPersona}</span></td>
                    <td style="min-width: 160px; white-space: normal; word-break: break-word;"><span class="badge badge-neutral" style="font-size: 11px;">${p.giro === '.' ? 'Sin Giro Registrado' : p.giro}</span></td>
                    <td style="font-size: 12px; color: var(--text-secondary); min-width: 280px; line-height: 1.4; white-space: normal; word-break: break-word;">${p.direccion}</td>
                    <td style="text-align: center; white-space: nowrap; min-width: 150px;">
                        ${osceBadge}
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords);
    },

    renderPagination(page, totalPages, totalRecords) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: 'siga-prov-pagination',
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 20,
                itemLabel: 'proveedores',
                onPageChange: (newPage) => this.changePage(newPage),
                onPageSizeChange: (newLimit) => this.changePageSize(newLimit)
            });
        }
    },

    changePage(newPage) {
        this.currentFilter.page = newPage;
        this.loadData();
    },

    changePageSize(newLimit) {
        this.currentFilter.limit = newLimit;
        this.currentFilter.page = 1;
        this.loadData();
    }
};

window.SigaProveedores = SigaProveedores;
