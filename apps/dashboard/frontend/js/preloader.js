/**
 * ==============================================================================
 * SISTEMA MODULAR DE PRELOADER MINIMALISTA C3 (SÓLO ÍCONO)
 * Archivo: frontend/js/preloader.js
 * ==============================================================================
 */

(function() {
    'use strict';

    const C3Preloader = {
        overlayEl: null,
        isFinished: false,

        init: function() {
            this.overlayEl = document.getElementById('c3-preloader-overlay');
            if (!this.overlayEl) return;

            const isFreshLogin = sessionStorage.getItem('c3_login_transition') === 'true';
            if (isFreshLogin) {
                sessionStorage.removeItem('c3_login_transition');
            }

            // Duración adecuada: si viene de login da ~1.1s para asentar los datos y mapas; si es recarga ~0.5s
            const delay = isFreshLogin ? 1100 : 500;

            const checkReadyAndFinish = () => {
                setTimeout(() => {
                    this.finish();
                }, delay);
            };

            if (document.readyState === 'complete') {
                checkReadyAndFinish();
            } else {
                window.addEventListener('load', checkReadyAndFinish);
            }

            // Temporizador de seguridad: máximo 3 segundos pase lo que pase
            setTimeout(() => {
                if (!this.isFinished) {
                    this.finish();
                }
            }, 3000);
        },

        finish: function() {
            if (this.isFinished || !this.overlayEl) return;
            this.isFinished = true;

            this.overlayEl.classList.add('fade-out');

            setTimeout(() => {
                if (this.overlayEl) {
                    this.overlayEl.style.display = 'none';
                }
                // Disparar redimensionamiento para que Chart.js y Leaflet se ajusten inmediatamente
                window.dispatchEvent(new CustomEvent('c3:preloader:finished'));
                window.dispatchEvent(new Event('resize'));
            }, 460);
        },

        hide: function() {
            if (this.overlayEl) {
                this.overlayEl.style.display = 'none';
                this.isFinished = true;
            }
        }
    };

    window.C3Preloader = C3Preloader;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => C3Preloader.init());
    } else {
        C3Preloader.init();
    }
})();
