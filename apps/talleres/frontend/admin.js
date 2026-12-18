/**
 * PANEL MODO ADMIN - TALLERES GOBERNA
 * Gestión y Visualización de Personas Registradas
 * Modo Día con Azul Institucional & Modo Oscuro Dinámico
 */

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/PON_EL_ID_DE_TU_SCRIPT/exec";
let allRegistrations = [];
let allTalleres = [];
let selectedTallerFilter = null;
let chartInstances = {};

// ========================================================
// 1. GESTIÓN DEL TEMA: MODO DÍA (AZUL GOBERNA-TECH) / OSCURO
// ========================================================
function initTheme() {
  const savedTheme = localStorage.getItem("mcdl_theme") || "light";
  applyTheme(savedTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("mcdl_theme", theme);

  const icon = document.getElementById("theme-icon");
  const label = document.getElementById("theme-label");

  if (theme === "dark") {
    if (icon) icon.className = "fas fa-sun";
    if (label) label.textContent = "Modo Día";
  } else {
    if (icon) icon.className = "fas fa-moon";
    if (label) label.textContent = "Modo Oscuro";
  }

  // Si los gráficos están visibles, re-renderizar con los nuevos colores de tema
  const chartSection = document.getElementById("charts-section");
  if (chartSection && chartSection.classList.contains("visible")) {
    renderCharts(allRegistrations);
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(newTheme);
}

// ========================================================
// 2. INICIALIZACIÓN Y EVENTOS
// ========================================================
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  setupFilterEvents();
  fetchAdminData();
});

function setupFilterEvents() {
  const searchInput = document.getElementById("filter-search");
  const modalidadSelect = document.getElementById("filter-modalidad");
  const estadoSelect = document.getElementById("filter-estado");
  const repoSearchInput = document.getElementById("repo-search");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderTable(getFilteredInscripciones());
    });
  }

  if (modalidadSelect) {
    modalidadSelect.addEventListener("change", () => {
      renderTable(getFilteredInscripciones());
    });
  }

  if (estadoSelect) {
    estadoSelect.addEventListener("change", () => {
      renderTable(getFilteredInscripciones());
    });
  }

  if (repoSearchInput) {
    repoSearchInput.addEventListener("input", (e) => {
      const term = e.target.value.toLowerCase().trim();
      const filtered = allTalleres.filter(
        (t) =>
          (t.name || "").toLowerCase().includes(term) ||
          (t.schedule || "").toLowerCase().includes(term) ||
          (t.ageLabel || "").toLowerCase().includes(term)
      );
      renderTalleresRepo(filtered);
    });
  }
}

// ========================================================
// 3. OBTENCIÓN DE DATOS (API LOCAL / FALLBACKS)
// ========================================================
async function fetchAdminData() {
  const tableBody = document.getElementById("alumnos-table-body");
  const repoList = document.getElementById("talleres-repo-list");
  const refreshIcon = document.getElementById("refresh-icon");

  if (refreshIcon) refreshIcon.classList.add("fa-spin");

  if (tableBody) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 2.5rem;">
          <i class="fas fa-spinner fa-spin" style="color: var(--blue-accent); margin-right: 8px;"></i>
          Sincronizando personas registradas con el servidor...
        </td>
      </tr>
    `;
  }

  try {
    // 1. Cargar talleres desde repositorio
    try {
      const resTalleres = await ApiClient.get("/api/talleres");
      if (resTalleres && resTalleres.success && Array.isArray(resTalleres.data)) {
        allTalleres = resTalleres.data;
      }
    } catch (err) {
      console.warn("Aviso: No se pudo conectar al repositorio de talleres:", err.message);
    }

    // 2. Cargar inscripciones desde backend
    let inscripciones = [];
    try {
      const apiRes = await ApiClient.get("/api/talleres/admin/inscripciones");
      if (apiRes && apiRes.success && Array.isArray(apiRes.data)) {
        inscripciones = apiRes.data;
      }
    } catch (e) {
      console.warn("API local no disponible, intentando Google Sheets:", e.message);
    }

    // Fallback secundario a Google Sheets si la base local está vacía
    if (inscripciones.length === 0) {
      try {
        const response = await fetch(GOOGLE_SCRIPT_URL + "?action=read");
        const sheetData = await response.json();
        if (Array.isArray(sheetData) && sheetData.length > 0) {
          inscripciones = sheetData;
        }
      } catch (sheetErr) {
        console.warn("Google Sheets offline:", sheetErr.message);
      }
    }

    allRegistrations = Array.isArray(inscripciones) ? inscripciones : [];

    // 3. Actualizar interfaz de usuario
    updateStats(allRegistrations, allTalleres);
    renderTable(getFilteredInscripciones());
    renderTalleresRepo(allTalleres);

    if (document.getElementById("charts-section").classList.contains("visible")) {
      renderCharts(allRegistrations);
    }
  } catch (error) {
    console.error("Error al cargar datos del administrador:", error);
    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; color:#dc2626; padding: 2.5rem;">
            <i class="fas fa-triangle-exclamation" style="margin-right: 8px;"></i>
            Error al consultar los registros. Por favor intente nuevamente.
          </td>
        </tr>
      `;
    }
  } finally {
    if (refreshIcon) {
      setTimeout(() => refreshIcon.classList.remove("fa-spin"), 400);
    }
  }
}

