/**
 * ==============================================================================
 * COMPONENTE DE PAGINACIÓN BAJO DEMANDA DE COLECCIONES
 * ==============================================================================
 * Ofrece controles interactivos de paginación por demanda:
 * - Selector de elementos por página (15, 25, 50, 100)
 * - Rango numérico de registros visibles
 * - Navegación directa por números de página con ventana dinámica
 * - Botones de Primera, Anterior, Siguiente y Última página
 */

const SigaPagination = {
    render({ containerId, page = 1, totalPages = 1, totalRecords = 0, limit = 50, itemLabel = 'registros', onPageChange, onPageSizeChange }) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (totalRecords === 0) {
            container.innerHTML = `
                <div class="collection-pagination-container">
                    <div class="collection-pagination-info">
                        <i class="fa-solid fa-circle-info" style="opacity: 0.6;"></i>
                        <span>No hay ${itemLabel} para mostrar</span>
                    </div>
                </div>
            `;
            return;
        }

        const startRec = (page - 1) * limit + 1;
        const endRec = Math.min(page * limit, totalRecords);

        // Generar botones de páginas con ventana inteligente
        let pageButtonsHtml = '';
        const maxVisibleButtons = 5;
        let startPage = Math.max(1, page - 2);
        let endPage = Math.min(totalPages, startPage + maxVisibleButtons - 1);

        if (endPage - startPage < maxVisibleButtons - 1) {
            startPage = Math.max(1, endPage - maxVisibleButtons + 1);
        }

        // Botón Primera Página
        pageButtonsHtml += `
            <button type="button" class="collection-page-btn" ${page <= 1 ? 'disabled' : ''} 
                    data-page="1" title="Primera página">
                <i class="fa-solid fa-angles-left"></i>
            </button>
        `;

        // Botón Anterior
        pageButtonsHtml += `
            <button type="button" class="collection-page-btn" ${page <= 1 ? 'disabled' : ''} 
                    data-page="${page - 1}" title="Página anterior">
                <i class="fa-solid fa-angle-left"></i>
            </button>
        `;

        // Si startPage > 1, mostrar botón 1 y elipsis
        if (startPage > 1) {
            pageButtonsHtml += `
                <button type="button" class="collection-page-btn" data-page="1">1</button>
            `;
            if (startPage > 2) {
                pageButtonsHtml += `<span style="padding: 0 4px; color: var(--text-muted); font-size: 11px;">...</span>`;
            }
        }

        // Botones numéricos de la ventana actual
        for (let p = startPage; p <= endPage; p++) {
            const isActive = p === page;
            pageButtonsHtml += `
                <button type="button" class="collection-page-btn ${isActive ? 'active' : ''}" 
                        data-page="${p}" ${isActive ? 'disabled' : ''}>
                    ${p}
                </button>
            `;
        }

        // Si endPage < totalPages, mostrar elipsis y última página
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pageButtonsHtml += `<span style="padding: 0 4px; color: var(--text-muted); font-size: 11px;">...</span>`;
            }
            pageButtonsHtml += `
                <button type="button" class="collection-page-btn" data-page="${totalPages}">${totalPages}</button>
            `;
        }

        // Botón Siguiente
        pageButtonsHtml += `
            <button type="button" class="collection-page-btn" ${page >= totalPages ? 'disabled' : ''} 
                    data-page="${page + 1}" title="Página siguiente">
                <i class="fa-solid fa-angle-right"></i>
            </button>
        `;

        // Botón Última Página
        pageButtonsHtml += `
            <button type="button" class="collection-page-btn" ${page >= totalPages ? 'disabled' : ''} 
                    data-page="${totalPages}" title="Última página">
                <i class="fa-solid fa-angles-right"></i>
            </button>
        `;

        // Opciones del selector de tamaño
        const sizes = [15, 25, 50, 100];
        const sizeOptionsHtml = sizes.map(s => `
            <option value="${s}" ${s === limit ? 'selected' : ''}>${s} por pág.</option>
        `).join('');

        container.innerHTML = `
            <div class="collection-pagination-container">
                <div class="collection-pagination-info">
                    <span style="font-weight: 600; color: var(--text-primary);">
                        Mostrando ${startRec.toLocaleString()} – ${endRec.toLocaleString()}
                    </span>
                    <span style="color: var(--text-muted);">
                        de <strong style="color: var(--accent-blue);">${totalRecords.toLocaleString()}</strong> ${itemLabel}
                    </span>
                    <div style="margin-left: 10px; display: inline-flex; align-items: center; gap: 6px;">
                        <span style="font-size: 11.5px; color: var(--text-secondary);">Filas:</span>
                        <select class="collection-page-size-selector" id="${containerId}-size-select">
                            ${sizeOptionsHtml}
                        </select>
                    </div>
                </div>

                <div class="collection-pagination-controls">
                    ${pageButtonsHtml}
                </div>
            </div>
        `;

        // Event Listeners para botones de página
        container.querySelectorAll('.collection-page-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const targetPage = parseInt(btn.getAttribute('data-page'), 10);
                if (targetPage && targetPage !== page && onPageChange) {
                    onPageChange(targetPage);
                }
            });
        });

        // Event Listener para cambio de tamaño de página
        const select = document.getElementById(`${containerId}-size-select`);
        if (select && onPageSizeChange) {
            select.addEventListener('change', (e) => {
                const newLimit = parseInt(e.target.value, 10);
                if (newLimit && onPageSizeChange) {
                    onPageSizeChange(newLimit);
                }
            });
        }
    }
};

window.SigaPagination = SigaPagination;
