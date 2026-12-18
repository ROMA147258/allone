/**
 * ==============================================================================
 * MÓDULO 1: LOGÍSTICA & ADQUISICIONES SIGA (OC / OS)
 * ==============================================================================
 */

const SigaLogistica = {
    initialized: false,
    currentFilter: { tipo: 'TODOS', anio: 'TODOS', rangoMonto: 'TODOS', orden: 'monto_desc', search: '', fechaDesde: '', fechaHasta: '', page: 1, limit: 20 },

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadResumen();
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-logistica-search');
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

        const filterOrden = document.getElementById('siga-logistica-orden');
        if (filterOrden) {
            filterOrden.addEventListener('change', (e) => {
                this.currentFilter.orden = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterTipo = document.getElementById('siga-logistica-tipo');
        if (filterTipo) {
            filterTipo.addEventListener('change', (e) => {
                this.currentFilter.tipo = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterAnio = document.getElementById('siga-logistica-anio');
        if (filterAnio) {
            filterAnio.addEventListener('change', (e) => {
                this.currentFilter.anio = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterRango = document.getElementById('siga-logistica-rango');
        if (filterRango) {
            filterRango.addEventListener('change', (e) => {
                this.currentFilter.rangoMonto = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const btnLimpiar = document.getElementById('btn-limpiar-filtros-log');
        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                const searchEl = document.getElementById('siga-logistica-search');
                const anioEl = document.getElementById('siga-logistica-anio');
                const tipoEl = document.getElementById('siga-logistica-tipo');
                const ordenEl = document.getElementById('siga-logistica-orden');

                if (searchEl) searchEl.value = '';
                if (anioEl) anioEl.value = '';
                if (tipoEl) tipoEl.value = 'TODOS';
                if (ordenEl) ordenEl.value = 'monto_desc';

                this.currentFilter = { tipo: 'TODOS', anio: 'TODOS', rangoMonto: 'TODOS', orden: 'monto_desc', search: '', fechaDesde: '', fechaHasta: '', page: 1, limit: 20 };
                this.loadData();
            });
        }
    },

    async loadResumen() {
        const res = await window.SigaApi.getLogisticaResumen();
        if (!res || !res.success) return;

        const kpiOC = document.getElementById('kpi-siga-oc-count');
        const kpiOS = document.getElementById('kpi-siga-os-count');
        const kpiMonto = document.getElementById('kpi-siga-monto-total');

        if (kpiOC) kpiOC.textContent = (res.totalOC || 0).toLocaleString();
        if (kpiOS) kpiOS.textContent = (res.totalOS || 0).toLocaleString();
        if (kpiMonto) kpiMonto.textContent = `S/. ${(res.montoGlobal || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

        if (window.SigaCharts) {
            window.SigaCharts.renderLogistica(res);
        }
    },

    async loadData() {
        const tbody = document.getElementById('siga-logistica-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="7" class="siga-loading"><i class="fa-solid fa-spinner fa-spin"></i> Cargando órdenes de compra y servicio...</td></tr>`;

        const res = await window.SigaApi.getOrdenes(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="siga-empty">No se encontraron órdenes con los criterios ingresados.</td></tr>`;
            const pag = document.getElementById('siga-logistica-pagination');
            if (pag) pag.innerHTML = '';
            return;
        }

        // Sincronizar KPIs ejecutivos con el filtro aplicado
        if (res.resumenFiltrado) {
            const kpiOC = document.getElementById('kpi-siga-oc-count');
            const kpiOS = document.getElementById('kpi-siga-os-count');
            const kpiMonto = document.getElementById('kpi-siga-monto-total');
            if (kpiOC) kpiOC.textContent = (res.resumenFiltrado.totalOC || 0).toLocaleString();
            if (kpiOS) kpiOS.textContent = (res.resumenFiltrado.totalOS || 0).toLocaleString();
            if (kpiMonto) kpiMonto.textContent = `S/. ${(res.resumenFiltrado.montoGlobal || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        }

        // Sincronizar diagramas y gráficas analíticas con el filtro aplicado
        if (window.SigaCharts && (res.chartData || res.resumenFiltrado)) {
            window.SigaCharts.renderLogistica(res.chartData || res.resumenFiltrado);
        }

        tbody.innerHTML = res.data.map(item => `
            <tr>
                <td style="text-align: center;"><span class="badge ${item.tipo === 'COMPRA' ? 'badge-oc' : 'badge-os'}">${item.tipo}</span></td>
                <td style="font-weight: 700; font-family: var(--font-mono); color: var(--accent-blue);">N° ${item.nroOrden}</td>
                <td style="font-family: var(--font-mono); font-size: 12px; white-space: nowrap; text-align: center;">${item.fecha}</td>
                <td style="font-weight: 600;">${item.proveedor || item.dependencia || '-'}</td>
                <td style="font-size: 12px; color: var(--text-secondary); max-width: 280px; line-height: 1.35;">${item.item}</td>
                <td style="text-align: right; font-weight: 800; color: #10b981; font-family: var(--font-mono); white-space: nowrap;">
                    S/. ${(item.totalSoles || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </td>
                <td style="text-align: center;"><span class="badge-status badge-success">Registrado</span></td>
            </tr>
        `).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords);
    },

    renderPagination(page, totalPages, totalRecords) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: 'siga-logistica-pagination',
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 20,
                itemLabel: 'órdenes (OC/OS)',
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

window.SigaLogistica = SigaLogistica;