// ========================================================
// 4. FILTRADO Y RENDERIZADO DE TABLA DE ALUMNOS REGISTRADOS
// ========================================================
function getFilteredInscripciones() {
  const searchTerm = (document.getElementById("filter-search")?.value || "").toLowerCase().trim();
  const modalidadFilter = document.getElementById("filter-modalidad")?.value || "all";
  const estadoFilter = document.getElementById("filter-estado")?.value || "all";

  return allRegistrations.filter((r) => {
    // 1. Filtro por taller seleccionado
    if (selectedTallerFilter) {
      const rTaller = (r.taller || "").toLowerCase();
      if (!rTaller.includes(selectedTallerFilter.toLowerCase())) return false;
    }

    // 2. Filtro por modalidad (Adulto vs Menor)
    if (modalidadFilter !== "all") {
      const tipo = (r.tipo || "ADULTO").toUpperCase();
      if (tipo !== modalidadFilter) return false;
    }

    // 3. Filtro por estado de pago
    if (estadoFilter !== "all") {
      const estado = String(r.estado || "").toUpperCase();
      const esPagado = estado.includes("PAGADO") || estado.includes("VALIDADO");
      if (estadoFilter === "PAGADO" && !esPagado) return false;
      if (estadoFilter === "PENDIENTE" && esPagado) return false;
    }

    // 4. Búsqueda por texto (Nombre, DNI, Taller, Teléfono)
    if (searchTerm) {
      const matchName = (r.nombre || "").toLowerCase().includes(searchTerm);
      const matchDNI = (r.dni || "").includes(searchTerm);
      const matchTaller = (r.taller || "").toLowerCase().includes(searchTerm);
      const matchTel = (r.telefono || "").includes(searchTerm);
      return matchName || matchDNI || matchTaller || matchTel;
    }

    return true;
  });
}

