// --- CONTROLADOR DE INTERFAZ DE USUARIO (UI) - GDA EcoMCLR ---
// Implementación con UI/UX Pro Max y animaciones Motion 13.5.0
// Autor Oficial: Ricardo Alonso Rodriguez Malaver

document.addEventListener('DOMContentLoaded', () => {

    // ─── 0. FIRMA OFICIAL EN CONSOLA WEB ───
    if (typeof window !== "undefined") {
        console.log(
            "%c 🚀 Proyecto: EcoMCLR Dashboard %c Desarrollado por Ricardo Alonso Rodriguez Malaver ",
            "background: #0f172a; color: #38bdf8; font-weight: bold; padding: 6px 12px; border-radius: 4px 0 0 4px; font-size: 12px;",
            "background: #0284c7; color: #ffffff; font-weight: bold; padding: 6px 12px; border-radius: 0 4px 4px 0; font-size: 12px;"
        );
    }

    // ─── 1. SIDEBAR RETRÁCTIL / COLAPSABLE CON PERSISTENCIA Y MOTION ───
    // En computadora solo existe UN ÚNICO botón (#sidebar-toggle) para reducir y aumentar
    const sidebarToggleBtn = document.getElementById('sidebar-toggle');
    const isCollapsedSaved = localStorage.getItem('sidebarCollapsed') === 'true';

    function updateSidebarToggleVisuals(isCollapsed) {
        if (!sidebarToggleBtn) return;
        const label = isCollapsed ? 'Aumentar panel izquierdo' : 'Reducir panel izquierdo';
        sidebarToggleBtn.setAttribute('title', label);
        sidebarToggleBtn.setAttribute('aria-label', label);
        const icon = sidebarToggleBtn.querySelector('i');
        if (icon) {
            icon.className = isCollapsed ? 'fa-solid fa-bars' : 'fa-solid fa-bars-staggered';
        }
    }

    if (isCollapsedSaved) {
        document.body.classList.add('sidebar-collapsed');
        document.body.classList.remove('sidebar-open');
    } else {
        document.body.classList.remove('sidebar-collapsed');
        document.body.classList.add('sidebar-open');
    }
    updateSidebarToggleVisuals(isCollapsedSaved);

    // Tooltip flotante estilizado Goberna (solo activo en computadora cuando el sidebar está colapsado)
    let floatingTooltip = document.getElementById('sidebar-floating-tooltip');
    if (!floatingTooltip) {
        floatingTooltip = document.createElement('div');
        floatingTooltip.id = 'sidebar-floating-tooltip';
        floatingTooltip.className = 'sidebar-floating-tooltip';
        document.body.appendChild(floatingTooltip);
    }

    function handleSidebarToggle(e) {
        if (e) e.preventDefault();
        const willCollapse = !document.body.classList.contains('sidebar-collapsed');

        if (willCollapse) {
            document.body.classList.add('sidebar-collapsed');
            document.body.classList.remove('sidebar-open');
            localStorage.setItem('sidebarCollapsed', 'true');
        } else {
            document.body.classList.remove('sidebar-collapsed');
            document.body.classList.add('sidebar-open');
            localStorage.setItem('sidebarCollapsed', 'false');
        }

        updateSidebarToggleVisuals(willCollapse);

        if (floatingTooltip) floatingTooltip.classList.remove('visible');

        // Animación elástica del icono del toggle con Motion
        const activeIcon = sidebarToggleBtn && sidebarToggleBtn.querySelector('i');
        if (activeIcon && window.Motion && window.Motion.animate && (!window.MotionController || !window.MotionController.isReduced())) {
            window.Motion.animate(activeIcon, { rotate: [0, 180, 0] }, { duration: 0.35, easing: 'ease-out' });
        }

        // Redimensionar Mapa Leaflet y Gráficas tras la transición del sidebar
        setTimeout(() => {
            if (window.mapaLeaflet) {
                window.mapaLeaflet.invalidateSize();
            }
            ['chartServicios', 'chartEstados', 'chartTendencia', 'chartSubgerencias', 'chartBalanceEco'].forEach(k => {
                if (window[k] && window[k].resize) {
                    window[k].resize();
                }
            });
        }, 360);
    }

    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', handleSidebarToggle);
    }

    // ─── 1.B. TOOLTIPS FLOTANTES ESTILIZADOS GOBERNA PARA OPCIONES COLAPSADAS ───
    const navItems = document.querySelectorAll('.sidebar .nav-links li');
    navItems.forEach(item => {
        item.addEventListener('mouseenter', () => {
            if (!document.body.classList.contains('sidebar-collapsed')) {
                floatingTooltip.classList.remove('visible');
                return;
            }
            const tooltipText = item.getAttribute('data-tooltip') || item.querySelector('span')?.textContent?.trim();
            if (!tooltipText) return;

            floatingTooltip.textContent = tooltipText;
            const rect = item.getBoundingClientRect();
            floatingTooltip.style.top = `${rect.top + (rect.height / 2)}px`;
            floatingTooltip.style.left = `${rect.right + 12}px`;
            floatingTooltip.classList.add('visible');
        });

        item.addEventListener('mouseleave', () => {
            floatingTooltip.classList.remove('visible');
        });
    });

    window.addEventListener('scroll', () => {
        if (floatingTooltip) floatingTooltip.classList.remove('visible');
    }, { passive: true });

    // ─── 2. NAVEGACIÓN ENTRE LAS VISTAS (DATA-TARGET) ───
    const navLinks = document.querySelectorAll('.nav-links a');
    const views = document.querySelectorAll('.view-section');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('data-target');
            const href = this.getAttribute('href');

            // Si es un enlace a otra página real (ej. index.html, settings.html), permitir la navegación
            if (href && href !== '#' && !targetId) {
                return;
            }

            if (targetId) {
                e.preventDefault();
                document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
                views.forEach(view => view.classList.remove('active'));
                
                this.parentElement.classList.add('active');
                
                const targetView = document.getElementById(targetId);
                if (targetView) {
                    targetView.classList.add('active');

                    // Transición elástica con Motion
                    if (window.MotionController) {
                        window.MotionController.animateViewTransition(targetView);
                    }
                }

                // Sincronizar barra de navegación móvil inferior si existe
                document.querySelectorAll('.mobile-nav-item').forEach(item => {
                    if (item.getAttribute('data-target') === targetId) {
                        item.classList.add('active');
                    } else {
                        item.classList.remove('active');
                    }
                });
                
                // Invalidate Leaflet Map Size si se abre la vista del mapa
                if (targetId === 'view-ubicaciones' && window.mapaLeaflet) {
                    setTimeout(() => {
                        window.mapaLeaflet.invalidateSize();
                        window.mapaLeaflet.setView([-12.0415, -77.0864], 15);
                    }, 120);
                }

                // Sincronizar y redimensionar Telemetría si se abre su vista
                if (targetId === 'view-telemetria') {
                    setTimeout(() => {
                        if (window.redimensionarGraficosTelemetria) {
                            window.redimensionarGraficosTelemetria();
                        }
                        if (window.cargarTelemetriaYEncuestas) {
                            window.cargarTelemetriaYEncuestas();
                        }
                    }, 80);
                }

                // Redimensionar y asegurar renderizado completo de gráficos de Chart.js al cambiar de pestaña
                setTimeout(() => {
                    if ((targetId === 'view-analiticas' || targetId === 'view-dashboard') && window.actualizarDashboardCompleto) {
                        window.actualizarDashboardCompleto();
                    }
                    ['chartServicios', 'chartEstados', 'chartTendencia', 'chartSubgerencias', 'chartBalanceEco'].forEach(k => {
                        if (window[k] && window[k].resize) {
                            window[k].resize();
                        }
                    });
                }, 60);
            }
        });
    });

    // ─── 3. DROPDOWNS (NOTIFICACIONES & PERFIL) CON MOTION ───
    const notifBtn = document.getElementById('notif-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    const profileBtn = document.getElementById('profile-btn');
    const profileDropdown = document.getElementById('profile-dropdown');

    if (notifBtn && notifDropdown) {
        notifBtn.addEventListener('click', (e) => { 
            e.stopPropagation();
            const willShow = !notifDropdown.classList.contains('show');
            if (profileDropdown && profileDropdown.classList.contains('show')) {
                if (window.MotionController) window.MotionController.toggleDropdown(profileDropdown, false);
                else profileDropdown.classList.remove('show');
            }
            if (window.MotionController) {
                window.MotionController.toggleDropdown(notifDropdown, willShow);
            } else {
                notifDropdown.classList.toggle('show');
            }
        });
    }
    
    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener('click', (e) => { 
            e.stopPropagation();
            const willShow = !profileDropdown.classList.contains('show');
            if (notifDropdown && notifDropdown.classList.contains('show')) {
                if (window.MotionController) window.MotionController.toggleDropdown(notifDropdown, false);
                else notifDropdown.classList.remove('show');
            }
            if (window.MotionController) {
                window.MotionController.toggleDropdown(profileDropdown, willShow);
            } else {
                profileDropdown.classList.toggle('show');
            }
        });
    }

    document.addEventListener('click', () => { 
        if (notifDropdown && notifDropdown.classList.contains('show')) {
            if (window.MotionController) window.MotionController.toggleDropdown(notifDropdown, false);
            else notifDropdown.classList.remove('show');
        }
        if (profileDropdown && profileDropdown.classList.contains('show')) {
            if (window.MotionController) window.MotionController.toggleDropdown(profileDropdown, false);
            else profileDropdown.classList.remove('show');
        }
    });
    
    const markReadBtn = document.getElementById('mark-read-btn');
    if (markReadBtn) {
        markReadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const badge = document.getElementById('notif-badge');
            if (badge) badge.style.display = 'none';
            const list = document.getElementById('notif-list');
            if (list) list.innerHTML = '<div class="dropdown-item">Sin alertas ambientales pendientes.</div>';
            const dropHeader = document.querySelector('#notif-dropdown .dropdown-header');
            if (dropHeader) dropHeader.innerText = 'Sin notificaciones nuevas';
            markReadBtn.style.display = 'none';
        });
    }

    // ─── 4. CERRAR SESIÓN CON CONFIRMACIÓN LIMPIA ───
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('isLoggedIn');
            window.location.href = 'login.html';
        });
    }

    // ─── 5. TEMA CLARO / OSCURO CON TRANSICIÓN SUAVE ───
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('theme-text');

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        if (themeIcon) themeIcon.className = 'fa-solid fa-moon';
        if (themeText) themeText.innerText = 'Modo Oscuro';
    } else {
        if (themeIcon) themeIcon.className = 'fa-solid fa-sun';
        if (themeText) themeText.innerText = 'Modo Claro';
    }

    if (btnThemeToggle) {
        btnThemeToggle.addEventListener('click', (e) => {
            e.preventDefault();
            document.body.classList.toggle('light-theme');
            
            const isLight = document.body.classList.contains('light-theme');
            localStorage.setItem('theme', isLight ? 'light' : 'dark');
            
            if (themeIcon) themeIcon.className = isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
            if (themeText) themeText.innerText = isLight ? 'Modo Oscuro' : 'Modo Claro';

            // Animación suave del icono del tema
            if (themeIcon && window.Motion && window.Motion.animate && (!window.MotionController || !window.MotionController.isReduced())) {
                window.Motion.animate(themeIcon, { rotate: [0, 360], scale: [0.8, 1.15, 1] }, { duration: 0.4 });
            }

            // Actualizar Chart.js colors y re-renderizar de inmediato
            if (window.renderizarDashboard && window.dataGlobalSolicitudes) {
                window.renderizarDashboard(window.dataGlobalSolicitudes);
            }
        });
    }

    // ─── 6. PANTALLA COMPLETA ───
    const btnFullscreen = document.getElementById('btn-fullscreen');
    if (btnFullscreen) {
        btnFullscreen.addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                    console.log(`Fullscreen error: ${err.message}`);
                });
                if (document.getElementById('fullscreen-icon')) document.getElementById('fullscreen-icon').className = 'fa-solid fa-compress';
                if (document.getElementById('fullscreen-text')) document.getElementById('fullscreen-text').innerText = 'Salir Pantalla Completa';
            } else {
                document.exitFullscreen();
                if (document.getElementById('fullscreen-icon')) document.getElementById('fullscreen-icon').className = 'fa-solid fa-expand';
                if (document.getElementById('fullscreen-text')) document.getElementById('fullscreen-text').innerText = 'Pantalla Completa';
            }
        });
    }
});
