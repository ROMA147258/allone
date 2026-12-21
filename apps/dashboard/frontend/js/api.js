/**
 * CLIENTE DE API FRONTEND (HTTP CLIENT)
 * Comando C3 — Módulo Frontend
 * Gestiona peticiones a la API REST del backend con manejo de errores, caché local y reintentos
 */

const ApiClient = {
    baseUrl: window.API_BASE_URL || '/api',

    /**
     * Construye los encabezados HTTP incluyendo el Token JWT si existe
     */
    getHeaders(customHeaders = {}) {
        const headers = { ...customHeaders };
        const token = localStorage.getItem('auth_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        return headers;
    },

    /**
     * Espera a que la sesión JWT interna termine de inicializarse antes de consultar la API
     */
    async ensureAuth() {
        if (!localStorage.getItem('auth_token') && window.__authReady) {
            await window.__authReady;
        }
    },

    /**
     * Manejador centralizado de respuestas HTTP (Gestión de 401 Sesión Expirada)
     */
    checkAuthResponse(res) {
        if (res.status === 401) {
            localStorage.removeItem('auth_token');
            if (window.__autoLogin) {
                window.__authReady = window.__autoLogin();
                return;
            }
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userName');
            if (!window.location.pathname.endsWith('login.html')) {
                window.location.href = 'login.html';
            }
        }
    },

    /**
     * Obtiene el listado de personal con filtros opcionales
     */
    async getPersonal(filters = {}, forceRefresh = false) {
        await this.ensureAuth();
        const params = new URLSearchParams();
        if (filters.sede) params.append('sede', filters.sede);
        if (filters.area) params.append('area', filters.area);
        if (filters.cargo) params.append('cargo', filters.cargo);
        if (filters.search) params.append('search', filters.search);
        if (forceRefresh) params.append('refresh', 'true');

        const queryString = params.toString() ? `?${params.toString()}` : '';
        const endpoint = `${this.baseUrl}/personal${queryString}`;

        try {
            const res = await fetch(endpoint, {
                headers: this.getHeaders()
            });
            this.checkAuthResponse(res);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || data.message || `HTTP Error ${res.status}: ${res.statusText}`);
            return data.datos || data.data || [];
        } catch (backendError) {
            console.warn('[ApiClient] Personal no disponible:', backendError.message);
            throw backendError;
        }
    },

    /**
     * Obtiene métricas pre-calculadas
     */
    async getStats() {
        await this.ensureAuth();
        const endpoint = `${this.baseUrl}/stats`;
        const res = await fetch(endpoint, {
            headers: this.getHeaders()
        });
        this.checkAuthResponse(res);
        if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
        return await res.json();
    },

    /**
     * Consulta el estado de salud del sistema
     */
    async getHealth() {
        const endpoint = `${this.baseUrl}/health`;
        const res = await fetch(endpoint, {
            headers: this.getHeaders()
        });
        if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
        return await res.json();
    },

    /**
     * Registra un nuevo colaborador en Google Sheets y en el padrón
     */
    async createPersonal(data) {
        const currentUser = data.usuario || localStorage.getItem('userName') || 'Administrador C3';
        const payload = { ...data, usuario: currentUser };
        const endpoint = `${this.baseUrl}/personal`;
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: this.getHeaders({ 'Content-Type': 'application/json', 'x-user-name': currentUser }),
            body: JSON.stringify(payload)
        });
        this.checkAuthResponse(res);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Error al crear colaborador');
        return json;
    },

    /**
     * Modifica los datos de un colaborador existente
     */
    async updatePersonal(dni, data) {
        const currentUser = data.usuario || localStorage.getItem('userName') || 'Administrador C3';
        const payload = { ...data, usuario: currentUser };
        const endpoint = `${this.baseUrl}/personal/${encodeURIComponent(dni)}`;
        const res = await fetch(endpoint, {
            method: 'PUT',
            headers: this.getHeaders({ 'Content-Type': 'application/json', 'x-user-name': currentUser }),
            body: JSON.stringify(payload)
        });
        this.checkAuthResponse(res);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Error al actualizar colaborador');
        return json;
    },

    /**
     * Elimina un colaborador del padrón y registra la baja en Google Sheets
     */
    async deletePersonal(dni, motivo = 'Baja de personal', usuario = null) {
        const currentUser = usuario || localStorage.getItem('userName') || 'Administrador C3';
        const endpoint = `${this.baseUrl}/personal/${encodeURIComponent(dni)}`;
        const res = await fetch(endpoint, {
            method: 'DELETE',
            headers: this.getHeaders({ 'Content-Type': 'application/json', 'x-user-name': currentUser }),
            body: JSON.stringify({ motivo, usuario: currentUser })
        });
        this.checkAuthResponse(res);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Error al eliminar colaborador');
        return json;
    },

    /**
     * Obtiene el historial de auditoría de cambios (Multi-año 2020-2026)
     */
    async getAuditHistory() {
        await this.ensureAuth();
        const endpoint = `${this.baseUrl}/audit-history`;
        const res = await fetch(endpoint, { headers: this.getHeaders() });
        this.checkAuthResponse(res);
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.error || json.message || `Error HTTP ${res.status}`);
        return json.history || [];
    }
};

window.ApiClient = ApiClient;
