/**
 * ==============================================================================
 * CLIENTE API UNIFICADO PARA MÓDULOS SIGA-MEF
 * ==============================================================================
 * Centraliza las llamadas HTTP con manejo de errores, timeouts y formato JSON.
 */

const SigaApi = {
    baseUrl: '/api/siga',

    async fetchJson(endpoint, params = {}) {
        const url = new URL(`${this.baseUrl}${endpoint}`, window.location.origin);
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                url.searchParams.append(k, v);
            }
        });

        try {
            const headers = { 'Accept': 'application/json' };
            const token = localStorage.getItem('auth_token');
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const res = await fetch(url.toString(), { headers });
            if (res.status === 401) {
                localStorage.removeItem('isLoggedIn');
                localStorage.removeItem('auth_token');
                sessionStorage.removeItem('isLoggedIn');
                if (!window.location.pathname.endsWith('login.html')) {
                    window.location.href = 'login.html';
                }
                return { success: false, message: 'Sesión expirada', data: [] };
            }
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(json.message || `Error HTTP ${res.status}: ${res.statusText}`);
            }
            return json;
        } catch (err) {
            console.error(`[SigaApi] Error consultando ${endpoint}:`, err);
            this._avisar(err.message);
            return { success: false, message: err.message, data: [] };
        }
    },

    // Si Google Sheets no responde se dice en pantalla; no se muestran datos de otro lado
    _avisar(mensaje) {
        if (this._avisado === mensaje) return;
        this._avisado = mensaje;
        setTimeout(() => { this._avisado = null; }, 15000);
        if (window.mostrarToast) window.mostrarToast(mensaje, 'error');
    },

    // 1. Logística (OC / OS)
    getLogisticaResumen() {
        return this.fetchJson('/logistica/resumen');
    },
    getOrdenes(params) {
        return this.fetchJson('/logistica/ordenes', params);
    },

    // 2. Proveedores
    getProveedores(params) {
        return this.fetchJson('/proveedores', params);
    },

    // 3. Locadores
    getLocadores(params) {
        return this.fetchJson('/locadores', params);
    },
    getLocadoresPorArea() {
        return this.fetchJson('/locadores/areas');
    },
    getLocadoresPorPersona(params) {
        return this.fetchJson('/locadores/personas', params);
    },

    // 4. Patrimonio
    getActivos(params) {
        return this.fetchJson('/patrimonio', params);
    },
    getActivosByPersonal(nombre) {
        return this.fetchJson(`/patrimonio/personal/${encodeURIComponent(nombre)}`);
    },

    // 5. Presupuesto (CMN)
    getPresupuesto(params) {
        return this.fetchJson('/presupuesto/cmn', params);
    },
    getPresupuestoResumenAreas(params) {
        return this.fetchJson('/presupuesto/resumen-areas', params);
    },

    // 6. SIAF
    getSiafTrazabilidad() {
        return this.fetchJson('/siaf/trazabilidad');
    },

    // 7. Tesorería & Recaudación (Caja TUPA / Desmonte / Lozas)
    getTesoreriaResumen(params) {
        return this.fetchJson('/tesoreria/resumen', params);
    },
    getTesoreriaIngresos(params) {
        return this.fetchJson('/tesoreria/ingresos', params);
    },

    // 8. OSCE / SEACE (Licitaciones & Sanciones)
    getOsceLicitaciones(params) {
        return this.fetchJson('/osce/licitaciones', params);
    },
    getProveedoresSancionados(params) {
        return this.fetchJson('/osce/sanciones', params);
    },
    verificarSancionOsce(ruc) {
        return this.fetchJson(`/osce/verificar/${encodeURIComponent(ruc)}`);
    }
};

window.SigaApi = SigaApi;
