/**
 * PANEL ADMINISTRADOR - GESTIÓN Y CONTROL DE RESERVAS
 * Sistema de Reserva de Canchas y Lozas Deportivas
 */

let sb = null;

async function getSupabaseClient() {
  if (sb) return sb;
  try {
    const res = await fetch("/api/config");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cfg = await res.json();
    if (window.supabase && typeof window.supabase.createClient === "function" && cfg.supabaseUrl && cfg.supabaseAnonKey) {
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      return sb;
    }
  } catch (err) {
    console.error("Error al inicializar Supabase en el panel:", err);
  }
  return null;
}

// ==========================================
// 1. PROTEGER PANEL (VERIFICACIÓN DE SESIÓN)
// ==========================================
async function verificarSesionYArrancar() {
  const client = await getSupabaseClient();

  if (sessionStorage.getItem("mcdl_admin_session") !== "true") {
    if (client) {
      try {
        const { data, error } = await client.auth.getSession();
        if (!error && data?.session) {
          sessionStorage.setItem("mcdl_admin_session", "true");
        } else {
          location.href = "login.html";
          return;
        }
      } catch (e) {
        location.href = "login.html";
        return;
      }
    } else {
      location.href = "login.html";
      return;
    }
  }

  cargarReservas();
}

// ==========================================
// 2. ELEMENTOS DEL DOM Y SEGURIDAD ANTI-XSS
// ==========================================
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const lista = document.getElementById("lista");
const filtroFecha = document.getElementById("filtroFecha");
const filtroCancha = document.getElementById("filtroCancha");
const filtroTexto = document.getElementById("filtroTexto");
const btnExportar = document.getElementById("btnExportar");
const btnLimpiar = document.getElementById("btnLimpiar");

let todasLasReservas = [];

