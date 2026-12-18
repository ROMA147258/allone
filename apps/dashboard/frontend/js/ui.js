document.addEventListener('DOMContentLoaded', () => {
    // --- 1. NAVEGACIÓN ENTRE VISTAS ---
    const navLinks = document.querySelectorAll('.nav-links a[data-target]');
    const views = document.querySelectorAll('.view-section');
    const sidebar = document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
            views.forEach(view => view.classList.remove('active'));
            this.parentElement.classList.add('active');
            
            let targetId = this.getAttribute('data-target');
            if (targetId === 'view-personal') {
                targetId = 'view-siga-locadores';
            }
            if(document.getElementById(targetId)) {
                document.getElementById(targetId).classList.add('active');
            }
            
            // Sincronizar con mobile nav tabs inmediatamente
            const syncMobileTab = document.querySelector(`.mobile-nav-tab[data-view="${targetId}"]`);
            if (syncMobileTab) {
                document.querySelectorAll('.mobile-nav-tab').forEach(t => t.classList.remove('active'));
                syncMobileTab.classList.add('active');
            }

            // Ejecución diferida no bloqueante: la pantalla cambia al instante (0ms lag)
            requestAnimationFrame(() => {
                if (syncMobileTab) {
                    try { syncMobileTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch(err) {}
                }

                if (targetId === 'view-siga-locadores') {
                    if (window.SigaLocadores) window.SigaLocadores.init();
                    if (window.SigaCharts) window.SigaCharts.renderLocadores();
                }
                if (targetId === 'view-siga-logistica') {
                    if (window.SigaLogistica) window.SigaLogistica.init();
                    if (window.SigaCharts) window.SigaCharts.renderLogistica();
                }
                if (targetId === 'view-siga-proveedores') {
                    if (window.SigaProveedores) window.SigaProveedores.init();
                    if (window.SigaCharts) window.SigaCharts.renderProveedores();
                }
                if (targetId === 'view-siga-patrimonio') {
                    if (window.SigaPatrimonio) window.SigaPatrimonio.init();
                    if (window.SigaCharts) window.SigaCharts.renderPatrimonio();
                }
                if (targetId === 'view-siga-presupuesto') {
                    if (window.SigaPresupuesto) window.SigaPresupuesto.init();
                    if (window.SigaCharts) window.SigaCharts.renderPresupuesto();
                }
                if (targetId === 'view-siga-pres-areas') {
                    if (window.SigaPresupuestoAreas) window.SigaPresupuestoAreas.init();
                }
                if (targetId === 'view-siga-siaf') {
                    if (window.SigaSiaf) window.SigaSiaf.init();
                    if (window.SigaCharts) window.SigaCharts.renderSiaf();
                }
                if (targetId === 'view-siga-tesoreria') {
                    if (window.SigaTesoreria) window.SigaTesoreria.init();
                }
                if (targetId === 'view-siga-osce') {
                    if (window.SigaOsce) window.SigaOsce.init();
                }
                if (targetId === 'view-finanzas' && window.SigaCharts) window.SigaCharts.renderFinanzas();
                if (targetId === 'view-historial' && window.SigaCharts) window.SigaCharts.renderAuditoria();
            });
            
            // Cerrar menú móvil al navegar
            if (sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('active');
            }

            if(targetId === 'view-ubicaciones') {
                document.documentElement.classList.add('view-mapa-active');
                document.body.classList.add('view-mapa-active');
                if(window.mapaLeaflet) {
                    setTimeout(() => {
                        window.mapaLeaflet.invalidateSize();
                        if(window.mapBounds && window.mapBounds.length > 0) window.mapaLeaflet.fitBounds(window.mapBounds, { padding: [30, 30] });
                    }, 80);
                    setTimeout(() => {
                        window.mapaLeaflet.invalidateSize();
                    }, 260);
                }
            } else {
                document.documentElement.classList.remove('view-mapa-active');
                document.body.classList.remove('view-mapa-active');
            }

            // Re-aplicar orden y tamaños guardados al cambiar de sección
            if (targetId === 'view-dashboard' || targetId === 'view-analiticas') {
                requestAnimationFrame(() => {
                    if (window.applyDashboardLayout) {
                        window.applyDashboardLayout();
                    }
                    setTimeout(() => {
                        Object.keys(window).forEach(k => {
                            if (k.startsWith('chart') && window[k] && window[k].resize) window[k].resize();
                        });
                        if (window.renderizarDashboard && window.dataGlobalPersonal) {
                            try { window.renderizarDashboard(window.dataGlobalPersonal); } catch (e) {}
                        }
                    }, 60);
                });
            }
        });
    });

    // Soporte universal para navegación directa por hash (#view-analiticas, #/sigaLocadores, #personal, etc.)
    function checkHashNavigation() {
        if (!window.location.hash) return;
        const rawHash = window.location.hash.replace(/^[#/]+/, '').trim().toLowerCase();
        if (!rawHash) return;

        const aliasMap = {
            'dashboard': 'view-dashboard',
            'mandogeneral': 'view-dashboard',
            'mando': 'view-dashboard',
            'view-dashboard': 'view-dashboard',
            'sigalocadores': 'view-siga-locadores',
            'siga-locadores': 'view-siga-locadores',
            'locadores': 'view-siga-locadores',
            'personal': 'view-siga-locadores',
            'view-personal': 'view-siga-locadores',
            'view-siga-locadores': 'view-siga-locadores',
            'analiticas': 'view-analiticas',
            'dotacion': 'view-analiticas',
            'areas': 'view-analiticas',
            'view-analiticas': 'view-analiticas',
            'ubicaciones': 'view-ubicaciones',
            'mapa': 'view-ubicaciones',
            'sedes': 'view-ubicaciones',
            'view-ubicaciones': 'view-ubicaciones',
            'sigalogistica': 'view-siga-logistica',
            'siga-logistica': 'view-siga-logistica',
            'logistica': 'view-siga-logistica',
            'ordenes': 'view-siga-logistica',
            'view-siga-logistica': 'view-siga-logistica',
            'sigaproveedores': 'view-siga-proveedores',
            'siga-proveedores': 'view-siga-proveedores',
            'proveedores': 'view-siga-proveedores',
            'padron': 'view-siga-proveedores',
            'view-siga-proveedores': 'view-siga-proveedores',
            'sigapatrimonio': 'view-siga-patrimonio',
            'siga-patrimonio': 'view-siga-patrimonio',
            'patrimonio': 'view-siga-patrimonio',
            'bienes': 'view-siga-patrimonio',
            'view-siga-patrimonio': 'view-siga-patrimonio',
            'sigapresupuesto': 'view-siga-presupuesto',
            'siga-presupuesto': 'view-siga-presupuesto',
            'cmn': 'view-siga-presupuesto',
            'necesidades': 'view-siga-presupuesto',
            'cuadro-necesidades': 'view-siga-presupuesto',
            'view-siga-presupuesto': 'view-siga-presupuesto',
            'presupuesto-areas': 'view-siga-pres-areas',
            'presupuesto por areas': 'view-siga-pres-areas',
            'view-siga-pres-areas': 'view-siga-pres-areas',
            'presupuesto': 'view-finanzas',
            'presupuesto-gastos': 'view-finanzas',
            'presupuestogastos': 'view-finanzas',
            'finanzas': 'view-finanzas',
            'gastos': 'view-finanzas',
            'view-finanzas': 'view-finanzas',
            'sigasiaf': 'view-siga-siaf',
            'siga-siaf': 'view-siga-siaf',
            'siaf': 'view-siga-siaf',
            'trazabilidad': 'view-siga-siaf',
            'view-siga-siaf': 'view-siga-siaf',
            'historial': 'view-historial',
            'auditoria': 'view-historial',
            'view-historial': 'view-historial'
        };

        const resolvedTarget = aliasMap[rawHash] || aliasMap['view-' + rawHash] || rawHash;
        let link = document.querySelector(`.nav-links a[data-target="${resolvedTarget}"]`);
        if (!link && !resolvedTarget.startsWith('view-')) {
            link = document.querySelector(`.nav-links a[data-target="view-${resolvedTarget}"]`);
        }
        if (link) {
            link.click();
        } else {
            const targetSection = document.getElementById(resolvedTarget);
            if (targetSection) {
                views.forEach(v => v.classList.remove('active'));
                targetSection.classList.add('active');
            }
        }
    }
    checkHashNavigation();
    window.addEventListener('hashchange', checkHashNavigation);

    // Aplicar configuración de layout al inicializar la UI
    if (window.applyDashboardLayout) {
        window.applyDashboardLayout();
    }

    // --- 2. BOTÓN ÚNICO DEL PANEL LATERAL (RESPONSIVO MÓVIL / ESCRITORIO) ---
    // Garantizar que la barra lateral siempre muestre sus opciones completas
    document.body.classList.remove('sidebar-collapsed');
    localStorage.removeItem('sidebar_collapsed');

    function toggleSidebarCollapsed() {
        const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
        localStorage.setItem('sidebar_collapsed', isCollapsed ? 'true' : 'false');
        
        const toggleBtn = document.getElementById('sidebar-toggle-btn');
        if (toggleBtn) {
            toggleBtn.title = isCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral (solo íconos)';
        }

        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
            if (window.mapaLeaflet) window.mapaLeaflet.invalidateSize();
            if (window.Chart) {
                if (window.chartSede && window.chartSede.resize) window.chartSede.resize();
                if (window.chartCargo && window.chartCargo.resize) window.chartCargo.resize();
            }
        }, 190);
    }

    function esTelefono() {
        return window.innerWidth <= 768 || 
            (window.innerWidth <= 992 && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
            /Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
    if (sidebarToggleBtn && sidebar) {
        const bloquearEnTelefono = (e) => {
            if (esTelefono()) {
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('active');
                return false;
            }
        };

        sidebarToggleBtn.addEventListener('click', (e) => {
            if (esTelefono()) {
                return bloquearEnTelefono(e);
            }
            toggleSidebarCollapsed();
        });
        sidebarToggleBtn.addEventListener('touchstart', bloquearEnTelefono, { passive: false });
        sidebarToggleBtn.addEventListener('pointerdown', bloquearEnTelefono);
    }

    window.addEventListener('resize', () => {
        if (esTelefono()) {
            if (sidebar) sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('active');
            document.body.classList.remove('sidebar-collapsed');
        }
    });

    if (esTelefono()) {
        if (sidebar) sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
        document.body.classList.remove('sidebar-collapsed');
    }

    if (overlay && sidebar) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }

    const sidebarCollapseIconBtn = document.getElementById('sidebar-collapse-icon-btn');
    if (sidebarCollapseIconBtn) {
        sidebarCollapseIconBtn.addEventListener('click', toggleSidebarCollapsed);
    }

    // --- 2.1 REAJUSTE DINÁMICO EN CAMBIO DE TAMAÑO / ORIENTACIÓN (TABLET & SMARTPHONE) ---
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (window.Chart) {
                if (window.chartSede && window.chartSede.resize) window.chartSede.resize();
                if (window.chartCargo && window.chartCargo.resize) window.chartCargo.resize();
            }
            if (window.mapaLeaflet) {
                window.mapaLeaflet.invalidateSize();
                if (window.mapBounds && window.mapBounds.length > 0) {
                    window.mapaLeaflet.fitBounds(window.mapBounds, { padding: [20, 20] });
                }
            }
        }, 150);
    });

    // --- 3. ATAJO DE TECLADO PARA BÚSQUEDA (Ctrl+K / Cmd+K) ---
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
        }
        if (e.key === 'Escape') {
            if (notifDropdown) notifDropdown.classList.remove('show');
            if (profileDropdown) profileDropdown.classList.remove('show');
            if (sidebar) sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('active');
        }
    });

    // --- 4. DROPDOWNS ---
    const notifBtn = document.getElementById('notif-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    const profileBtn = document.getElementById('profile-btn');
    const profileDropdown = document.getElementById('profile-dropdown');

    if(notifBtn) notifBtn.addEventListener('click', (e) => { 
        e.stopPropagation(); 
        notifDropdown.classList.toggle('show'); 
        if(profileDropdown) profileDropdown.classList.remove('show'); 
    });
    
    if(profileBtn) {
        profileBtn.addEventListener('click', (e) => { 
            e.stopPropagation(); 
            if(profileDropdown) profileDropdown.classList.toggle('show'); 
            if(notifDropdown) notifDropdown.classList.remove('show'); 
        });
    }

    if(profileDropdown) {
        profileDropdown.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    }
    
    const dismissAllDropdowns = (e) => {
        if(profileDropdown && profileDropdown.classList.contains('show')) {
            if(!profileBtn.contains(e.target) && !profileDropdown.contains(e.target)) {
                profileDropdown.classList.remove('show');
            }
        }
        if(notifDropdown && notifDropdown.classList.contains('show')) {
            if(!notifBtn || (!notifBtn.contains(e.target) && !notifDropdown.contains(e.target))) {
                notifDropdown.classList.remove('show');
            }
        }
    };

    document.addEventListener('click', dismissAllDropdowns);
    document.addEventListener('touchend', dismissAllDropdowns, { passive: true });
    
    const markReadBtn = document.getElementById('mark-read-btn');
    if(markReadBtn) {
        markReadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const badge = document.getElementById('notif-badge');
            if (badge) badge.style.display = 'none';
            document.querySelectorAll('#notif-dropdown .dropdown-item').forEach(item => item.style.display = 'none');
            const header = document.querySelector('#notif-dropdown .dropdown-header');
            if (header) header.innerText = 'Sin notificaciones nuevas';
            markReadBtn.style.display = 'none';
        });
    }

    // --- 5. CERRAR SESIÓN ---
    const logoutBtn = document.getElementById('logout-btn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userName');
            sessionStorage.clear();
            window.location.href = 'login.html';
        });
    }

    // --- 6. GESTIÓN GLOBAL DE TEMA OSCURO / CLARO Y COLOR DE ÉNFASIS ---
    window.applyTheme = function(themeName) {
        const isDark = themeName === 'dark';
        if (isDark) {
            document.body.classList.add('dark-theme');
            document.documentElement.classList.add('dark-theme');
            document.body.classList.remove('light-theme');
            document.documentElement.classList.remove('light-theme');
        } else {
            document.body.classList.remove('dark-theme');
            document.documentElement.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            document.documentElement.classList.add('light-theme');
        }
        localStorage.setItem('theme', isDark ? 'dark' : 'light');

        const themeIcon = document.getElementById('theme-icon');
        const themeText = document.getElementById('theme-text');
        if (themeIcon) themeIcon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        if (themeText) themeText.innerText = isDark ? 'Modo Claro' : 'Modo Oscuro';

        const toggleThemeCheckbox = document.getElementById('toggle-light-theme');
        if (toggleThemeCheckbox) toggleThemeCheckbox.checked = !isDark;

        // ── 1. Adaptar Valores por Defecto de Chart.js al Tema Oficial Goberna ──
        if (window.Chart) {
            const fontColor = isDark ? '#ffffff' : '#04213c';
            const gridColor = isDark ? 'rgba(180, 194, 209, 0.16)' : 'rgba(7, 46, 81, 0.12)';
            const tooltipBg = isDark ? '#04213c' : '#ffffff';
            const tooltipTitle = isDark ? '#f5af31' : '#04213c';
            const tooltipBody = isDark ? '#b4c2d1' : '#2b4763';
            const tooltipBorder = isDark ? '#f5af31' : 'rgba(7, 46, 81, 0.2)';

            Chart.defaults.color = fontColor;
            Chart.defaults.borderColor = gridColor;

            if (Chart.defaults.plugins && Chart.defaults.plugins.tooltip) {
                Chart.defaults.plugins.tooltip.backgroundColor = tooltipBg;
                Chart.defaults.plugins.tooltip.titleColor = tooltipTitle;
                Chart.defaults.plugins.tooltip.bodyColor = tooltipBody;
                Chart.defaults.plugins.tooltip.borderColor = tooltipBorder;
                Chart.defaults.plugins.tooltip.borderWidth = 1;
                Chart.defaults.plugins.tooltip.padding = 10;
                Chart.defaults.plugins.tooltip.cornerRadius = 8;
            }

            // ── 2. Adaptar y Redibujar TODAS las Instancias Activas de Chart.js ──
            if (Chart.instances) {
                Object.values(Chart.instances).forEach(inst => {
                    if (!inst || !inst.options) return;
                    try {
                        if (inst.options.scales) {
                            Object.values(inst.options.scales).forEach(scale => {
                                if (!scale) return;
                                if (scale.ticks) scale.ticks.color = fontColor;
                                if (scale.grid) scale.grid.color = gridColor;
                                if (scale.title) scale.title.color = fontColor;
                            });
                        }
                        if (inst.options.plugins && inst.options.plugins.legend && inst.options.plugins.legend.labels) {
                            inst.options.plugins.legend.labels.color = fontColor;
                        }
                        inst.resize();
                        inst.update();
                    } catch (e) {
                        console.warn('[Theme Sync] Error actualizando gráfico:', e.message);
                    }
                });
            }

            // Actualizar gráficas en SigaCharts si existen
            if (window.SigaCharts && window.SigaCharts.instances) {
                Object.values(window.SigaCharts.instances).forEach(inst => {
                    if (inst && typeof inst.resize === 'function') {
                        try {
                            inst.resize();
                            inst.update();
                        } catch (e) {}
                    }
                });
            }

            // Renderizar dashboard si hay datos
            const dataToRender = (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0)
                ? window.dataGlobalPersonal
                : (window.personas && window.personas.length > 0 ? window.personas : null);

            if (window.renderizarDashboard && dataToRender) {
                try { window.renderizarDashboard(dataToRender); } catch (e) {}
            }
        }

        // ── 3. Adaptar Mapa Territorial Leaflet al Modo Claro/Oscuro ──
        if (typeof window.sincronizarTemaMapa === 'function') {
            try { window.sincronizarTemaMapa(); } catch (e) {}
        }
        if (window.mapaLeaflet) {
            setTimeout(() => {
                try { window.mapaLeaflet.invalidateSize(); } catch (e) {}
            }, 100);
        }
    };

    window.applyAccentColor = function(color) {
        if (!color) return;
        document.documentElement.style.setProperty('--accent-blue', color);
        document.documentElement.style.setProperty('--accent-blue-light', color);
        document.documentElement.style.setProperty('--accent-blue-gradient', color);
        document.documentElement.style.setProperty('--accent-blue-subtle', `${color}25`);
        document.documentElement.style.setProperty('--accent-blue-glow', `${color}55`);
        localStorage.setItem('accentColor', color);

        const colorPicker = document.getElementById('accent-color-picker');
        if (colorPicker) colorPicker.value = color;

        // Actualizar series de gráficas activas
        const dataToRender = (window.dataGlobalPersonal && window.dataGlobalPersonal.length > 0)
            ? window.dataGlobalPersonal
            : (window.personas && window.personas.length > 0 ? window.personas : null);

        if (window.renderizarDashboard && dataToRender) {
            window.renderizarDashboard(dataToRender);
        }
    };

    // Inicializar Tema respetando la preferencia guardada en Mi Cuenta (Modo Claro por defecto)
    const savedThemePref = localStorage.getItem('theme') || 'light';
    window.applyTheme(savedThemePref);

    const savedAvatarIcon = localStorage.getItem('userAvatarIcon');
    if (savedAvatarIcon) {
        const avatarIconEl = document.querySelector('#profile-btn .profile-avatar i');
        if (avatarIconEl) avatarIconEl.className = `fa-solid ${savedAvatarIcon}`;
    }

    const initialAccent = localStorage.getItem('accentColor') || '#2563eb';
    window.applyAccentColor(initialAccent);

    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
        btnThemeToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const currentIsDark = document.body.classList.contains('dark-theme');
            window.applyTheme(currentIsDark ? 'light' : 'dark');
        });
    }

    // --- 7. MODO PANTALLA COMPLETA ---
    const btnFullscreen = document.getElementById('btn-fullscreen');
    if (btnFullscreen) {
        btnFullscreen.addEventListener('click', (e) => {
            e.preventDefault();
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                    console.log(`Error fullscreen: ${err.message}`);
                });
                if(document.getElementById('fullscreen-icon')) document.getElementById('fullscreen-icon').className = 'fa-solid fa-compress';
                if(document.getElementById('fullscreen-text')) document.getElementById('fullscreen-text').innerText = 'Salir Pantalla Completa';
            } else {
                document.exitFullscreen();
                if(document.getElementById('fullscreen-icon')) document.getElementById('fullscreen-icon').className = 'fa-solid fa-expand';
                if(document.getElementById('fullscreen-text')) document.getElementById('fullscreen-text').innerText = 'Pantalla Completa';
            }
        });
    }

    // --- 8. PERSONALIZACIÓN DE GRÁFICAS (Funciones de "Edición") ---
    const resizeBtns = document.querySelectorAll('.resize-btn');
    resizeBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('data-target');
            const container = document.getElementById(targetId);
            if(container) {
                container.classList.toggle('expanded-chart');
                const icon = this.querySelector('i');
                if(container.classList.contains('expanded-chart')) {
                    icon.className = 'fa-solid fa-down-left-and-up-right-to-center';
                } else {
                    icon.className = 'fa-solid fa-up-right-and-down-left-from-center';
                }
                setTimeout(() => {
                    if(window.chartSede && targetId === 'container-sede') window.chartSede.resize();
                    if(window.chartCargo && targetId === 'container-cargo') window.chartCargo.resize();
                }, 350);
            }
        });
    });

    const typeBtns = document.querySelectorAll('.change-type-btn');
    typeBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const targetObj = this.getAttribute('data-target');
            let chartInstance = null;
            if(targetObj === 'chartArea') chartInstance = window.chartArea;
            if(targetObj === 'chartSede') chartInstance = window.chartSede;
            if(targetObj === 'chartCargo') chartInstance = window.chartCargo;

            if(chartInstance) {
                const currentType = chartInstance.config.type;
                let newType = 'bar';
                if(currentType === 'bar') newType = 'line';
                else if(currentType === 'line') newType = 'bar';
                else if(currentType === 'doughnut') newType = 'pie';
                else if(currentType === 'pie') newType = 'polarArea';
                else if(currentType === 'polarArea') newType = 'doughnut';

                chartInstance.config.type = newType;
                
                if(newType === 'horizontalBar' || newType === 'stackedBar' || newType === 'stacked100Bar') {
                    chartInstance.config.options.indexAxis = 'y';
                } else {
                    chartInstance.config.options.indexAxis = 'x';
                }

                chartInstance.update();
            }
        });
    });

    // --- 9. MOBILE NAVIGATION TABS (Desplazamiento Horizontal & Sincronización) ---
    const mobileTabs = document.querySelectorAll('.mobile-nav-tab');
    const mobileNavContainer = document.querySelector('.mobile-nav-tabs');

    // Desplazamiento horizontal fluido por arrastre (touch y mouse)
    if (mobileNavContainer) {
        let isDown = false;
        let startX;
        let scrollLeft;
        mobileNavContainer.addEventListener('mousedown', (e) => {
            isDown = true;
            startX = e.pageX - mobileNavContainer.offsetLeft;
            scrollLeft = mobileNavContainer.scrollLeft;
        });
        mobileNavContainer.addEventListener('mouseleave', () => isDown = false);
        mobileNavContainer.addEventListener('mouseup', () => isDown = false);
        mobileNavContainer.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - mobileNavContainer.offsetLeft;
            const walk = (x - startX) * 1.5;
            mobileNavContainer.scrollLeft = scrollLeft - walk;
        });
    }

    if (mobileTabs.length > 0) {
        mobileTabs.forEach(tab => {
            tab.addEventListener('click', function(e) {
                e.preventDefault();
                const targetViewId = this.getAttribute('data-view');
                if (!targetViewId) return;

                // Actualizar estado de tabs móviles
                mobileTabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');

                // Auto-centrar la opción activa en el carrusel de scroll horizontal
                try {
                    this.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                } catch(err) {}

                // Sincronizar con vistas y sidebar desktop
                views.forEach(v => v.classList.remove('active'));
                const targetEl = document.getElementById(targetViewId);
                if (targetEl) targetEl.classList.add('active');

                // Inicializar submódulos en vista móvil (todas las 14 opciones)
                if (targetViewId === 'view-siga-locadores') {
                    if (window.SigaLocadores) window.SigaLocadores.init();
                    if (window.SigaCharts) window.SigaCharts.renderLocadores();
                }
                if (targetViewId === 'view-siga-logistica') {
                    if (window.SigaLogistica) window.SigaLogistica.init();
                    if (window.SigaCharts) window.SigaCharts.renderLogistica();
                }
                if (targetViewId === 'view-siga-proveedores') {
                    if (window.SigaProveedores) window.SigaProveedores.init();
                    if (window.SigaCharts) window.SigaCharts.renderProveedores();
                }
                if (targetViewId === 'view-siga-patrimonio') {
                    if (window.SigaPatrimonio) window.SigaPatrimonio.init();
                    if (window.SigaCharts) window.SigaCharts.renderPatrimonio();
                }
                if (targetViewId === 'view-siga-presupuesto') {
                    if (window.SigaPresupuesto) window.SigaPresupuesto.init();
                    if (window.SigaCharts) window.SigaCharts.renderPresupuesto();
                }
                if (targetViewId === 'view-siga-pres-areas') {
                    if (window.SigaPresupuestoAreas) window.SigaPresupuestoAreas.init();
                }
                if (targetViewId === 'view-siga-siaf') {
                    if (window.SigaSiaf) window.SigaSiaf.init();
                    if (window.SigaCharts) window.SigaCharts.renderSiaf();
                }
                if (targetViewId === 'view-siga-tesoreria') {
                    if (window.SigaTesoreria) window.SigaTesoreria.init();
                }
                if (targetViewId === 'view-siga-osce') {
                    if (window.SigaOsce) window.SigaOsce.init();
                }
                if (targetViewId === 'view-finanzas' && window.SigaCharts) window.SigaCharts.renderFinanzas();
                if (targetViewId === 'view-historial' && window.SigaCharts) window.SigaCharts.renderAuditoria();

                // Re-inicializar tablas adaptables
                if (window.initResponsiveTables) window.initResponsiveTables();

                document.querySelectorAll('.nav-links li').forEach(li => {
                    const link = li.querySelector('a');
                    if (link && link.getAttribute('data-target') === targetViewId) {
                        li.classList.add('active');
                    } else {
                        li.classList.remove('active');
                    }
                });

                if (targetViewId === 'view-ubicaciones') {
                    document.documentElement.classList.add('view-mapa-active');
                    document.body.classList.add('view-mapa-active');
                    if (window.mapaLeaflet) {
                        setTimeout(() => {
                            window.mapaLeaflet.invalidateSize();
                            if (window.mapBounds && window.mapBounds.length > 0) {
                                window.mapaLeaflet.fitBounds(window.mapBounds, { padding: [20, 20] });
                            }
                        }, 150);
                    }
                } else {
                    document.documentElement.classList.remove('view-mapa-active');
                    document.body.classList.remove('view-mapa-active');
                }

                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    }

    // --- 10. PROTECCIÓN DE SESIÓN PREVENTIVA (90s Inactividad / 25s Background) ---
    const sessionOverlay = document.getElementById('session-modal-overlay');
    const timerCountEl = document.getElementById('session-timer-count');
    const progressFillEl = document.getElementById('session-progress-fill');
    const btnExtend = document.getElementById('btn-extend-session');
    const btnLogoutSession = document.getElementById('btn-logout-session');

    if (sessionOverlay && timerCountEl && progressFillEl) {
        let inactivityTimeout = null;
        let backgroundTimeout = null;
        let countdownInterval = null;
        let countdownSeconds = 60;
        let isModalActive = false;

        const INACTIVITY_LIMIT_MS = 25 * 60 * 1000; // 25 minutos de inactividad
        const BACKGROUND_LIMIT_MS = 15 * 60 * 1000; // 15 minutos en segundo plano

        function ejecutarCierreSesion() {
            sessionStorage.clear();
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userName');
            localStorage.removeItem('user_role');
            localStorage.removeItem('user_name');
            window.location.href = 'login.html';
        }

        function abrirModalSesion() {
            if (isModalActive) return;
            isModalActive = true;
            sessionOverlay.style.display = 'flex';
            countdownSeconds = 60;
            timerCountEl.textContent = countdownSeconds;
            progressFillEl.style.width = '100%';

            clearInterval(countdownInterval);
            const startTime = Date.now();
            const totalDuration = 60000;

            countdownInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                const remainingMs = Math.max(0, totalDuration - elapsed);
                const secondsLeft = Math.ceil(remainingMs / 1000);
                timerCountEl.textContent = secondsLeft;
                const pct = (remainingMs / totalDuration) * 100;
                progressFillEl.style.width = `${pct}%`;

                if (remainingMs <= 0) {
                    clearInterval(countdownInterval);
                    ejecutarCierreSesion();
                }
            }, 100);
        }

        function resetearTemporizadorInactividad() {
            if (isModalActive) return;
            clearTimeout(inactivityTimeout);
            inactivityTimeout = setTimeout(() => {
                abrirModalSesion();
            }, INACTIVITY_LIMIT_MS);
        }

        // Eventos de actividad del usuario
        ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'].forEach(evt => {
            window.addEventListener(evt, resetearTemporizadorInactividad, { passive: true });
        });

        // Detección de segundo plano (cambio de pestaña o minimizar)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearTimeout(backgroundTimeout);
                backgroundTimeout = setTimeout(() => {
                    abrirModalSesion();
                }, BACKGROUND_LIMIT_MS);
            } else {
                clearTimeout(backgroundTimeout);
                if (!isModalActive) {
                    resetearTemporizadorInactividad();
                }
            }
        });

        // Botones del modal de sesión
        btnExtend?.addEventListener('click', () => {
            clearInterval(countdownInterval);
            isModalActive = false;
            sessionOverlay.style.display = 'none';
            resetearTemporizadorInactividad();
        });

        btnLogoutSession?.addEventListener('click', () => {
            clearInterval(countdownInterval);
            ejecutarCierreSesion();
        });

        // Iniciar temporizador al arrancar
        resetearTemporizadorInactividad();
    }

    // --- 13. MÓDULO FINANZAS & PRESUPUESTO: INTERACTIVIDAD Y SIMULADOR WHAT-IF ---
    const btnOpenReport = document.getElementById('btn-open-report-presupuesto');
    const btnCloseReport = document.getElementById('btn-close-report-presupuesto');
    const modalReport = document.getElementById('modal-reporte-presupuesto');

    if (btnOpenReport && modalReport) {
        btnOpenReport.addEventListener('click', () => {
            modalReport.classList.add('active');
        });
    }

    if (btnCloseReport && modalReport) {
        btnCloseReport.addEventListener('click', () => {
            modalReport.classList.remove('active');
        });
        modalReport.addEventListener('click', (e) => {
            if (e.target === modalReport) modalReport.classList.remove('active');
        });
    }

    // Simulador What-If
    const whatifSlider = document.getElementById('whatif-slider');
    const whatifMontoLabel = document.getElementById('whatif-monto-label');
    const whatifServicios = document.getElementById('whatif-servicios');
    const whatifInversion = document.getElementById('whatif-inversion');
    const whatifEficacia = document.getElementById('whatif-eficacia');

    if (whatifSlider) {
        const baseServicios = 25770004.92;
        const baseInversion = 7920819.88;
        const totalPim = 47200000;

        whatifSlider.addEventListener('input', (e) => {
            const reasignado = parseFloat(e.target.value) || 0;
            const nuevoServicios = baseServicios - reasignado;
            const nuevoInversion = baseInversion + reasignado;
            const nuevoEjecutado = 33690824.80 + (reasignado * 0.45); // Mayor velocidad de absorción en obras
            const nuevaEficacia = Math.min(99.2, (nuevoEjecutado / totalPim) * 100);

            if (whatifMontoLabel) {
                whatifMontoLabel.textContent = `S/. ${(reasignado / 1000000).toFixed(2)}M`;
            }
            if (whatifServicios) {
                whatifServicios.textContent = `S/. ${(nuevoServicios / 1000000).toFixed(2)}M`;
            }
            if (whatifInversion) {
                whatifInversion.textContent = `S/. ${(nuevoInversion / 1000000).toFixed(2)}M`;
            }
            if (whatifEficacia) {
                whatifEficacia.textContent = `${nuevaEficacia.toFixed(1)}%`;
            }
        });
    }

    // Filtros de la Tabla Anual de Finanzas
    const finanzasSearch = document.getElementById('finanzas-search');
    const finanzasFiltroAnio = document.getElementById('finanzas-filtro-anio');
    const finanzasFiltroTipo = document.getElementById('finanzas-filtro-tipo');
    const btnLimpiarFinanzas = document.getElementById('btn-limpiar-filtros-fin');
    const tablaFinanzas = document.getElementById('tabla-finanzas-anual');
    window.finanzasDateRange = { start: null, end: null };
    window.filterFinanzasByDateRange = function(start, end) {
        window.finanzasDateRange = { start, end };
        filtrarTablaFinanzas();
    };

    function filtrarTablaFinanzas() {
        if (!tablaFinanzas) return;
        const query = (finanzasSearch?.value || '').toLowerCase().trim();
        const anioSeleccionado = finanzasFiltroAnio?.value || 'TODOS';
        const tipoSeleccionado = finanzasFiltroTipo?.value || 'TODOS';

        const rows = tablaFinanzas.querySelectorAll('tbody tr');
        rows.forEach(row => {
            const textoFila = row.textContent.toLowerCase();
            const anioFila = row.querySelector('td strong')?.textContent.trim() || '';

            let coincideQuery = !query || textoFila.includes(query);
            let coincideAnio = (anioSeleccionado === 'TODOS') || (anioFila === anioSeleccionado);
            let coincideTipo = true;

            let coincideDateRange = true;
            if (window.finanzasDateRange && (window.finanzasDateRange.start || window.finanzasDateRange.end)) {
                const anioNum = parseInt(anioFila, 10);
                if (!isNaN(anioNum)) {
                    if (window.finanzasDateRange.start && anioNum < window.finanzasDateRange.start.getFullYear()) coincideDateRange = false;
                    if (window.finanzasDateRange.end && anioNum > window.finanzasDateRange.end.getFullYear()) coincideDateRange = false;
                }
            }

            if (tipoSeleccionado === 'OC') {
                coincideTipo = textoFila.includes('órdenes') && textoFila.includes('bienes');
            } else if (tipoSeleccionado === 'OS') {
                coincideTipo = textoFila.includes('órdenes') && textoFila.includes('servicios');
            }

            if (coincideQuery && coincideAnio && coincideTipo && coincideDateRange) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });

        // Sincronizar diagramas financieros con los filtros activos
        if (window.SigaCharts && typeof window.SigaCharts.renderFinanzas === 'function') {
            window.SigaCharts.renderFinanzas({ anio: anioSeleccionado, tipo: tipoSeleccionado, search: query, dateRange: window.finanzasDateRange });
        }
    }

    const debouncedFiltrarFinanzas = typeof window.debounce === 'function'
        ? window.debounce(filtrarTablaFinanzas, 220)
        : filtrarTablaFinanzas;
    finanzasSearch?.addEventListener('input', debouncedFiltrarFinanzas);
    finanzasFiltroAnio?.addEventListener('change', filtrarTablaFinanzas);
    finanzasFiltroTipo?.addEventListener('change', filtrarTablaFinanzas);

    btnLimpiarFinanzas?.addEventListener('click', () => {
        if (finanzasSearch) finanzasSearch.value = '';
        if (finanzasFiltroAnio) finanzasFiltroAnio.value = 'TODOS';
        if (finanzasFiltroTipo) finanzasFiltroTipo.value = 'TODOS';
        window.finanzasDateRange = { start: null, end: null };
        filtrarTablaFinanzas();
    });
});



    // ── GOBERNA TECH: AUTO-ADAPTACIÓN DINÁMICA DE DIAGRAMAS A CUALQUIER TAMAÑO ──
    function adaptarTodosLosDiagramas() {
        if (window.Chart && window.Chart.instances) {
            Object.values(window.Chart.instances).forEach(inst => {
                if (inst && typeof inst.resize === 'function') {
                    try {
                        inst.resize();
                        inst.update('none');
                    } catch (e) {}
                }
            });
        }
        if (window.SigaCharts && window.SigaCharts.instances) {
            Object.values(window.SigaCharts.instances).forEach(inst => {
                if (inst && typeof inst.resize === 'function') {
                    try {
                        inst.resize();
                        inst.update('none');
                    } catch (e) {}
                }
            });
        }
        if (window.mapaLeaflet) {
            try { window.mapaLeaflet.invalidateSize(); } catch (e) {}
        }
    }
    window.adaptarTodosLosDiagramas = adaptarTodosLosDiagramas;

    // Observador inteligente de redimensionamiento de contenedores
    if (typeof ResizeObserver !== 'undefined') {
        let roTimer = null;
        const diagramObserver = new ResizeObserver(entries => {
            clearTimeout(roTimer);
            roTimer = setTimeout(() => {
                adaptarTodosLosDiagramas();
            }, 60);
        });

        document.addEventListener('DOMContentLoaded', () => {
            const chartPanels = document.querySelectorAll('.chart-container, .edit-panel, .siga-card, .diagram-wrapper-dynamic, #main-sidebar');
            chartPanels.forEach(panel => diagramObserver.observe(panel));
        });
    }

    // Escuchar eventos globales de resize de ventana
    window.addEventListener('resize', () => {
        adaptarTodosLosDiagramas();
    });
