/**
 * ==============================================================================
 * ESPEJO DEL DASHBOARD EN EL EDITOR VISUAL (SOLO DIAGRAMAS Y SIN TABLAS)
 * ==============================================================================
 * Clona desde index.html las cabeceras ejecutivas y tarjetas KPI de cada módulo,
 * colocando los paneles editables de diagramas exactamente en su lugar.
 * En el editor visual quedan ÚNICAMENTE los diagramas, purgando cualquier tabla,
 * filtro tabular o paginación.
 */
(function () {
    const MAP = [
        { view: 'view-siga-locadores',   sheet: 'sheet-locadores',   mod: 'SigaLocadores' },
        { view: 'view-siga-logistica',   sheet: 'sheet-logistica',   mod: 'SigaLogistica' },
        { view: 'view-siga-proveedores', sheet: 'sheet-proveedores', mod: 'SigaProveedores' },
        { view: 'view-siga-patrimonio',  sheet: 'sheet-patrimonio',  mod: 'SigaPatrimonio' },
        { view: 'view-siga-presupuesto', sheet: 'sheet-presupuesto', mod: 'SigaPresupuesto' },
        { view: 'view-siga-pres-areas',  sheet: 'sheet-pres-areas',  mod: 'SigaPresupuestoAreas' },
        { view: 'view-finanzas',         sheet: 'sheet-finanzas',    mod: null },
        { view: 'view-siga-tesoreria',   sheet: 'sheet-tesoreria',   mod: 'SigaTesoreria' },
        { view: 'view-siga-osce',        sheet: 'sheet-osce',        mod: 'SigaOsce' }
    ];

    async function mirror() {
        let doc;
        try {
            const res = await fetch('index.html', { cache: 'no-store' });
            if (!res.ok) return;
            doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        } catch (e) { return; }

        MAP.forEach(({ view, sheet, mod }) => {
            const src = doc.getElementById(view);
            const target = document.getElementById(sheet);
            if (!src || !target || target.querySelector('.builder-mirror')) return;

            const clone = src.cloneNode(true);
            clone.removeAttribute('id');
            clone.className = 'builder-mirror';
            clone.style.display = 'block';
            clone.querySelectorAll('script').forEach(s => s.remove());

            // ── QUITAR TABLAS Y CONTROLES TABULARES EN EL EDITOR ──
            // En el editor dashboard deben quedar los diagramas y NO deben aparecer las tablas
            clone.querySelectorAll(
                '.siga-table-container, .table-container, table, .data-table, .custom-table, .table-responsive, ' +
                '.siga-pagination-bar, .siga-filters-panel, .siga-toolbar, .siga-table-header, ' +
                '#tabla-finanzas-anual, .chart-container:has(table), .siga-card:has(table), ' +
                '.burn-rate-progress-wrapper, .what-if-slider, [id^="tab-loc-"], [id^="tab-log-"], ' +
                '[id^="tab-prov-"], [id^="tab-patri-"], [id^="tab-pres-"], [id^="tab-fin-"], ' +
                '[id^="tab-tes-"], [id^="tab-osce-"]'
            ).forEach(el => el.remove());

            // Remover tarjetas que hayan quedado huérfanas tras quitar tablas
            clone.querySelectorAll('.chart-container, .siga-card').forEach(card => {
                const hasVisual = card.querySelector('canvas, .edit-panel, .progress-container, .activity-feed');
                if (!hasVisual && (card.querySelector('table') || !card.textContent.trim())) {
                    card.remove();
                }
            });

            const grid = target.querySelector('.edit-section');
            const chartsRow = clone.querySelector('.siga-charts-row') || clone.querySelector('.charts-grid-3');
            if (chartsRow && grid) {
                chartsRow.replaceWith(grid);          // los gráficos editables ocupan el lugar del dashboard
            } else if (grid) {
                clone.insertBefore(grid, clone.firstChild);
            }
            target.appendChild(clone);
        });

        // Los módulos leen los elementos por id: inicializar contadores y diagramas
        MAP.forEach(({ mod }) => {
            try { if (mod && window[mod] && window[mod].init) window[mod].init(); } catch (e) { console.warn('[Espejo]', mod, e); }
        });
        if (window.SigaCharts) {
            if (typeof window.SigaCharts.renderFinanzas === 'function') {
                try { window.SigaCharts.renderFinanzas(); } catch (e) {}
            }
            if (typeof window.SigaCharts.renderTesoreria === 'function') {
                try { window.SigaCharts.renderTesoreria(); } catch (e) {}
            }
            if (typeof window.SigaCharts.renderOsce === 'function') {
                try { window.SigaCharts.renderOsce(); } catch (e) {}
            }
            if (typeof window.SigaCharts.renderPresupuestoAreas === 'function') {
                try { window.SigaCharts.renderPresupuestoAreas(); } catch (e) {}
            }
        }

        // Asegurar que todos los títulos de diagramas en todas las hojas muestren sus iconos
        if (typeof window.setupAllEditableTitles === 'function') {
            try { window.setupAllEditableTitles(); } catch (e) {}
        }
    }

    // Esperar a que builder.js haya enlazado sus paneles antes de mover el grid
    window.addEventListener('load', () => setTimeout(mirror, 60));
})();