if (filtroFecha) filtroFecha.addEventListener("change", cargarReservas);
if (filtroCancha) filtroCancha.addEventListener("change", cargarReservas);
if (filtroTexto) {
  filtroTexto.addEventListener("input", function () {
    const filtrado = this.value.replace(/[<>'"`;()\\/[\]{}]/g, "");
    if (this.value !== filtrado) {
      this.value = filtrado;
    }
    filtrarLocal();
  });
}
if (btnExportar) btnExportar.addEventListener("click", exportarCSV);
if (btnLimpiar) btnLimpiar.addEventListener("click", limpiarFiltros);

function limpiarFiltros() {
  if (filtroFecha) filtroFecha.value = "";
  if (filtroCancha) filtroCancha.value = "";
  if (filtroTexto) filtroTexto.value = "";
  cargarReservas();
}

// ==========================================
// 3. HELPERS CSV BLINDADOS (Anti Formula Injection)
// ==========================================
function csvEscape(value) {
  if (value === null || value === undefined) return "";
  let s = String(value).trim();
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function descargarArchivo(nombre, contenido, mime = "text/csv;charset=utf-8;") {
  const blob = new Blob(["\uFEFF" + contenido], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function nombreCSV() {
  const f = filtroFecha?.value || "todas-fechas";
  const c = (filtroCancha?.value || "todas-canchas")
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]/g, "")
    .toLowerCase();
  return `reservas-deportivas_${f}_${c}.csv`;
}

// ==========================================
// 4. CARGAR RESERVAS DESDE BASE DE DATOS
// ==========================================
async function cargarReservas() {
  const client = await getSupabaseClient();
  if (!lista || !client) return;

  lista.innerHTML = `
    <div style="padding:36px;text-align:center;color:#64748b;">
      <p style="font-weight:600;">⏳ Sincronizando registros en vivo con la base de datos...</p>
    </div>
  `;

  let query = client.from("reservas").select("*").order("fecha", { ascending: false });

  if (filtroFecha && filtroFecha.value) {
    query = query.eq("fecha", filtroFecha.value);
  }

  if (filtroCancha && filtroCancha.value) {
    query = query.eq("cancha", filtroCancha.value);
  }

  const { data, error } = await query;

  if (error) {
    lista.innerHTML = `
      <div style="padding:20px;color:#dc2626;background:#fee2e2;border-radius:10px;text-align:center;">
        ❌ Inconveniente de conexión con la base de datos de reservas.
      </div>
    `;
    console.error(error);
    return;
  }

  todasLasReservas = data || [];
  actualizarMetricas(todasLasReservas);
  filtrarLocal();
}

function filtrarLocal() {
  const termino = filtroTexto ? filtroTexto.value.trim().toLowerCase() : "";
  let data = todasLasReservas;

  if (termino) {
    data = data.filter((r) => {
      const nombre = (r.nombre || "").toLowerCase();
      const dni = (r.dni || "").toLowerCase();
      const email = (r.email || "").toLowerCase();
      const celular = (r.celular || "").toLowerCase();
      return (
        nombre.includes(termino) ||
        dni.includes(termino) ||
        email.includes(termino) ||
        celular.includes(termino)
      );
    });
  }

  renderTabla(data);
}

function renderTabla(data) {
  if (!data || data.length === 0) {
    lista.innerHTML = `
      <div style="padding:40px 20px;text-align:center;color:#64748b;">
        <span style="font-size:36px;display:block;margin-bottom:8px;">📅</span>
        <p style="font-weight:700;color:#0b3c5d;font-size:15px;">No se encontraron registros</p>
        <p style="font-size:13px;margin-top:4px;">No hay reservas que coincidan con los filtros aplicados.</p>
      </div>
    `;
    return;
  }

  let html = `
  <div class="admin-table-wrapper">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Fecha</th>
          <th>Instalación</th>
          <th>Horario</th>
          <th>Titular</th>
          <th>DNI / Contacto</th>
          <th>Monto</th>
          <th>Estado</th>
          <th style="text-align:center">Acciones</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.forEach((r) => {
    const estado = (r.estado || "PENDIENTE").toUpperCase();
    let badgeClass = "badge-pendiente";
    if (estado === "PAGADO") badgeClass = "badge-pagado";
    else if (estado === "HOLD") badgeClass = "badge-hold";

    const isGrass = (r.cancha || "").toLowerCase().includes("grass");
    const canchaTagClass = isGrass ? "grass" : "losa";
    const canchaTagText = isGrass ? "Grass" : "Losa";

    const safeId = encodeURIComponent(String(r.id || ""));
    const safeFecha = escapeHtml(r.fecha || "-");
    const safeCancha = escapeHtml(r.cancha || "-");
    const safeHora = escapeHtml(r.hora || "-");
    const safeNombre = escapeHtml(r.nombre || "-");
    const safeDni = escapeHtml(r.dni || "");
    const safeCelular = escapeHtml(r.celular || "");
    const safeEmail = escapeHtml(r.email || "");
    const safePrecio = escapeHtml(String(r.precio ?? "0"));
    const safeEstado = escapeHtml(estado);

    html += `
      <tr>
        <td>
          <div style="font-weight:700;color:var(--texto);font-family:var(--f-mono);font-size:12.5px;">📅 ${safeFecha}</div>
        </td>
        <td>
          <div style="font-weight:600;font-family:var(--f-display);font-size:14.5px;letter-spacing:0.02em;">${safeCancha}</div>
          <span class="cancha-tag ${canchaTagClass}" style="font-size:9.5px;padding:1px 6px;">${canchaTagText}</span>
        </td>
        <td>
          <span style="font-weight:700;background:rgba(245, 175, 49, 0.12);color:var(--verde);border:1px solid rgba(245, 175, 49, 0.25);padding:3px 8px;border-radius:4px;font-size:12px;font-family:var(--f-mono);">
            ${safeHora}
          </span>
        </td>
        <td>
          <strong style="color:var(--texto);">${safeNombre}</strong>
        </td>
        <td>
          <div style="font-size:12px;color:var(--suave);line-height:1.4;">
            ${safeDni ? `<b>DNI:</b> <span style="font-family:var(--f-mono);">${safeDni}</span><br>` : ""}
            ${safeCelular ? `📞 <a href="tel:${safeCelular}" style="color:var(--verde);text-decoration:none;font-family:var(--f-mono);">${safeCelular}</a><br>` : ""}
            ${safeEmail ? `✉️ <a href="mailto:${safeEmail}" style="color:var(--suave);text-decoration:none;">${safeEmail}</a>` : ""}
          </div>
        </td>
        <td>
          <strong style="color:var(--verde);font-family:var(--f-mono);font-size:14px;">S/ ${safePrecio}.00</strong>
        </td>
        <td>
          <span class="badge ${badgeClass}">${safeEstado}</span>
        </td>
        <td style="text-align:center;white-space:nowrap;">
          ${
            estado !== "PAGADO"
              ? `<button class="action-btn action-btn-pay" title="Confirmar abono y marcar como Pagado" onclick="marcarPagado('${safeId}')">💰 Cobrar</button>`
              : ""
          }
          <button class="action-btn action-btn-delete" title="Eliminar registro" onclick="eliminar('${safeId}')">🗑️ Eliminar</button>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  </div>
  `;

  lista.innerHTML = html;
}

// ==========================================
// 5. ACTUALIZAR FICHAS DE MÉTRICAS (KPIs)
// ==========================================
function actualizarMetricas(reservas) {
  const kpiTotal = document.getElementById("kpiTotal");
  const kpiPagadas = document.getElementById("kpiPagadas");
  const kpiPendientes = document.getElementById("kpiPendientes");
  const kpiRecaudacion = document.getElementById("kpiRecaudacion");

  const total = reservas.length;
  const pagadas = reservas.filter((r) => (r.estado || "").toUpperCase() === "PAGADO");
  const pendientes = reservas.filter((r) => (r.estado || "").toUpperCase() !== "PAGADO");
  const montoTotal = pagadas.reduce((sum, r) => sum + (parseFloat(r.precio) || 0), 0);

  if (kpiTotal) kpiTotal.innerText = total;
  if (kpiPagadas) kpiPagadas.innerText = pagadas.length;
  if (kpiPendientes) kpiPendientes.innerText = pendientes.length;
  if (kpiRecaudacion) kpiRecaudacion.innerText = `S/ ${montoTotal.toFixed(2)}`;
}

// ==========================================
// 6. EXPORTAR HISTORIAL CSV
// ==========================================
async function exportarCSV() {
  const client = await getSupabaseClient();
  if (!btnExportar || !client) return;

  btnExportar.disabled = true;
  const originalHtml = btnExportar.innerHTML;
  btnExportar.innerHTML = "⏳ Generando...";

  try {
    let query = client
      .from("reservas")
      .select("id,fecha,cancha,tipo,hora,dni,nombre,email,celular,precio,estado,created_at")
      .order("fecha", { ascending: false });

    if (filtroFecha && filtroFecha.value) query = query.eq("fecha", filtroFecha.value);
    if (filtroCancha && filtroCancha.value) query = query.eq("cancha", filtroCancha.value);

    const { data, error } = await query;

    if (error) {
      console.error(error);
      alert("❌ Inconveniente al exportar historial CSV.");
      return;
    }

    if (!data || data.length === 0) {
      alert("⚠️ No hay reservas registradas para exportar.");
      return;
    }

    const headers = [
      "id",
      "fecha",
      "cancha",
      "tipo",
      "hora",
      "dni",
      "nombre",
      "email",
      "celular",
      "precio",
      "estado",
      "created_at"
    ];

    let csv = headers.join(",") + "\r\n";

    for (const r of data) {
      const row = headers.map((h) => csvEscape(r[h]));
      csv += row.join(",") + "\r\n";
    }

    descargarArchivo(nombreCSV(), csv);
  } finally {
    btnExportar.disabled = false;
    btnExportar.innerHTML = originalHtml;
  }
}

// ==========================================
// 7. ACCIONES (MARCAR PAGADO / ELIMINAR)
// ==========================================
window.marcarPagado = async function (id) {
  if (!confirm("¿Desea confirmar y marcar esta reserva como PAGADA?")) return;

  const client = await getSupabaseClient();
  if (!client) return;

  const { error } = await client.from("reservas").update({ estado: "PAGADO" }).eq("id", id);
  if (error) {
    console.error(error);
    alert("❌ No se pudo actualizar el estado de la reserva.");
    return;
  }

  cargarReservas();
};

window.eliminar = async function (id) {
  if (!confirm("¿Está seguro de eliminar esta reserva? Esta acción no se puede deshacer.")) return;

  const client = await getSupabaseClient();
  if (!client) return;

  const { error } = await client.from("reservas").delete().eq("id", id);
  if (error) {
    console.error(error);
    alert("❌ No se pudo eliminar la reserva.");
    return;
  }

  cargarReservas();
};

// ==========================================
// 8. CERRAR SESIÓN
// ==========================================
window.logout = async function () {
  sessionStorage.removeItem("mcdl_admin_session");
  sessionStorage.removeItem("mcdl_admin_user");
  const client = await getSupabaseClient();
  if (client) {
    try {
      await client.auth.signOut();
    } catch (e) {
      console.warn("Cierre de sesión Supabase:", e);
    }
  }
  location.href = "login.html";
};

// ==========================================
// 9. ARRANQUE INICIAL
// ==========================================
verificarSesionYArrancar();
