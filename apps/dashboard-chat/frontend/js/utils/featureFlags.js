/**
 * ============================================================================
 * FEATURE FLAGS CENTRALIZADO (Pilar 13 del Blueprint Maestro)
 * Control dinámico de módulos en caliente sin re-desplegar código.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

(function(window) {
    'use strict';

    const FEATURE_FLAGS = {
        ENABLE_NOTIFICATIONS: true,
        ENABLE_ADVANCED_ANALYTICS: true,
        ENABLE_DARK_MODE: true,
        ENABLE_SIG_MAP: true,
        ENABLE_IMAGE_COMPRESSION: true,
        ENABLE_AUTO_LOGOUT: true,
        MAINTENANCE_MODE: false
    };

    // Permitir overrides locales vía localStorage para pruebas
    try {
        const savedOverrides = localStorage.getItem('ecomclr_feature_flags');
        if (savedOverrides) {
            Object.assign(FEATURE_FLAGS, JSON.parse(savedOverrides));
        }
    } catch (_) {}

    window.FEATURE_FLAGS = FEATURE_FLAGS;
})(window);