function renderTable(data) {
  const tableBody = document.getElementById("alumnos-table-body");
  const badgeTotal = document.getElementById("badge-total-alumnos");
  if (!tableBody) return;

  if (badgeTotal) {
    badgeTotal.textContent = `${data ? data.length : 0} alumnos`;
  }

  tableBody.innerHTML = "";

  if (!data || data.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-placeholder">
            <i class="fas fa-folder-open"></i>
            <h3>No se encontraron personas registradas</h3>
            <p>No existen inscripciones que coincidan con los filtros seleccionados.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  data.forEach((reg, index) => {
    const row = document.createElement("tr");

    // Formatear Fecha
    let fechaStr = "Hoy";
    if (reg.fecha) {
      try {
        const d = new Date(reg.fecha);
        fechaStr = isNaN(d.getTime()) ? String(reg.fecha).substring(0, 10) : d.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });
      } catch {
        fechaStr = String(reg.fecha).substring(0, 10);
      }
    }

    // Badges de Modalidad y Estado
    const tipo = (reg.tipo || "ADULTO").toUpperCase();
    const esMenor = tipo === "MENOR";
    const tipoBadge = esMenor
      ? `<span class="status-badge badge-minor"><i class="fas fa-child"></i> Menor</span>`
      : `<span class="status-badge badge-adult"><i class="fas fa-user"></i> Adulto</span>`;

    const estadoLimpio = String(reg.estado || "REGISTRADO").toUpperCase();
    const esPagado = estadoLimpio.includes("PAGADO") || estadoLimpio.includes("VALIDADO");
    const estadoBadge = esPagado
      ? `<span class="status-badge badge-paid"><i class="fas fa-check-circle"></i> Pagado</span>`
      : `<span class="status-badge badge-pending"><i class="fas fa-clock"></i> Pendiente</span>`;

    const montoVal = parseFloat(reg.monto || 0).toFixed(2);
    const regId = reg.id || `REG-${index}`;

    row.innerHTML = `
      <td style="font-size: 0.82rem; color: var(--text-muted); font-weight: 500;">${fechaStr}</td>
      <td>${tipoBadge}</td>
      <td>
        <strong style="color: var(--text-title); display: block;">${escapeHtml(reg.nombre || "Sin Nombre")}</strong>
        ${esMenor && reg.apoderado ? `<small style="color: var(--text-muted); font-size: 0.75rem;"><i class="fas fa-user-shield"></i> Apoderado: ${escapeHtml(reg.apoderado.nombre || '')}</small>` : ''}
      </td>
      <td style="font-family: var(--f-mono); font-size: 0.86rem; font-weight: 600;">${escapeHtml(reg.dni || "N/A")}</td>
      <td style="max-width: 240px; font-size: 0.83rem; line-height: 1.35;" title="${escapeHtml(reg.taller || '')}">
        <span style="font-weight: 600; color: var(--text-title);">${escapeHtml(reg.taller || "Taller no especificado")}</span>
      </td>
      <td style="font-weight: 700; color: #059669; font-family: var(--f-mono);">S/ ${montoVal}</td>
      <td>${estadoBadge}</td>
      <td>
        <button class="btn-view-detail" onclick="openDetailModal('${regId}')" title="Ver ficha completa del inscrito">
          <i class="fas fa-eye"></i> Detalle
        </button>
      </td>
    `;

    tableBody.appendChild(row);
  });
}

