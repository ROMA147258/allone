/**
 * CLIENTE HTTP DESACOPLADO CON MANEJO DE TOKENS Y REINTENTOS
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 05 y 07
 */

const API_BASE_URL = (window.location.origin && window.location.origin !== "null" && !window.location.origin.startsWith("file"))
  ? window.location.origin
  : "http://localhost:5120";

class ApiClient {
  static getToken() {
    return sessionStorage.getItem("mcdl_admin_token") || localStorage.getItem("mcdl_admin_token") || "";
  }

  static setToken(token) {
    if (token) {
      sessionStorage.setItem("mcdl_admin_token", token);
    } else {
      sessionStorage.removeItem("mcdl_admin_token");
    }
  }

  static clearToken() {
    sessionStorage.removeItem("mcdl_admin_token");
    localStorage.removeItem("mcdl_admin_token");
  }

  static async request(endpoint, options = {}) {
    const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401) {
          this.clearToken();
        }
        throw new Error(data.error || `Error en la solicitud (Código ${response.status})`);
      }

      return data;
    } catch (err) {
      console.error(`❌ [ApiClient] Error en ${endpoint}:`, err.message);
      throw err;
    }
  }

  static get(endpoint) {
    return this.request(endpoint, { method: "GET" });
  }

  static post(endpoint, body) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(body)
    });
  }

  static put(endpoint, body) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(body)
    });
  }

  static delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }
}

// Compatibilidad modular y para navegadores tradicionales
if (typeof window !== "undefined") {
  window.ApiClient = ApiClient;
}

