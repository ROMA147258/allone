/**
 * ==============================================================================
 * MÓDULO DE TESORERÍA & RECAUDACIÓN MUNICIPAL (INGRESOS TUPA / CAJA)
 * ==============================================================================
 * Control de ingresos directos multianuales (2023 - 2026):
 * - Levantamiento de Desmonte y RCD
 * - Alquiler de Lozas y Complejos Deportivos
 * - Derechos Administrativos TUPA y Licencias
 * - Arbitrios y Tasas Municipales
 */

const SigaTesoreria = {
    initialized: false,
    currentFilter: { search: '', anio: '2026', categoria: '', medioPago: '', fechaInicio: '', fechaFin: '', orden: 'fecha_desc', page: 1, limit: 20 },
    currentData: [],

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-tes-search');
        if (searchInput) {
            let debounceTimer;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.currentFilter.search = e.target.value.trim();
                    this.currentFilter.page = 1;
                    this.loadData();
                }, 300);
            });
        }

        const filterAnio = document.getElementById('siga-tes-anio');
        if (filterAnio) {
            filterAnio.addEventListener('change', (e) => {
                this.currentFilter.anio = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterConcepto = document.getElementById('siga-tes-concepto') || document.getElementById('siga-tes-categoria');
        if (filterConcepto) {
            filterConcepto.addEventListener('change', (e) => {
                this.currentFilter.categoria = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterMedio = document.getElementById('siga-tes-medio');
        if (filterMedio) {
            filterMedio.addEventListener('change', (e) => {
                this.currentFilter.medioPago = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterInicio = document.getElementById('siga-tes-fecha-inicio');
        if (filterInicio) {
            filterInicio.addEventListener('change', (e) => {
                this.currentFilter.fechaInicio = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterFin = document.getElementById('siga-tes-fecha-fin');
        if (filterFin) {
            filterFin.addEventListener('change', (e) => {
                this.currentFilter.fechaFin = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const btnRefresh = document.getElementById('btn-tes-refresh');
        if (btnRefresh) {
            btnRefresh.addEventListener('click', () => {
                btnRefresh.classList.add('rotating');
                this.loadData().finally(() => {
                    setTimeout(() => btnRefresh.classList.remove('rotating'), 600);
                });
            });
        }
    },

    async loadData() {
        const tbody = document.getElementById('siga-tes-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="7" class="siga-loading" style="text-align: center; padding: 32px;"><i class="fa-solid fa-spinner fa-spin" style="font-size: 20px; color: #10b981; margin-bottom: 8px;"></i><br>Cargando recaudación de tesorería y caja...</td></tr>`;

        const res = await window.SigaApi.getTesoreriaIngresos(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="siga-empty" style="text-align: center; padding: 32px; color: var(--text-muted);"><i class="fa-solid fa-cash-register" style="font-size: 24px; margin-bottom: 8px;"></i><br>No se encontraron recibos de ingreso con los filtros seleccionados.</td></tr>`;
            
            // KPIs a 0
            this._updateKpis({ totalRecaudado: 0, totalRecibos: 0, desmonteSoles: 0, desmonteCant: 0, lozasSoles: 0, lozasCant: 0, tupaSoles: 0, tupaCant: 0 });
            if (window.SigaCharts) {
                window.SigaCharts.renderTesoreria({ categorias: { desmonte: 0, lozas: 0, tupa: 0, arbitrios: 0 }, mesesMontos: new Array(12).fill(0), mediosMontos: [0, 0, 0, 0] });
            }
            this.renderPagination(1, 1, 0);
            return;
        }

        this.currentData = res.data;

        // Actualizar KPIs
        if (res.kpis) {
            this._updateKpis(res.kpis);
        }

        // Renderizar diagramas sincronizados con los filtros
        if (window.SigaCharts && res.chartData) {
            window.SigaCharts.renderTesoreria(res.chartData);
        }

        tbody.innerHTML = res.data.map(r => {
            // Badges por categoría
            let catBadge = '<span class="badge badge-neutral">Servicio</span>';
            if (r.categoria === 'Desmonte') {
                catBadge = '<span class="badge" style="background: rgba(245, 158, 11, 0.18); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.35); font-weight: 700;"><i class="fa-solid fa-truck-pickup"></i> Desmonte / RCD</span>';
            } else if (r.categoria === 'Lozas Deportivas') {
                catBadge = '<span class="badge" style="background: rgba(16, 185, 129, 0.18); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.35); font-weight: 700;"><i class="fa-solid fa-futbol"></i> Lozas & Deportes</span>';
            } else if (r.categoria === 'TUPA & Trámites') {
                catBadge = '<span class="badge" style="background: rgba(37, 99, 235, 0.18); color: #60a5fa; border: 1px solid rgba(37, 99, 235, 0.35); font-weight: 700;"><i class="fa-solid fa-file-signature"></i> TUPA & Licencias</span>';
            } else if (r.categoria === 'Arbitrios & Servicios') {
                catBadge = '<span class="badge" style="background: rgba(139, 92, 246, 0.18); color: #c084fc; border: 1px solid rgba(139, 92, 246, 0.35); font-weight: 700;"><i class="fa-solid fa-broom"></i> Arbitrios / Limpieza</span>';
            }

            // Medio de pago badge
            let medioIcon = 'fa-money-bill-wave';
            if ((r.medioPago || '').includes('Tarjeta')) medioIcon = 'fa-credit-card';
            else if ((r.medioPago || '').includes('Transferencia')) medioIcon = 'fa-building-columns';
            else if ((r.medioPago || '').includes('Yape') || (r.medioPago || '').includes('QR')) medioIcon = 'fa-qrcode';

            const monto = (r.montoTotal || r.totalMonto || 0);

            return `
                <tr>
                    <td style="font-family: var(--font-mono); font-weight: 700; color: #10b981; white-space: nowrap;">
                        <i class="fa-solid fa-receipt" style="font-size: 11px; margin-right: 4px;"></i>${r.nroRecibo}
                    </td>
                    <td style="white-space: nowrap; font-size: 11.5px; color: var(--text-secondary);">
                        ${r.fecha} <span style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">${r.hora}</span>
                    </td>
                    <td>
                        <strong style="color: var(--text-primary); font-size: 12.5px; display: block; line-height: 1.35;">${r.contribuyente}</strong>
                        <span style="font-size: 10.5px; color: var(--text-muted); font-family: var(--font-mono);">${r.documento || r.docIdentidad || ''} · ${r.caja || 'Caja Central'}</span>
                    </td>
                    <td>
                        <div style="margin-bottom: 4px;">${catBadge}</div>
                        <span style="font-size: 12px; color: var(--text-primary); display: block; line-height: 1.3;">${r.concepto}</span>
                        <span style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">Clasificador: ${r.clasificador} · Cant: ${r.cantidad || 1} ${r.unidadMedida || ''}</span>
                    </td>
                    <td>
                        <span class="badge badge-neutral" style="font-size: 11px; white-space: nowrap;">
                            <i class="fa-solid ${medioIcon}"></i> ${r.medioPago}
                        </span>
                    </td>
                    <td style="text-align: right; font-family: var(--font-mono); font-weight: 800; font-size: 13px; color: #10b981; white-space: nowrap;">
                        S/. ${monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style="text-align: center; white-space: nowrap;">
                        <span class="badge-status ${r.estado && r.estado.includes('Cobrado') ? 'badge-success' : 'badge-danger'}">
                            <i class="fa-solid ${r.estado && r.estado.includes('Cobrado') ? 'fa-check' : 'fa-xmark'}"></i> ${r.estado}
                        </span>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords);
    },

    _updateKpis(kpis) {
        const kpiTotal = document.getElementById('kpi-tes-total-monto');
        if (kpiTotal) kpiTotal.textContent = `S/. ${(kpis.totalRecaudado || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        const kpiTotalCant = document.getElementById('kpi-tes-total-cant');
        if (kpiTotalCant) kpiTotalCant.textContent = `${(kpis.totalRecibos || 0).toLocaleString()} recibos emitidos`;

        const kpiDesmonte = document.getElementById('kpi-tes-desmonte-monto');
        if (kpiDesmonte) kpiDesmonte.textContent = `S/. ${(kpis.desmonteSoles || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        const kpiDesmonteCant = document.getElementById('kpi-tes-desmonte-cant');
        if (kpiDesmonteCant) kpiDesmonteCant.textContent = `${(kpis.desmonteCant || 0).toLocaleString()} servicios cobrados`;

        const kpiLozas = document.getElementById('kpi-tes-lozas-monto');
        if (kpiLozas) kpiLozas.textContent = `S/. ${(kpis.lozasSoles || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        const kpiLozasCant = document.getElementById('kpi-tes-lozas-cant');
        if (kpiLozasCant) kpiLozasCant.textContent = `${(kpis.lozasCant || 0).toLocaleString()} reservas / horas`;

        const kpiTupa = document.getElementById('kpi-tes-tupa-monto');
        if (kpiTupa) kpiTupa.textContent = `S/. ${(kpis.tupaSoles || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        const kpiTupaCant = document.getElementById('kpi-tes-tupa-cant');
        if (kpiTupaCant) kpiTupaCant.textContent = `${(kpis.tupaCant || 0).toLocaleString()} expedientes tramitados`;
    },

    renderPagination(page, totalPages, totalRecords) {
        if (window.SigaPagination) {
            window.SigaPagination.render({
                containerId: 'siga-tes-pagination',
                page: page || 1,
                totalPages: totalPages || 1,
                totalRecords: totalRecords || 0,
                limit: this.currentFilter.limit || 20,
                itemLabel: 'recibos de caja',
                onPageChange: (newPage) => {
                    this.currentFilter.page = newPage;
                    this.loadData();
                },
                onPageSizeChange: (newLimit) => {
                    this.currentFilter.limit = newLimit;
                    this.currentFilter.page = 1;
                    this.loadData();
                }
            });
        }
    }
};

window.SigaTesoreria = SigaTesoreria;
