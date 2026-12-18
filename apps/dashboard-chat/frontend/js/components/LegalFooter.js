/**
 * ============================================================================
 * COMPONENTE: PIE INSTITUCIONAL Y CUMPLIMIENTO LEGAL (Ley N° 29733 / GDPR)
 * Sección II.8 del Blueprint Maestro
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    function initLegalFooter() {
        const wrapper = document.querySelector('.content-wrapper');
        if (!wrapper || document.getElementById('institutional-legal-footer')) return;

        const footerHTML = `
        <footer id="institutional-legal-footer" style="
            margin-top: 48px;
            padding: 24px 0 16px 0;
            border-top: 1px solid var(--border-color);
            display: flex;
            flex-direction: column;
            gap: 12px;
            font-size: 12px;
            color: var(--text-muted);
            text-align: center;
        ">
            <div style="display: flex; justify-content: center; gap: 18px; flex-wrap: wrap; font-size: 12.5px;">
                <a href="#" id="link-privacidad" style="color: var(--ambar, #f5af31); text-decoration: none; font-weight: 600;">Política de Privacidad (Ley N° 29733)</a>
                <span>•</span>
                <a href="#" id="link-terminos" style="color: var(--ambar, #f5af31); text-decoration: none; font-weight: 600;">Términos de Uso Operativo</a>
                <span>•</span>
                <a href="#" id="link-arco" style="color: var(--ambar, #f5af31); text-decoration: none; font-weight: 600;">Derechos ARCO</a>
            </div>
            <div>
                <strong>GOBERNA • SGTI Municipal</strong> — Sistema de Gestión Territorial e Inteligencia Municipal<br>
                <span>Desarrollado bajo el Blueprint Maestro de Arquitectura Modular • Centro de Inteligencia Gubernamental</span>
            </div>
        </footer>

        <!-- Modal Accesible de Políticas y Privacidad -->
        <div class="modal-overlay" id="modal-legal-privacy" style="display: none;" role="dialog" aria-modal="true" aria-labelledby="modal-legal-title">
            <div class="modal-container" style="max-width: 640px;">
                <div class="modal-header">
                    <h3 id="modal-legal-title"><i class="fa-solid fa-scale-balanced" style="color: var(--ambar, #f5af31); margin-right: 6px;"></i> Política de Protección de Datos Personales</h3>
                    <button class="btn-close-modal" id="btn-close-legal-modal" aria-label="Cerrar">&times;</button>
                </div>
                <div class="modal-body" style="font-size: 13.5px; color: var(--text-primary); line-height: 1.6;">
                    <p><strong>1. Finalidad del Tratamiento:</strong> La información recopilada mediante el Centro de Inteligencia y Comando GOBERNA tiene como único fin la gestión, despacho y supervisión operativa de servicios públicos municipales, mantenimiento urbano y fiscalización territorial.</p>
                    <p><strong>2. Banco de Datos y Confidencialidad:</strong> Los datos personales proporcionados por los ciudadanos se encuentran protegidos conforme a la <strong>Ley N° 29733 (Ley de Protección de Datos Personales del Perú)</strong> y su Reglamento. Queda estrictamente prohibida su comercialización o cesión no autorizada.</p>
                    <p><strong>3. Ejercicio de Derechos ARCO:</strong> Todo ciudadano puede ejercer sus derechos de Acceso, Rectificación, Cancelación y Oposición mediante solicitud dirigida a la administración municipal.</p>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-primary" id="btn-entendido-legal" style="background: var(--ambar, #f5af31); color: #04213c; font-weight: 700; border: none; padding: 8px 20px; border-radius: 8px; cursor: pointer;">Aceptar y Cerrar</button>
                </div>
            </div>
        </div>
        `;

        wrapper.insertAdjacentHTML('beforeend', footerHTML);

        const modalLegal = document.getElementById('modal-legal-privacy');
        const openModal = () => {
            if (window.MotionController) window.MotionController.openModal(modalLegal);
            else modalLegal.style.display = 'flex';
        };
        const closeModal = () => {
            if (window.MotionController) window.MotionController.closeModal(modalLegal, () => modalLegal.style.display = 'none');
            else modalLegal.style.display = 'none';
        };

        document.getElementById('link-privacidad')?.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
        document.getElementById('link-terminos')?.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
        document.getElementById('link-arco')?.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
        document.getElementById('btn-close-legal-modal')?.addEventListener('click', closeModal);
        document.getElementById('btn-entendido-legal')?.addEventListener('click', closeModal);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLegalFooter);
    } else {
        initLegalFooter();
    }
})(window);
