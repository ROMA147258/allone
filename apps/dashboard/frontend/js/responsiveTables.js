/**
 * Adaptabilidad y Rendimiento de Tablas (Goberna-Tech Design System)
 * - Cero bloqueos en el hilo principal (eliminado MutationObserver global).
 * - Scroll horizontal nativo acelerado por hardware (GPU).
 * - Soporte de arrastre horizontal (drag-to-scroll) suave.
 */
(function () {
    const SELECTOR = '.siga-table, .data-table, #tabla-personal-gs, #tabla-finanzas, .tbl-finanzas-body';

    function setupContainer(table) {
        if (!table || table._scrollReady) return;
        // No alterar contenedores de diagramas o gráficos
        if (table.closest('.chart-container, [data-chart-body], .diagram-wrapper-dynamic')) return;
        table._scrollReady = true;

        let parent = table.parentElement;
        if (!parent) return;

        // Si no tiene contenedor de scroll, asignarle las propiedades adecuadas
        if (!parent.classList.contains('siga-table-container') && !parent.classList.contains('table-responsive-container')) {
            parent.classList.add('table-responsive-container');
        }

        parent.style.overflowX = 'auto';
        parent.style.webkitOverflowScrolling = 'touch';
        parent.style.width = '100%';
        parent.style.maxWidth = '100%';
        parent.style.boxSizing = 'border-box';

        // Arrastre horizontal opcional con mouse (drag-to-scroll)
        if (!parent._hasDragScroll) {
            parent._hasDragScroll = true;
            let isDown = false;
            let startX;
            let scrollLeft;

            parent.addEventListener('mousedown', (e) => {
                if (['BUTTON', 'A', 'INPUT', 'SELECT', 'I'].includes(e.target.tagName)) return;
                isDown = true;
                parent.style.cursor = 'grabbing';
                startX = e.pageX - parent.offsetLeft;
                scrollLeft = parent.scrollLeft;
            });

            parent.addEventListener('mouseleave', () => {
                isDown = false;
                parent.style.cursor = '';
            });

            parent.addEventListener('mouseup', () => {
                isDown = false;
                parent.style.cursor = '';
            });

            parent.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - parent.offsetLeft;
                const walk = (x - startX) * 1.5;
                parent.scrollLeft = scrollLeft - walk;
            });
        }
    }

    function scan() {
        // Ejecución instantánea: solo registra contenedores sin iterar celdas hijas
        const tables = document.querySelectorAll(SELECTOR);
        for (let i = 0; i < tables.length; i++) {
            setupContainer(tables[i]);
        }
    }

    window.initResponsiveTables = scan;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scan);
    } else {
        scan();
    }
})();
