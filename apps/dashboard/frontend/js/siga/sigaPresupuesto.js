/**
 * ==============================================================================
 * MÓDULO 5: CUADRO MULTIANUAL DE NECESIDADES (CMN) SIGA
 * ==============================================================================
 */

const SigaPresupuesto = {
    initialized: false,
    currentFilter: { search: '', tipoGasto: 'TODOS', unidad: 'TODOS', orden: 'monto_desc', page: 1, limit: 20 },

    async init() {
        if (!this.initialized) {
            this.initialized = true;
            this.bindEvents();
        }
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-pres-search');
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

        const filterOrden = document.getElementById('siga-pres-orden');
        if (filterOrden) {
            filterOrden.addEventListener('change', (e) => {
                this.currentFilter.orden = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterTipo = document.getElementById('siga-pres-tipo');
        if (filterTipo) {
            filterTipo.addEventListener('change', (e) => {
                this.currentFilter.tipoGasto = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterUnidad = document.getElementById('siga-pres-unidad');
        if (filterUnidad) {
            filterUnidad.addEventListener('change', (e) => {
                this.currentFilter.unidad = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const btnLimpiar = document.getElementById('btn-limpiar-filtros-pres');
        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                const searchEl = document.getElementById('siga-pres-search');
                const tipoEl = document.getElementById('siga-pres-tipo');
                const unidadEl = document.getElementById('siga-pres-unidad');
                const ordenEl = document.getElementById('siga-pres-orden');

                if (searchEl) searchEl.value = '';
                if (tipoEl) tipoEl.value = '';
                if (unidadEl) unidadEl.value = '';
                if (ordenEl) ordenEl.value = 'monto_desc';

                this.currentFilter = { search: '', tipoGasto: 'TODOS', unidad: 'TODOS', orden: 'monto_desc', page: 1, limit: 20 };
                this.loadData();
            });
        }
    },

    async loadData() {
        const tbody = document.getElementById('siga-pres-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="6" class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando cuadro de necesidades...</td></tr>`;

        const res = await window.SigaApi.getPresupuesto(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="siga-empty">No se encontraron ítems presupuestados con los filtros seleccionados.</td></tr>`;
            const kpiMonto = document.getElementById('kpi-siga-pres-total');
            if (kpiMonto) kpiMonto.textContent = 'S/. 0.00';
            if (window.SigaCharts) {
                window.SigaCharts.renderPresupuesto(res?.chartData || { montoBienes: 0, montoServicios: 0, montoActivos: 0, topUnidadesLabels: [], topUnidadesValues: [], topUnidadesMontos: [] });
            }
            this.renderPagination(1, 1, 0);
            return;
        }

        const kpiMonto = document.getElementById('kpi-siga-pres-total');
        if (kpiMonto) {
            const totalSoles = res.totalProgramadoSoles !== undefined ? res.totalProgramadoSoles : (res.data ? res.data.reduce((acc, it) => acc + (Number(it.totalValor) || 0), 0) : 0);
            kpiMonto.textContent = `S/. ${totalSoles.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        }

        if (window.SigaCharts) {
            window.SigaCharts.renderPresupuesto(res.chartData || res);
        }

        tbody.innerHTML = res.data.map(item => {
            const badgeTipo = (item.tipo === 'SERVICIO')
                ? '<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 700; font-size: 11px;">SERVICIO</span>'
                : '<span class="badge" style="background: rgba(37, 99, 235, 0.15); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.3); font-weight: 700; font-size: 11px;">BIEN</span>';

            return `
            <tr>
                <td style="font-weight: 700; color: var(--text-primary); line-height: 1.35;">${item.descripcion}</td>
                <td style="font-size: 12px; color: var(--text-secondary); line-height: 1.3;">
                    <strong style="color: var(--text-primary); display: block;">${item.unidad || item.centroCosto}</strong>
                    <span style="font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);">${item.centroCosto || ''}</span>
                </td>
                <td style="text-align: center;"><span class="badge badge-neutral" style="font-family: var(--font-mono); font-size: 11px;">${item.clasificador}</span></td>
                <td style="text-align: center;">${badgeTipo}</td>
                <td style="text-align: right; font-weight: 700; color: var(--accent-blue); font-family: var(--font-mono); white-space: nowrap;">
                    S/. ${(item.precioUnit || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </td>
                <td style="text-align: right; font-weight: 800; color: #10b981; font-family: var(--font-mono); white-space: nowrap;">
                    S/. ${(item.totalValor || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </td>
            </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords);
    },

    renderPagination(page, totalPages, totalRecords) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: 'siga-pres-pagination',
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 20,
                itemLabel: 'ítems programados (CMN)',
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

window.SigaPresupuesto = SigaPresupuesto;
