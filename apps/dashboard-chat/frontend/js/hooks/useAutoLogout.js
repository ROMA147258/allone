/**
 * ============================================================================
 * CONTROLADOR DE AUTO-CIERRE DE SESIÓN PREVENTIVO (Control 9 del Blueprint Maestro)
 * - 90 segundos de inactividad física
 * - 25 segundos en segundo plano (pestaña inactiva)
 * - Modal Popup accesible con temporizador de cuenta regresiva para extender sesión
 * - Purga total de almacenamiento y redirección limpia
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    const INACTIVITY_LIMIT_MS = 30 * 60 * 1000;   // 30 minutos de inactividad física
    const BACKGROUND_LIMIT_MS = 15 * 60 * 1000;   // 15 minutos en segundo plano (pestaña inactiva)
    const COUNTDOWN_SECONDS = 60;                 // 60 segundos para responder al modal de extensión

    let inactivityTimer = null;
    let backgroundTimer = null;
    let countdownInterval = null;
    let isWarningOpen = false;

    // Crear el Modal Popup accesible de extensión de sesión si no existe
    function injectWarningModal() {
        if (document.getElementById('modal-autologout-warning')) return;

        const modalHTML = `
        <div class="modal-overlay" id="modal-autologout-warning" style="z-index: 10001; display: none;" role="alertdialog" aria-modal="true" aria-labelledby="autologout-title" aria-describedby="autologout-desc">
            <div class="modal-container" style="max-width: 440px; text-align: center; padding: 28px; border: 1px solid rgba(245, 158, 11, 0.4); box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);">
                <div style="width: 56px; height: 56px; border-radius: 50%; background: rgba(245, 158, 11, 0.15); color: #f59e0b; display: inline-flex; align-items: center; justify-content: center; font-size: 24px; margin-bottom: 16px;">
                    <i class="fa-solid fa-hourglass-half"></i>
                </div>
                <h3 id="autologout-title" style="font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 8px;">¿Desea mantener su sesión activa?</h3>
                <p id="autologout-desc" style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 20px;">
                    Por seguridad institucional, su sesión se cerrará automáticamente en <strong id="autologout-timer" style="color: #f59e0b; font-size: 16px;">${COUNTDOWN_SECONDS}s</strong> debido a inactividad.
                </p>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button type="button" class="btn-secondary" id="btn-autologout-salir" style="flex: 1; padding: 11px;">Cerrar Ahora</button>
                    <button type="button" class="btn-primary" id="btn-autologout-extender" style="flex: 1; padding: 11px;">Extender Sesión</button>
                </div>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        document.getElementById('btn-autologout-extender')?.addEventListener('click', () => {
            closeWarningAndReset();
        });

        document.getElementById('btn-autologout-salir')?.addEventListener('click', () => {
            purgeAndLogout();
        });
    }

    function purgeAndLogout() {
        clearInterval(countdownInterval);
        clearTimeout(inactivityTimer);
        clearTimeout(backgroundTimer);

        // Purga total de credenciales y almacenamiento local
        localStorage.removeItem('isLoggedIn');
        sessionStorage.clear();

        // Redirección inmediata a login
        window.location.href = 'login.html';
    }

    function showWarningModal() {
        if (isWarningOpen) return;
        isWarningOpen = true;

        const modal = document.getElementById('modal-autologout-warning');
        const timerSpan = document.getElementById('autologout-timer');
        if (!modal) return;

        if (window.MotionController) {
            window.MotionController.openModal(modal);
        } else {
            modal.style.display = 'flex';
        }

        let remaining = COUNTDOWN_SECONDS;
        if (timerSpan) timerSpan.innerText = `${remaining}s`;

        countdownInterval = setInterval(() => {
            remaining--;
            if (timerSpan) timerSpan.innerText = `${remaining}s`;

            if (remaining <= 0) {
                clearInterval(countdownInterval);
                purgeAndLogout();
            }
        }, 1000);
    }

    function closeWarningAndReset() {
        isWarningOpen = false;
        clearInterval(countdownInterval);

        const modal = document.getElementById('modal-autologout-warning');
        if (modal) {
            if (window.MotionController) {
                window.MotionController.closeModal(modal, () => {
                    modal.style.display = 'none';
                });
            } else {
                modal.style.display = 'none';
            }
        }

        resetInactivityTimer();
    }

    function resetInactivityTimer() {
        if (isWarningOpen) return;
        clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(() => {
            showWarningModal();
        }, INACTIVITY_LIMIT_MS);
    }

    function handleVisibilityChange() {
        if (document.hidden) {
            // Pestaña en segundo plano: cuenta regresiva de 25 segundos
            backgroundTimer = setTimeout(() => {
                purgeAndLogout();
            }, BACKGROUND_LIMIT_MS);
        } else {
            // Pestaña reactivada: cancelar el timer de segundo plano y reanudar timer de inactividad
            clearTimeout(backgroundTimer);
            resetInactivityTimer();
        }
    }

    function initAutoLogout() {
        // Solo aplica si el usuario está autenticado
        if (localStorage.getItem('isLoggedIn') !== 'true') return;

        injectWarningModal();

        // Eventos de actividad física
        const activityEvents = ['pointerdown', 'mousemove', 'keydown', 'touchstart', 'scroll'];
        activityEvents.forEach(evt => {
            window.addEventListener(evt, resetInactivityTimer, { passive: true });
        });

        // Evento de pestaña en segundo plano / foreground
        document.addEventListener('visibilitychange', handleVisibilityChange);

        resetInactivityTimer();
    }

    window.AutoLogout = {
        init: initAutoLogout,
        purgeAndLogout: purgeAndLogout
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAutoLogout);
    } else {
        initAutoLogout();
    }
})(window);
