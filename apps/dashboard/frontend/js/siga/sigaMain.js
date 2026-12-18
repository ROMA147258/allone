/**
 * ==============================================================================
 * COORDINADOR PRINCIPAL DE VISTAS SIGA-MEF
 * ==============================================================================
 * Escucha los cambios de navegación hacia las vistas SIGA y activa de forma perezosa
 * (lazy-loading) cada módulo solo cuando el usuario accede a él.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicialización anticipada / inmediata para que todas las opciones muestren sus datos al instante
    setTimeout(() => {
        if (window.SigaLocadores) window.SigaLocadores.init();
        if (window.SigaLogistica) window.SigaLogistica.init();
        if (window.SigaProveedores) window.SigaProveedores.init();
        if (window.SigaPatrimonio) window.SigaPatrimonio.init();
        if (window.SigaPresupuesto) window.SigaPresupuesto.init();
        if (window.SigaPresupuestoAreas) window.SigaPresupuestoAreas.init();
        if (window.SigaSiaf) window.SigaSiaf.init();
        if (window.SigaTesoreria) window.SigaTesoreria.init();
        if (window.SigaOsce) window.SigaOsce.init();
    }, 100);

    const navLinks = document.querySelectorAll('.nav-links a[data-target]');

    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            const target = this.getAttribute('data-target');

            switch (target) {
                case 'view-siga-logistica':
                    if (window.SigaLogistica) window.SigaLogistica.init();
                    break;
                case 'view-siga-proveedores':
                    if (window.SigaProveedores) window.SigaProveedores.init();
                    break;
                case 'view-siga-locadores':
                    if (window.SigaLocadores) window.SigaLocadores.init();
                    break;
                case 'view-siga-patrimonio':
                    if (window.SigaPatrimonio) window.SigaPatrimonio.init();
                    break;
                case 'view-siga-presupuesto':
                    if (window.SigaPresupuesto) window.SigaPresupuesto.init();
                    break;
                case 'view-siga-pres-areas':
                    if (window.SigaPresupuestoAreas) window.SigaPresupuestoAreas.init();
                    break;
                case 'view-siga-siaf':
                    if (window.SigaSiaf) window.SigaSiaf.init();
                    break;
                case 'view-siga-tesoreria':
                    if (window.SigaTesoreria) window.SigaTesoreria.init();
                    break;
                case 'view-siga-osce':
                    if (window.SigaOsce) window.SigaOsce.init();
                    break;
            }
        });
    });
});
