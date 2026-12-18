/**
 * ============================================================================
 * BANNER DE ALMACENAMIENTO TÉCNICO (Sección II.8 del Blueprint Maestro)
 * Cumplimiento de transparencia y cookies técnicas sin rastreadores de marketing.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    function initCookieBanner() {
        if (localStorage.getItem('ecomclr_technical_storage_accepted') === 'true') {
            return;
        }

        const bannerHTML = `
        <div id="technical-storage-banner" style="
            position: fixed;
            bottom: 20px;
            right: 20px;
            max-width: 380px;
            background: rgba(4, 33, 60, 0.96);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(180, 194, 209, 0.25);
            border-radius: 12px;
            padding: 16px 18px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 10px;
            font-size: 12.5px;
            color: var(--suave, #b4c2d1);
            line-height: 1.45;
        " role="region" aria-label="Aviso de Almacenamiento Técnico">
            <div style="display: flex; align-items: flex-start; gap: 10px;">
                <i class="fa-solid fa-shield-halved" style="color: var(--ambar, #f5af31); font-size: 18px; margin-top: 2px;"></i>
                <div>
                    <strong style="color: #fff; font-size: 13px; display: block; margin-bottom: 2px;">Almacenamiento Técnico y Sesión</strong>
                    Este portal utiliza almacenamiento local exclusivamente para mantener su sesión activa y preferencias visuales. No utilizamos rastreadores comerciales.
                </div>
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px;">
                <button type="button" id="btn-accept-storage" class="btn-primary" style="padding: 6px 16px; font-size: 12px; border-radius: 8px; background: var(--ambar, #f5af31); color: #04213c; border: none; font-weight: 700; cursor: pointer;">
                    Entendido
                </button>
            </div>
        </div>
        `;

        document.body.insertAdjacentHTML('beforeend', bannerHTML);

        const banner = document.getElementById('technical-storage-banner');
        const btn = document.getElementById('btn-accept-storage');

        if (window.Motion && window.Motion.animate && (!window.MotionController || !window.MotionController.isReduced())) {
            window.Motion.animate(banner, { opacity: [0, 1], y: [16, 0] }, { duration: 0.35 });
        }

        btn?.addEventListener('click', () => {
            localStorage.setItem('ecomclr_technical_storage_accepted', 'true');
            if (window.Motion && window.Motion.animate && (!window.MotionController || !window.MotionController.isReduced())) {
                const anim = window.Motion.animate(banner, { opacity: [1, 0], y: [0, 12] }, { duration: 0.2 });
                anim.finished.then(() => banner.remove()).catch(() => banner.remove());
            } else {
                banner.remove();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCookieBanner);
    } else {
        initCookieBanner();
    }
})(window);
