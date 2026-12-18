/**
 * ==============================================================================
 * MÓDULO 4: MARGESÍ DE BIENES Y PATRIMONIO MUNICIPAL SIGA
 * ==============================================================================
 */

const SigaPatrimonio = {
    initialized: false,
    currentFilter: { search: '', categoria: '', centroCosto: '', orden: 'alfa_asc', page: 1, limit: 20 },
    currentData: [],

    async init() {
        if (this.initialized) return;
        this.initialized = true;

        this.bindEvents();
        await this.loadData();
    },

    bindEvents() {
        const searchInput = document.getElementById('siga-patri-search');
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

        const filterOrden = document.getElementById('siga-patri-orden');
        if (filterOrden) {
            filterOrden.addEventListener('change', (e) => {
                this.currentFilter.orden = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterCat = document.getElementById('siga-patri-categoria');
        if (filterCat) {
            filterCat.addEventListener('change', (e) => {
                this.currentFilter.categoria = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }

        const filterCC = document.getElementById('siga-patri-cc');
        if (filterCC) {
            filterCC.addEventListener('change', (e) => {
                this.currentFilter.centroCosto = e.target.value;
                this.currentFilter.page = 1;
                this.loadData();
            });
        }
    },

    async loadData() {
        const tbody = document.getElementById('siga-patri-tbody');
        if (!tbody) return;

        tbody.innerHTML = `<tr><td colspan="5" class="siga-loading" style="text-align: center; padding: 32px;"><i class="fa-solid fa-spinner fa-spin" style="font-size: 20px; color: var(--accent-blue); margin-bottom: 8px;"></i><br>Cargando margesí de activos...</td></tr>`;

        const res = await window.SigaApi.getActivos(this.currentFilter);
        if (!res || !res.success || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="siga-empty" style="text-align: center; padding: 32px; color: var(--text-muted);"><i class="fa-solid fa-box-open" style="font-size: 24px; margin-bottom: 8px;"></i><br>No se encontraron activos registrados con los filtros aplicados.</td></tr>`;
            const pag = document.getElementById('siga-patri-pagination');
            if (pag) pag.innerHTML = '';
            
            // Actualizar KPIs a 0
            const kpiActivos = document.getElementById('kpi-siga-activos-count');
            if (kpiActivos) kpiActivos.textContent = '0';
            const kpiBueno = document.getElementById('kpi-siga-activos-bueno');
            if (kpiBueno) kpiBueno.textContent = '0';
            const kpiRegular = document.getElementById('kpi-siga-activos-regular');
            if (kpiRegular) kpiRegular.textContent = '0';
            const kpiValor = document.getElementById('kpi-siga-activos-valor');
            if (kpiValor) kpiValor.textContent = 'S/. 0';

            if (window.SigaCharts && typeof window.SigaCharts.renderPatrimonio === 'function') {
                window.SigaCharts.renderPatrimonio(res?.chartData || { computo: 0, mobiliario: 0, maquinaria: 0, vehiculos: 0, topAreasLabels: [], topAreasValues: [] });
            }
            return;
        }

        this.currentData = res.data;

        // Poblar combo de centros de costo
        const filterCC = document.getElementById('siga-patri-cc');
        if (filterCC && filterCC.options.length <= 1 && res.centrosCostoDisponibles) {
            res.centrosCostoDisponibles.forEach(cc => {
                const opt = document.createElement('option');
                if (typeof cc === 'object' && cc !== null) {
                    opt.value = cc.code;
                    opt.textContent = cc.label;
                } else {
                    opt.value = cc;
                    opt.textContent = cc;
                }
                filterCC.appendChild(opt);
            });
        }

        // Actualizar KPIs ejecutivos sincronizados
        const kpiActivos = document.getElementById('kpi-siga-activos-count');
        if (kpiActivos) {
            kpiActivos.textContent = (res.kpis?.totalActivos !== undefined ? res.kpis.totalActivos : res.totalRecords).toLocaleString();
        }
        const kpiBueno = document.getElementById('kpi-siga-activos-bueno');
        if (kpiBueno && res.kpis?.totalBueno !== undefined) {
            kpiBueno.textContent = res.kpis.totalBueno.toLocaleString();
        }
        const kpiRegular = document.getElementById('kpi-siga-activos-regular');
        if (kpiRegular && res.kpis?.totalRegular !== undefined) {
            kpiRegular.textContent = res.kpis.totalRegular.toLocaleString();
        }
        const kpiValor = document.getElementById('kpi-siga-activos-valor');
        if (kpiValor && res.kpis?.totalValorInventario !== undefined) {
            kpiValor.textContent = 'S/. ' + res.kpis.totalValorInventario.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        }

        // Renderizar gráficos sincronizados con la población filtrada
        if (window.SigaCharts && typeof window.SigaCharts.renderPatrimonio === 'function') {
            window.SigaCharts.renderPatrimonio(res.chartData || res);
        }

        // Generar filas de la tabla con campos 100% normalizados y legibles
        tbody.innerHTML = res.data.map(a => {
            const codigo = a.codigoMargesi || a.codigoActivo || 'S/C';
            const nombre = a.nombreActivo || a.descripcion || 'Sin descripción';
            const cc = a.centroCosto || '01.01';
            const area = a.area || 'ADMINISTRACIÓN CENTRAL';
            const custodio = a.custodio || a.empleadoResponsable || 'Sin custodio asignado';
            const dni = a.dniCustodio ? `<span style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">(DNI: ${a.dniCustodio})</span>` : '';
            const estadoConserv = a.estadoConservacion || 'Bueno';
            const valor = a.valorInicial > 0 ? `S/. ${a.valorInicial.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : null;

            // Determinar estilo de badge según estado de conservación
            let badgeClass = 'badge-success';
            let badgeIcon = 'fa-circle-check';
            let badgeStyle = '';
            if (estadoConserv === 'Regular') {
                badgeClass = 'badge-warning';
                badgeIcon = 'fa-triangle-exclamation';
                badgeStyle = 'background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3);';
            } else if (estadoConserv === 'Malo') {
                badgeClass = 'badge-danger';
                badgeIcon = 'fa-circle-xmark';
                badgeStyle = 'background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3);';
            }

            // Subtítulo con detalles técnicos (marca, serie, valor)
            const detalles = [];
            if (a.marca && a.marca !== 'S/M') detalles.push(`<i class="fa-solid fa-tag"></i> ${a.marca}`);
            if (a.modelo && a.modelo !== 'S/M') detalles.push(`${a.modelo}`);
            if (a.serie && a.serie !== 'S/S') detalles.push(`<i class="fa-solid fa-barcode"></i> ${a.serie}`);
            if (valor) detalles.push(`<span style="color: #10b981; font-weight: 600;">${valor}</span>`);

            return `
                <tr style="cursor: pointer;" onclick="SigaPatrimonio.showDetail('${codigo}')" title="Clic para ver ficha técnica detallada del bien">
                    <td style="font-family: var(--font-mono); font-weight: 700; color: var(--accent-blue); white-space: nowrap;">
                        <i class="fa-solid fa-cube" style="font-size: 11px; margin-right: 4px; opacity: 0.7;"></i>${codigo}
                    </td>
                    <td>
                        <div style="font-weight: 700; color: var(--text-primary); font-size: 13px;">${nombre}</div>
                        ${detalles.length > 0 ? `<div style="font-size: 11px; color: var(--text-muted); display: flex; flex-wrap: wrap; gap: 8px; margin-top: 3px;">${detalles.join(' • ')}</div>` : ''}
                    </td>
                    <td>
                        <div><span class="badge badge-neutral" style="font-family: var(--font-mono); font-size: 11px; font-weight: 700;">${cc}</span></div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${area}">${area}</div>
                    </td>
                    <td>
                        <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--text-primary);">
                            <i class="fa-solid fa-user-check" style="color: #10b981;"></i> ${custodio}
                        </div>
                        ${dni ? `<div>${dni}</div>` : ''}
                    </td>
                    <td style="text-align: center;">
                        <span class="badge-status ${badgeClass}" style="${badgeStyle} display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; padding: 4px 8px; border-radius: 6px;">
                            <i class="fa-solid ${badgeIcon}"></i> ${estadoConserv}
                        </span>
                        <div style="font-size: 10px; color: var(--text-muted); margin-top: 2px;">${a.estado || 'Operativo'}</div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(res.page, res.totalPages, res.totalRecords);
    },

    renderPagination(page, totalPages, totalRecords) {
        const container = document.getElementById('siga-patri-pagination');
        if (!container) return;

        container.innerHTML = `
            <div class="siga-pagination-info">Página <strong>${page}</strong> de <strong>${totalPages}</strong> (${totalRecords.toLocaleString()} activos encontrados)</div>
            <div class="siga-pagination-btns" style="display: flex; gap: 6px;">
                <button class="btn-page" ${page <= 1 ? 'disabled' : ''} onclick="SigaPatrimonio.changePage(1)" title="Primera página">
                    <i class="fa-solid fa-angles-left"></i>
                </button>
                <button class="btn-page" ${page <= 1 ? 'disabled' : ''} onclick="SigaPatrimonio.changePage(${page - 1})" title="Página anterior">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
                <span style="font-size: 12px; font-weight: 600; padding: 6px 12px; background: var(--bg-card); border-radius: 6px; border: 1px solid var(--border-color);">${page} / ${totalPages}</span>
                <button class="btn-page" ${page >= totalPages ? 'disabled' : ''} onclick="SigaPatrimonio.changePage(${page + 1})" title="Página siguiente">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
                <button class="btn-page" ${page >= totalPages ? 'disabled' : ''} onclick="SigaPatrimonio.changePage(${totalPages})" title="Última página">
                    <i class="fa-solid fa-angles-right"></i>
                </button>
            </div>
        `;
    },

    changePage(newPage) {
        this.currentFilter.page = newPage;
        this.loadData();
    },

    showDetail(codigo) {
        const asset = this.currentData.find(a => (a.codigoMargesi || a.codigoActivo) === codigo);
        if (!asset) return;

        let modal = document.getElementById('modal-patrimonio-detail');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'modal-patrimonio-detail';
            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(4px);
                display: flex; align-items: center; justify-content: center; z-index: 99999; padding: 16px;
            `;
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div style="background: var(--bg-card, #1e293b); border: 1px solid var(--border-color, #334155); border-radius: 12px; width: 100%; max-width: 600px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); padding: 24px; color: var(--text-primary, #f8fafc);">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; border-bottom: 1px solid var(--border-color, #334155); padding-bottom: 12px;">
                    <div>
                        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-blue, #38bdf8); font-weight: 700;">
                            <i class="fa-solid fa-tags"></i> Ficha de Activo Patrimonial
                        </div>
                        <h2 style="margin: 4px 0 0 0; font-size: 18px; font-weight: 700;">${asset.nombreActivo}</h2>
                        <div style="font-family: var(--font-mono); font-size: 13px; color: #94a3b8; margin-top: 2px;">CÓDIGO MARGESÍ: <strong>${asset.codigoMargesi}</strong></div>
                    </div>
                    <button onclick="document.getElementById('modal-patrimonio-detail').style.display='none'" style="background: transparent; border: none; color: #94a3b8; font-size: 20px; cursor: pointer; padding: 4px;">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px;">
                    <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color, #334155);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 2px;">Marca</div>
                        <div style="font-weight: 600;">${asset.marca || 'S/M'}</div>
                    </div>
                    <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color, #334155);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 2px;">Modelo</div>
                        <div style="font-weight: 600;">${asset.modelo || 'S/M'}</div>
                    </div>
                    <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color, #334155);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 2px;">N° de Serie</div>
                        <div style="font-weight: 600; font-family: var(--font-mono);">${asset.serie || 'S/S'}</div>
                    </div>
                    <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color, #334155);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 2px;">Valor Inicial en Libros</div>
                        <div style="font-weight: 700; color: #10b981; font-size: 15px;">S/. ${(asset.valorInicial || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</div>
                    </div>
                </div>

                <div style="background: rgba(255,255,255,0.03); padding: 14px; border-radius: 8px; border: 1px solid var(--border-color, #334155); margin-bottom: 14px;">
                    <div style="font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Ubicación & Centro de Costo</div>
                    <div style="font-weight: 700; font-size: 14px;">${asset.centroCosto} — ${asset.area}</div>
                </div>

                <div style="background: rgba(255,255,255,0.03); padding: 14px; border-radius: 8px; border: 1px solid var(--border-color, #334155); margin-bottom: 20px;">
                    <div style="font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Custodio Responsable</div>
                    <div style="font-weight: 700; font-size: 14px; color: #38bdf8; display: flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-user-check" style="color: #10b981;"></i> ${asset.custodio}
                    </div>
                    ${asset.dniCustodio ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">DNI: ${asset.dniCustodio}</div>` : ''}
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color, #334155); padding-top: 14px;">
                    <div>
                        <span class="badge-status ${asset.estadoConservacion === 'Malo' ? 'badge-danger' : (asset.estadoConservacion === 'Regular' ? 'badge-warning' : 'badge-success')}">
                            Estado: ${asset.estadoConservacion} (${asset.estado})
                        </span>
                    </div>
                    <button onclick="document.getElementById('modal-patrimonio-detail').style.display='none'" class="btn btn-primary" style="padding: 8px 20px; font-size: 13px; font-weight: 600; cursor: pointer; border-radius: 6px;">
                        Cerrar Ficha
                    </button>
                </div>
            </div>
        `;
        modal.style.display = 'flex';
        modal.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };
    }
};

window.SigaPatrimonio = SigaPatrimonio;