// ========================================================
// 5. RENDERIZADO DEL MONITOR DE CUPOS (PANEL DERECHO)
// ========================================================
function renderTalleresRepo(talleres) {
  const container = document.getElementById("talleres-repo-list");
  const badgeTalleres = document.getElementById("badge-total-talleres");
  if (!container) return;

  if (badgeTalleres) {
    badgeTalleres.textContent = `${talleres ? talleres.length : 0} talleres`;
  }

  container.innerHTML = "";

  if (!talleres || talleres.length === 0) {
    container.innerHTML = `
      <div class="empty-placeholder">
        <i class="fas fa-shapes"></i>
        <h3>Sin talleres en catálogo</h3>
        <p>No se encontraron talleres configurados en el repositorio.</p>
      </div>
    `;
    return;
  }

  talleres.forEach((t) => {
    const card = document.createElement("div");
    card.className = "taller-card-item";

    const capacidad = Number(t.capacity) || 20;
    const inscritos = Number(t.enrolled) || 0;
    const porcentaje = Math.min(100, Math.round((inscritos / capacidad) * 100));
    const disponibles = Math.max(0, capacidad - inscritos);

    let barColor = "var(--blue-primary)";
    let badgeBg = "var(--blue-pill-bg)";
    let badgeColor = "var(--blue-pill-text)";
    let badgeText = `${disponibles} cupos libres`;

    if (disponibles === 0) {
      barColor = "#ef4444";
      badgeBg = "rgba(239, 68, 68, 0.15)";
      badgeColor = "#ef4444";
      badgeText = "Cupos Agotados";
    } else if (disponibles <= 5) {
      barColor = "#f59e0b";
      badgeBg = "rgba(245, 158, 11, 0.15)";
      badgeColor = "#d97706";
      badgeText = `¡Últimos ${disponibles}!`;
    }

    card.innerHTML = `
      <div class="taller-top-line">
        <div>
          <div class="taller-name-txt">${escapeHtml(t.name || "Taller Municipal")}</div>
          <div class="taller-sub-info">
            <span><i class="far fa-clock"></i>${escapeHtml(t.schedule || "Horario por coordinar")}</span>
            <span><i class="fas fa-users"></i>${escapeHtml(t.ageLabel || "Público General")}</span>
          </div>
        </div>
        <span class="status-badge" style="background:${badgeBg}; color:${badgeColor}; font-size: 0.7rem;">
          ${badgeText}
        </span>
      </div>

      <div class="cupos-meter-wrap">
        <div class="cupos-labels">
          <span>Ocupación: ${porcentaje}%</span>
          <span>${inscritos} de ${capacidad} inscritos</span>
        </div>
        <div class="cupos-bar-bg">
          <div class="cupos-bar-fill" style="width: ${porcentaje}%; background: ${barColor};"></div>
        </div>
      </div>

      <div class="taller-card-actions">
        <button class="btn-filter-alumnos" onclick="filterByTallerName('${escapeJsString(t.name || '')}')" title="Filtrar inscritos en este taller">
          <i class="fas fa-filter" style="margin-right: 4px;"></i> Ver Alumnos (${inscritos})
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

// ========================================================
// 6. FILTRO CRUZADO: TALLER -> TABLA DE ALUMNOS
// ========================================================
function filterByTallerName(tallerName) {
  selectedTallerFilter = tallerName;
  const tag = document.getElementById("active-taller-tag");
  const tagName = document.getElementById("active-taller-name");

  if (tag && tagName) {
    tag.style.display = "inline-flex";
    tagName.textContent = `Filtro: ${tallerName.substring(0, 24)}${tallerName.length > 24 ? '...' : ''}`;
  }

  renderTable(getFilteredInscripciones());

  const tablePanel = document.querySelector(".table-panel");
  if (tablePanel) {
    tablePanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function clearTallerFilter() {
  selectedTallerFilter = null;
  const tag = document.getElementById("active-taller-tag");
  if (tag) tag.style.display = "none";
  renderTable(getFilteredInscripciones());
}

// ========================================================
// 7. ACTUALIZACIÓN DE LAS 5 MÉTRICAS BENTO
// ========================================================
function updateStats(inscripciones, talleres) {
  const totalInscritos = inscripciones.length;
  const montoTotal = inscripciones.reduce((acc, r) => acc + parseFloat(r.monto || 0), 0);
  const totalTalleres = talleres.length;

  const adultosCount = inscripciones.filter((r) => (r.tipo || "").toUpperCase() === "ADULTO").length;
  const menoresCount = inscripciones.filter((r) => (r.tipo || "").toUpperCase() === "MENOR").length;

  const totalCapacidad = talleres.reduce((acc, t) => acc + (Number(t.capacity) || 0), 0);
  const totalEnrolled = talleres.reduce((acc, t) => acc + (Number(t.enrolled) || 0), 0);

  const ocupacionPct = totalCapacidad > 0
    ? Math.round((Math.max(totalEnrolled, totalInscritos) / totalCapacidad) * 100)
    : 0;

  const elRecaudacion = document.getElementById("stat-recaudacion");
  const elTotal = document.getElementById("stat-total-inscritos");
  const elTalleres = document.getElementById("stat-total-talleres");
  const elAdultosMenores = document.getElementById("stat-adultos-menores");
  const elOcupacionPct = document.getElementById("stat-ocupacion-pct");
  const elOcupacionBar = document.getElementById("stat-ocupacion-bar");

  if (elRecaudacion) elRecaudacion.textContent = "S/ " + montoTotal.toFixed(2);
  if (elTotal) elTotal.textContent = totalInscritos;
  if (elTalleres) elTalleres.textContent = totalTalleres;
  if (elAdultosMenores) elAdultosMenores.textContent = `${adultosCount} Ad. / ${menoresCount} Men.`;
  if (elOcupacionPct) elOcupacionPct.textContent = `${ocupacionPct}%`;
  if (elOcupacionBar) elOcupacionBar.style.width = `${Math.min(100, ocupacionPct)}%`;
}

// ========================================================
// 8. MODAL DE DETALLE COMPLETO DEL ALUMNO
// ========================================================
function openDetailModal(regId) {
  const modal = document.getElementById("modal-detalle");
  const content = document.getElementById("modal-detalle-content");
  if (!modal || !content) return;

  const reg = allRegistrations.find((r, idx) => (r.id === regId || `REG-${idx}` === regId));
  if (!reg) return;

  const esMenor = (reg.tipo || "").toUpperCase() === "MENOR";
  const fechaCompleta = reg.fecha ? new Date(reg.fecha).toLocaleString("es-PE") : "Fecha no registrada";

  content.innerHTML = `
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-barcode"></i> Código de Registro</span>
      <span class="detail-value" style="font-family: var(--f-mono); color: var(--blue-primary);">${escapeHtml(reg.id || 'N/A')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-calendar-day"></i> Fecha de Inscripción</span>
      <span class="detail-value">${escapeHtml(fechaCompleta)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-user"></i> Estudiante / Titular</span>
      <span class="detail-value" style="font-size: 1rem; color: var(--blue-primary);">${escapeHtml(reg.nombre || 'N/A')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-id-card"></i> DNI del Estudiante</span>
      <span class="detail-value" style="font-family: var(--f-mono);">${escapeHtml(reg.dni || 'N/A')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-layer-group"></i> Modalidad</span>
      <span class="detail-value">${esMenor ? 'Menor de Edad' : 'Adulto (Mayor de 18)'}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-phone"></i> Teléfono de Contacto</span>
      <span class="detail-value">${escapeHtml(reg.telefono || 'No registrado')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-envelope"></i> Correo Electrónico</span>
      <span class="detail-value">${escapeHtml(reg.email || 'No registrado')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label"><i class="fas fa-th-large"></i> Taller / Disciplina</span>
      <span class="detail-value">${escapeHtml(reg.taller || 'No especificado')}</span>
    </div>
    ${esMenor && reg.apoderado ? `
      <div style="background: var(--blue-light); border: 1px solid var(--blue-light-border); border-radius: 10px; padding: 0.85rem; margin-top: 0.4rem;">
        <div style="font-weight: 700; font-size: 0.85rem; color: var(--blue-primary); margin-bottom: 0.35rem;">
          <i class="fas fa-user-shield"></i> Datos del Apoderado Legal
        </div>
        <div style="font-size: 0.82rem; color: var(--text-main);">
          <div><strong>Nombre:</strong> ${escapeHtml(reg.apoderado.nombre || 'N/A')}</div>
          <div><strong>DNI:</strong> ${escapeHtml(reg.apoderado.dni || 'N/A')}</div>
          <div><strong>Teléfono:</strong> ${escapeHtml(reg.apoderado.telefono || 'N/A')}</div>
        </div>
      </div>
    ` : ''}
    <div class="detail-row" style="margin-top: 0.5rem;">
      <span class="detail-label"><i class="fas fa-money-bill-wave"></i> Monto Abonado</span>
      <span class="detail-value" style="color: #059669; font-size: 1.15rem; font-family: var(--f-mono);">S/ ${parseFloat(reg.monto || 0).toFixed(2)}</span>
    </div>
    <div class="detail-row" style="border-bottom: none;">
      <span class="detail-label"><i class="fas fa-shield-alt"></i> Estado de Pago</span>
      <span class="detail-value" style="color: ${String(reg.estado || '').toUpperCase().includes('PAGADO') ? '#059669' : '#d97706'};">
        ${escapeHtml(reg.estado || 'REGISTRADO')}
      </span>
    </div>
  `;

  modal.classList.add("active");
}

function closeDetailModal() {
  const modal = document.getElementById("modal-detalle");
  if (modal) modal.classList.remove("active");
}

function closeModalOnBackdrop(event) {
  if (event.target.id === "modal-detalle") {
    closeDetailModal();
  }
}

// ========================================================
// 9. EXPORTACIÓN PROFESIONAL A CSV / EXCEL (BLINDADA CONTRA FORMULA INJECTION)
// ========================================================
function sanitizeCsvValue(val) {
  if (val === null || val === undefined) return '""';
  let s = String(val).trim();
  // Mitigación de Formula Injection (OWASP CSV Injection)
  if (/^[=\+\-@]/.test(s)) {
    s = "'" + s;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function exportToCSV() {
  const data = getFilteredInscripciones();
  if (!data || data.length === 0) {
    alert("No hay registros disponibles para exportar con los filtros actuales.");
    return;
  }

  const headers = ["ID Registro", "Fecha", "Modalidad", "Estudiante", "DNI", "Telefono", "Email", "Taller", "Monto (S/)", "Estado", "Apoderado", "DNI Apoderado"];
  const rows = data.map((r) => [
    sanitizeCsvValue(r.id || ''),
    sanitizeCsvValue(r.fecha ? String(r.fecha).substring(0, 19).replace('T', ' ') : ''),
    sanitizeCsvValue(r.tipo || 'ADULTO'),
    sanitizeCsvValue(r.nombre || ''),
    sanitizeCsvValue(r.dni || ''),
    sanitizeCsvValue(r.telefono || ''),
    sanitizeCsvValue(r.email || ''),
    sanitizeCsvValue(r.taller || ''),
    sanitizeCsvValue(parseFloat(r.monto || 0).toFixed(2)),
    sanitizeCsvValue(r.estado || 'REGISTRADO'),
    sanitizeCsvValue(r.apoderado ? r.apoderado.nombre || '' : ''),
    sanitizeCsvValue(r.apoderado ? r.apoderado.dni || '' : '')
  ]);

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Inscritos_Goberna_ModoAdmin_${new Date().toISOString().substring(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ========================================================
// 10. GRÁFICAS ANALÍTICAS (CHART.JS) CON TEMA AZUL & OSCURO
// ========================================================
function destroyCharts() {
  Object.values(chartInstances).forEach((c) => c && c.destroy());
  chartInstances = {};
}

function toggleCharts() {
  const section = document.getElementById("charts-section");
  if (!section) return;

  if (section.classList.contains("visible")) {
    section.classList.remove("visible");
    destroyCharts();
  } else {
    section.classList.add("visible");
    renderCharts(allRegistrations);
  }
}

function renderCharts(data) {
  destroyCharts();
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";

  // Colores dinámicos según el modo Goberna-Tech
  const textColor = isDark ? "#ffffff" : "#04213c";
  const gridColor = isDark ? "rgba(180, 194, 209, 0.15)" : "rgba(4, 33, 60, 0.08)";
  
  // Paleta Goberna-Tech para gráficos
  const GOBERNA_PALETTE = isDark
    ? ["#f5af31", "#38bdf8", "#b4c2d1", "#60a5fa", "#34d399", "#a78bfa", "#fbbf24", "#f87171"]
    : ["#04213c", "#072e51", "#f5af31", "#0284c7", "#059669", "#d97706", "#7c3aed", "#576f86"];

  // 1. Inscritos por Taller
  const tallerCount = {};
  data.forEach((r) => {
    const taller = (r.taller || "Sin Taller").split("|")[0].trim().substring(0, 24);
    tallerCount[taller] = (tallerCount[taller] || 0) + 1;
  });

  const ctx1 = document.getElementById("chart-talleres")?.getContext("2d");
  if (ctx1) {
    chartInstances.taller = new Chart(ctx1, {
      type: "bar",
      data: {
        labels: Object.keys(tallerCount).length ? Object.keys(tallerCount) : ["Sin datos"],
        datasets: [{
          label: "Inscritos",
          data: Object.keys(tallerCount).length ? Object.values(tallerCount) : [0],
          backgroundColor: GOBERNA_PALETTE,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } }
        }
      }
    });
  }

  // 2. Adultos vs Menores (Doughnut)
  const adultos = data.filter((r) => (r.tipo || "").toUpperCase() === "ADULTO").length;
  const menores = data.filter((r) => (r.tipo || "").toUpperCase() === "MENOR").length;
  const ctx2 = document.getElementById("chart-categorias")?.getContext("2d");
  if (ctx2) {
    chartInstances.tipo = new Chart(ctx2, {
      type: "doughnut",
      data: {
        labels: ["Adultos", "Menores de Edad"],
        datasets: [{
          data: [adultos || 0, menores || 0],
          backgroundColor: isDark ? ["#b4c2d1", "#f5af31"] : ["#04213c", "#f5af31"],
          borderColor: isDark ? "#072e51" : "#ffffff",
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: textColor, font: { family: "IBM Plex Sans" } }
          }
        }
      }
    });
  }

  // 3. Recaudación por Taller
  const tallerMonto = {};
  data.forEach((r) => {
    const taller = (r.taller || "Sin Taller").split("|")[0].trim().substring(0, 24);
    tallerMonto[taller] = (tallerMonto[taller] || 0) + parseFloat(r.monto || 0);
  });

  const ctx3 = document.getElementById("chart-recaudacion")?.getContext("2d");
  if (ctx3) {
    chartInstances.monto = new Chart(ctx3, {
      type: "bar",
      data: {
        labels: Object.keys(tallerMonto).length ? Object.keys(tallerMonto) : ["Sin datos"],
        datasets: [{
          label: "Monto (S/)",
          data: Object.keys(tallerMonto).length ? Object.values(tallerMonto) : [0],
          backgroundColor: isDark ? "rgba(245, 175, 49, 0.85)" : "rgba(4, 33, 60, 0.85)",
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { display: false } }
        }
      }
    });
  }
}

// ========================================================
// 11. UTILIDADES DE ESCAPADO SEGURO (PREVENCIÓN XSS)
// ========================================================
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeJsString(str) {
  if (!str) return "";
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}
