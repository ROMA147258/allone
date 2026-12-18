/**
 * ============================================================================
 * CONTROLADOR DE ANIMACIONES MOTION (GDA EcoMCLR)
 * Desarrollado con Motion 13.5.0 (motion/react core) y UI/UX Pro Max
 * Autor Oficial: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const MotionController = {
        /**
         * Verifica si el usuario prefiere movimiento reducido
         */
        isReduced() {
            return prefersReducedMotion.matches;
        },

        /**
         * Obtiene la instancia activa de Motion
         */
        getMotion() {
            return window.Motion || null;
        },

        /**
         * Inicialización del sistema de animaciones
         */
        init() {
            this.setupDevToolsSignature();
            this.setupReducedMotionListener();
            this.setupButtonFeedback();
            this.setupInitialEntrance();
            this.setupMobileNavBar();
        },

        /**
         * Firma canónica de autoría en consola DevTools
         */
        setupDevToolsSignature() {
            console.log(
                "%c 🚀 Proyecto: EcoMCLR Dashboard %c Desarrollado por Ricardo Alonso Rodriguez Malaver ",
                "background: #0f172a; color: #38bdf8; font-weight: bold; padding: 6px 12px; border-radius: 4px 0 0 4px; font-size: 12px;",
                "background: #0284c7; color: #ffffff; font-weight: bold; padding: 6px 12px; border-radius: 0 4px 4px 0; font-size: 12px;"
            );
        },

        /**
         * Escucha cambios en las preferencias de accesibilidad del SO
         */
        setupReducedMotionListener() {
            prefersReducedMotion.addEventListener('change', () => {
                // Si el usuario cambia accesibilidad, se respeta de inmediato
            });
        },

        /**
         * Animación de entrada inicial suave para tarjetas y KPIs
         */
        setupInitialEntrance() {
            if (this.isReduced()) return;
            const M = this.getMotion();
            if (!M || !M.animate) return;

            // Animación de bienvenida y banner de impacto
            const welcome = document.querySelector('.welcome-section');
            if (welcome) {
                M.animate(welcome, { opacity: [0, 1], y: [16, 0] }, { duration: 0.35, easing: 'ease-out' });
            }

            const impactBanner = document.querySelector('.eco-impact-banner');
            if (impactBanner) {
                M.animate(impactBanner, { opacity: [0, 1], y: [14, 0] }, { duration: 0.4, delay: 0.08, easing: 'ease-out' });
            }

            this.animateKpis();
        },

        /**
         * Animación escalonada (stagger) para tarjetas KPI
         */
        animateKpis() {
            if (this.isReduced()) return;
            const M = this.getMotion();
            if (!M || !M.animate) return;

            const cards = document.querySelectorAll('.kpi-card');
            if (cards.length > 0) {
                M.animate(
                    cards,
                    { opacity: [0, 1], y: [18, 0], scale: [0.97, 1] },
                    {
                        delay: M.stagger(0.04, { start: 0.12 }),
                        duration: 0.38,
                        easing: [0.16, 1, 0.3, 1]
                    }
                );
            }
        },

        /**
         * Animación de cambio de vista (Cross-fade elástico)
         */
        animateViewTransition(targetViewEl) {
            if (!targetViewEl) return;
            if (this.isReduced()) {
                targetViewEl.style.opacity = '1';
                targetViewEl.style.transform = 'none';
                return;
            }

            const M = this.getMotion();
            if (M && M.animate) {
                // Entrada del contenedor de la vista con rebote suave
                M.animate(
                    targetViewEl,
                    { opacity: [0, 1], y: [24, 0], scale: [0.975, 1] },
                    { duration: 0.42, easing: [0.16, 1, 0.3, 1] }
                );

                // Cascada escalonada (stagger) para las tarjetas, gráficas y contenedores de la vista
                const innerCards = targetViewEl.querySelectorAll('.welcome-section, .kpi-card, .chart-container, .program-card, .gallery-card, .data-table-wrapper, .eco-impact-banner');
                if (innerCards.length > 0) {
                    M.animate(
                        Array.from(innerCards).slice(0, 10),
                        { opacity: [0, 1], y: [16, 0], scale: [0.98, 1] },
                        { delay: M.stagger(0.045, { start: 0.06 }), duration: 0.38, easing: [0.16, 1, 0.3, 1] }
                    );
                }
            }
        },

        /**
         * Apertura de modales con física Spring (Rebote controlado)
         */
        openModal(modalOverlayEl) {
            if (!modalOverlayEl) return;
            modalOverlayEl.classList.add('show');
            modalOverlayEl.setAttribute('aria-hidden', 'false');

            if (this.isReduced()) return;

            const M = this.getMotion();
            const container = modalOverlayEl.querySelector('.modal-container');

            if (M && M.animate) {
                // Fondo difuso
                M.animate(modalOverlayEl, { opacity: [0, 1] }, { duration: 0.18 });

                // Contenedor modal
                if (container) {
                    M.animate(
                        container,
                        { opacity: [0, 1], scale: [0.94, 1], y: [18, 0] },
                        {
                            duration: 0.3,
                            easing: [0.16, 1, 0.3, 1]
                        }
                    );
                }
            }
        },

        /**
         * Cierre de modales con salida limpia
         */
        closeModal(modalOverlayEl, callback) {
            if (!modalOverlayEl) return;
            if (this.isReduced()) {
                modalOverlayEl.classList.remove('show');
                modalOverlayEl.setAttribute('aria-hidden', 'true');
                if (callback) callback();
                return;
            }

            const M = this.getMotion();
            const container = modalOverlayEl.querySelector('.modal-container');

            if (M && M.animate && container) {
                M.animate(modalOverlayEl, { opacity: [1, 0] }, { duration: 0.15 });
                const anim = M.animate(
                    container,
                    { opacity: [1, 0], scale: [1, 0.95], y: [0, 12] },
                    { duration: 0.16, easing: 'ease-in' }
                );

                anim.finished.then(() => {
                    modalOverlayEl.classList.remove('show');
                    modalOverlayEl.setAttribute('aria-hidden', 'true');
                    // Reset inline styles
                    container.style.transform = '';
                    container.style.opacity = '';
                    modalOverlayEl.style.opacity = '';
                    if (callback) callback();
                }).catch(() => {
                    modalOverlayEl.classList.remove('show');
                });
            } else {
                modalOverlayEl.classList.remove('show');
                modalOverlayEl.setAttribute('aria-hidden', 'true');
                if (callback) callback();
            }
        },

        /**
         * Animación escalonada para filas de la tabla de solicitudes
         */
        animateTableRows(containerEl) {
            if (this.isReduced()) return;
            const M = this.getMotion();
            if (!M || !M.animate) return;

            const rows = (containerEl || document).querySelectorAll('.solicitud-card, .table-row, tbody tr');
            if (rows.length > 0) {
                // Limitar el stagger a los primeros 8 elementos para máxima fluidez
                const slice = Array.from(rows).slice(0, 8);
                M.animate(
                    slice,
                    { opacity: [0, 1], y: [10, 0] },
                    {
                        delay: M.stagger(0.025),
                        duration: 0.25,
                        easing: 'ease-out'
                    }
                );
            }
        },

        /**
         * Microinteracciones en botones y tarjetas al hacer clic (Tap physics)
         */
        setupButtonFeedback() {
            if (this.isReduced()) return;
            const M = this.getMotion();
            if (!M || !M.animate) return;

            document.addEventListener('pointerdown', (e) => {
                const btn = e.target.closest('.btn-primary, .btn-secondary, .sub-pill, .header-btn, .mobile-nav-item');
                if (!btn || btn.disabled) return;

                M.animate(btn, { scale: 0.96 }, { duration: 0.1 });
            });

            const restoreScale = (e) => {
                const btn = e.target.closest('.btn-primary, .btn-secondary, .sub-pill, .header-btn, .mobile-nav-item');
                if (!btn) return;
                M.animate(btn, { scale: 1 }, { duration: 0.16, easing: [0.16, 1, 0.3, 1] });
            };

            document.addEventListener('pointerup', restoreScale);
            document.addEventListener('pointercancel', restoreScale);
        },

        /**
         * Menús desplegables (Notificaciones / Perfil) con animación suave
         */
        toggleDropdown(dropdownEl, show) {
            if (!dropdownEl) return;
            if (this.isReduced()) {
                dropdownEl.classList.toggle('show', show);
                return;
            }

            const M = this.getMotion();
            if (show) {
                dropdownEl.classList.add('show');
                if (M && M.animate) {
                    M.animate(
                        dropdownEl,
                        { opacity: [0, 1], y: [-8, 0], scale: [0.96, 1] },
                        { duration: 0.2, easing: [0.16, 1, 0.3, 1] }
                    );
                }
            } else {
                if (dropdownEl.classList.contains('show') && M && M.animate) {
                    const anim = M.animate(
                        dropdownEl,
                        { opacity: [1, 0], y: [0, -6], scale: [1, 0.97] },
                        { duration: 0.14, easing: 'ease-in' }
                    );
                    anim.finished.then(() => {
                        dropdownEl.classList.remove('show');
                        dropdownEl.style.opacity = '';
                        dropdownEl.style.transform = '';
                    }).catch(() => {
                        dropdownEl.classList.remove('show');
                    });
                } else {
                    dropdownEl.classList.remove('show');
                }
            }
        },

        /**
         * Sincronización de la Barra de Navegación Móvil Flotante con indicador deslizante
         */
        setupMobileNavBar() {
            const mobileItems = document.querySelectorAll('.mobile-nav-item');
            if (mobileItems.length === 0) return;

            mobileItems.forEach(item => {
                item.addEventListener('click', function(e) {
                    e.preventDefault();
                    const target = this.getAttribute('data-target');
                    if (!target) return;

                    // Sincronizar con nav-links de desktop
                    const desktopLink = document.querySelector(`.nav-links a[data-target="${target}"]`);
                    if (desktopLink) {
                        desktopLink.click();
                    }

                    mobileItems.forEach(i => i.classList.remove('active'));
                    this.classList.add('active');

                    // Micro-animación de icono
                    const icon = this.querySelector('i');
                    const M = MotionController.getMotion();
                    if (icon && M && M.animate && !MotionController.isReduced()) {
                        M.animate(icon, { scale: [1, 1.25, 1], y: [0, -3, 0] }, { duration: 0.28 });
                    }
                });
            });
        }
    };

    window.MotionController = MotionController;

    // Inicializar al cargar el DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => MotionController.init());
    } else {
        MotionController.init();
    }
})(window);
