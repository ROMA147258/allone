/**
 * GESTOR DE TEMA (MODO DÍA / MODO NOCHE) Y ACCESO ADMINISTRATIVO
 * Sistema de Reserva de Canchas y Lozas Deportivas
 */

(function () {
  "use strict";

  // ==========================================
  // 1. GESTIÓN DEL TEMA (COLORES OFICIALES POR DEFECTO: DEEP NAVY Y DORADO)
  // ==========================================
  const THEME_KEY = "mcdl_theme";
  // Colores oficiales por defecto (Deep Navy #04213c, Paneles #072e51, Acento #f5af31)
  const DEFAULT_THEME = "dark";

  function obtenerTemaActual() {
    return localStorage.getItem(THEME_KEY) || DEFAULT_THEME;
  }

  function aplicarTema(tema) {
    document.documentElement.setAttribute("data-theme", tema);
    localStorage.setItem(THEME_KEY, tema);
    actualizarBotonesTema(tema);
  }

  function actualizarBotonesTema(tema) {
    const btns = document.querySelectorAll(".btn-theme-toggle");
    btns.forEach((btn) => {
      const icon = btn.querySelector(".theme-icon");
      const text = btn.querySelector(".theme-text");
      if (tema === "light") {
        if (icon) icon.textContent = "🌙";
        if (text) text.textContent = "Modo Noche";
        btn.setAttribute("title", "Cambiar a Colores Oficiales (Modo Noche)");
        btn.setAttribute("aria-label", "Activar Colores Oficiales (Modo Noche)");
      } else {
        if (icon) icon.textContent = "☀️";
        if (text) text.textContent = "Modo Día";
        btn.setAttribute("title", "Cambiar a Modo Día");
        btn.setAttribute("aria-label", "Activar Modo Día");
      }
    });
  }

  window.toggleTheme = function () {
    const actual = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const nuevo = actual === "dark" ? "light" : "dark";
    aplicarTema(nuevo);
  };

  // Aplicar inmediatamente para evitar cualquier FOUC
  aplicarTema(obtenerTemaActual());

  // ==========================================
  // 2. ACCESO ADMINISTRATIVO SECRETO (/admin)
  // ==========================================
  const ADMIN_REVEALED_KEY = "mcdl_admin_revealed";

  function revelarAccesoAdministrativo(conAviso) {
    sessionStorage.setItem(ADMIN_REVEALED_KEY, "true");
    const elementos = document.querySelectorAll(".admin-secret-access");
    if (!elementos.length) return;

    elementos.forEach((el) => {
      el.classList.add("is-visible");
      if (el.style.display === "none") {
        el.style.display = "";
      }
    });

    if (conAviso) {
      mostrarNotificacionAdmin();
      // Resaltar visualmente el botón en la barra
      const btnNav = document.getElementById("btnAdminAccess");
      if (btnNav) {
        btnNav.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }

  function mostrarNotificacionAdmin() {
    if (document.getElementById("mcdl-admin-toast")) return;
    const toast = document.createElement("div");
    toast.id = "mcdl-admin-toast";
    toast.className = "admin-toast-banner";
    toast.setAttribute("role", "alert");
    toast.innerHTML = `
      <div style="font-size:22px;line-height:1;">🔓</div>
      <div style="flex:1;">
        <strong style="display:block;font-size:13px;color:var(--verde);font-weight:700;">Acceso Administrativo Habilitado</strong>
        <span style="font-size:12px;color:var(--suave);">El botón de acceso administrativo ahora es visible.</span>
      </div>
      <a href="login.html" class="nav-link" style="padding:5px 12px;font-size:12px;font-weight:600;white-space:nowrap;">Ingresar</a>
      <button type="button" onclick="this.closest('#mcdl-admin-toast').remove()" style="background:none;border:none;color:var(--suave);font-size:18px;line-height:1;cursor:pointer;padding:2px 6px;" aria-label="Cerrar notificación">✕</button>
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      if (toast && toast.parentElement) {
        toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
        toast.style.opacity = "0";
        toast.style.transform = "translateY(20px)";
        setTimeout(() => toast.remove(), 400);
      }
    }, 6000);
  }

  // Comprobar parámetros de URL o sesión existente
  function verificarEstadoAdmin() {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();

    const urlPideAdmin = params.has("admin") || hash.includes("admin") || pathname.endsWith("/admin");
    const sesionActiva = sessionStorage.getItem("mcdl_admin_session") === "true";
    const yaRevelado = sessionStorage.getItem(ADMIN_REVEALED_KEY) === "true";

    if (urlPideAdmin || sesionActiva || yaRevelado) {
      // Mostrar con aviso solo si llegó explícitamente por URL y no estaba ya revelado
      revelarAccesoAdministrativo(urlPideAdmin && !yaRevelado);
    }
  }

  // Detección de escritura en teclado (/admin)
  let bufferTeclas = "";
  window.addEventListener("keydown", function (e) {
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select" || (target && target.isContentEditable)) {
      return;
    }

    if (e.key && e.key.length === 1) {
      bufferTeclas = (bufferTeclas + e.key.toLowerCase()).slice(-10);
      if (bufferTeclas.endsWith("/admin") || bufferTeclas.endsWith("admin")) {
        revelarAccesoAdministrativo(true);
      }
    }
  });

  // Detección de cambio en el hash del navegador (ej: #admin)
  window.addEventListener("hashchange", function () {
    if (window.location.hash.toLowerCase().includes("admin")) {
      revelarAccesoAdministrativo(true);
    }
  });

  // Inicialización de escuchadores DOM
  function inicializar() {
    actualizarBotonesTema(obtenerTemaActual());
    verificarEstadoAdmin();

    const btnsToggle = document.querySelectorAll(".btn-theme-toggle");
    btnsToggle.forEach((btn) => {
      btn.onclick = window.toggleTheme;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
  } else {
    inicializar();
  }
})();

