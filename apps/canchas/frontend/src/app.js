/**
 * CONTROLADOR PRINCIPAL - RESERVA DE CANCHAS
 * Sistema de Reserva de Canchas y Lozas Deportivas
 * Carga Instantánea (0ms) con Caché en Memoria y Sincronización Asíncrona
 */

// ==========================================
// 1. CONFIGURACIÓN DINÁMICA (Sin claves quemadas)
// ==========================================
const PAGOS_URL = window.location.origin.includes("http") ? window.location.origin : "http://localhost:3000";

let sbClientPromise = null;

async function getSupabaseClient() {
  if (window.sbInstance) return window.sbInstance;
  if (!sbClientPromise) {
    sbClientPromise = (async () => {
      try {
        const res = await fetch(`${PAGOS_URL}/api/config`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const cfg = await res.json();
        if (window.supabase && typeof window.supabase.createClient === "function" && cfg.supabaseUrl && cfg.supabaseAnonKey) {
          window.sbInstance = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
          return window.sbInstance;
        }
      } catch (err) {
        console.warn("No se pudo inicializar Supabase dinámicamente:", err.message);
      }
      return null;
    })();
  }
  return sbClientPromise;
}

// Caché en RAM para respuestas instantáneas al cambiar de fecha
const reservasCache = new Map();

// ==========================================
// 2. VARIABLES DE ESTADO INICIAL
// ==========================================
let cancha = "Grass Sintético Los Camarones";
let tipo = "grass";
let hora = "";
let precio = 40;
let isSubmitting = false;

// ==========================================
// 3. ELEMENTOS DEL DOM
// ==========================================
const fechaInput = document.getElementById("fecha");
const horariosCont = document.getElementById("horarios");
const resultadoDiv = document.getElementById("resultado");
const formEl = document.getElementById("form");
const btnSubmit = formEl ? formEl.querySelector('button[type="submit"]') : null;

// ==========================================
// 4. INICIALIZACIÓN DE FECHA
// ==========================================
function inicializarFecha() {
  if (!fechaInput) return;
  const hoy = new Date();
  const year = hoy.getFullYear();
  const month = String(hoy.getMonth() + 1).padStart(2, '0');
  const day = String(hoy.getDate()).padStart(2, '0');
  const fechaHoyStr = `${year}-${month}-${day}`;

  fechaInput.min = fechaHoyStr;
  if (!fechaInput.value) {
    fechaInput.value = fechaHoyStr;
  }

  // Carga instantánea al cambiar de fecha
  fechaInput.addEventListener("input", () => {
    hora = "";
    generarHorariosInstantaneo();
  });

  fechaInput.addEventListener("change", () => {
    hora = "";
    generarHorariosInstantaneo();
  });
}

// ==========================================
// 5. SELECCIÓN DE CANCHA Y MAPA
// ==========================================
window.seleccionarCancha = function (el, nombre) {
  document.querySelectorAll(".cancha-card").forEach((c) => c.classList.remove("active"));
  if (el) el.classList.add("active");

  cancha = nombre;
  tipo = nombre.toLowerCase().includes("grass") ? "grass" : "losa";
  hora = "";

  actualizarMapa(nombre);
  generarHorariosInstantaneo();
};

function actualizarMapa(nombre) {
  const mapaIframe = document.getElementById("mapa-iframe");
  if (!mapaIframe) return;

  let query = "Carmen de la Legua Reynoso, Callao, Perú";
  if (nombre === "Grass Sintético Los Camarones") {
    query = "Parque Carlos Ernesto Giusti Acuña, Callao";
  } else if (nombre === "Grass Sintético Chumpitaz") {
    query = "Av. Morales Duárez 1540, Lima 07006";
  } else if (nombre === "Losa Deportiva Chumpitaz") {
    query = "Av. Morales Duárez 1540, Lima 07006";
  } else if (nombre === "Grass Sintético Los Conquistadores") {
    query = "668 Auxiliar Av. Elmer Faucett";
  } else if (nombre === "Losa Deportiva Los Conquistadores") {
    query = "Auxiliar Av. Elmer Faucett 602, Carmen de La Legua - Reynoso 07006, Perú";
  }
  mapaIframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

// ==========================================
// 6. GENERACIÓN INSTANTÁNEA DE HORARIOS (0ms)
// ==========================================
function generarHorariosInstantaneo() {
  if (!horariosCont) return;

  if (!fechaInput || !fechaInput.value) {
    inicializarFecha();
  }

  const fechaFinal = fechaInput ? fechaInput.value : "";
  const cacheKey = `${cancha}_${fechaFinal}`;

  // 1. Renderizado INMEDIATO con slots locales o desde caché RAM
  const ocupadasEnCache = reservasCache.get(cacheKey) || [];
  renderizarSlotsEnDOM(fechaFinal, ocupadasEnCache);

  // 2. Consulta asíncrona en segundo plano sin congelar la UI
  sincronizarReservasEnSegundoPlano(fechaFinal, cacheKey);
}

function renderizarSlotsEnDOM(fechaFinal, ocupadas) {
  if (!horariosCont) return;
  horariosCont.innerHTML = "";

  const now = new Date();
  const currentHour = now.getHours();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isToday = fechaFinal === todayStr;
  const isPastDate = fechaFinal < todayStr;

  let primerHorarioDisponible = null;

  for (let h = 8; h < 23; h++) {
    const rango = `${h}:00 - ${h + 1}:00`;
    const div = document.createElement("div");
    div.className = "hora-slot";
    div.innerText = rango;
    div.setAttribute("data-hora", rango);
    div.setAttribute("data-h", h);

    const isPastHour = isPastDate || (isToday && h <= currentHour);
    const isOcupado = ocupadas.includes(rango);

    if (isOcupado || isPastHour) {
      div.classList.add("disabled");
      div.title = isPastHour ? "Horario pasado no disponible" : "Ocupado (pagado o en reserva)";
    } else {
      if (!primerHorarioDisponible) {
        primerHorarioDisponible = { el: div, h, rango };
      }
      div.onclick = () => seleccionarHora(div, h);
    }

    if (hora === rango && !isOcupado && !isPastHour) {
      div.classList.add("active");
    }

    horariosCont.appendChild(div);
  }

  // Si no hay hora seleccionada, seleccionar el primer turno disponible
  if (!hora && primerHorarioDisponible) {
    seleccionarHora(primerHorarioDisponible.el, primerHorarioDisponible.h);
  } else if (hora) {
    const hNum = parseInt(hora.split(":")[0], 10);
    if (!isNaN(hNum)) calcularPrecio(hNum);
  } else {
    actualizarResumenSinHorarios();
  }
}

async function sincronizarReservasEnSegundoPlano(fechaFinal, cacheKey) {
  const sbClient = await getSupabaseClient();
  if (!sbClient || !cancha || !fechaFinal) return;

  try {
    // Timeout de 2.5s para no demorar nunca
    const consultaPromise = sbClient
      .from("reservas")
      .select("hora, estado, expires_at")
      .eq("cancha", cancha)
      .eq("fecha", fechaFinal)
      .in("estado", ["HOLD", "PAGADO"]);

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout Supabase")), 2500)
    );

    const { data, error } = await Promise.race([consultaPromise, timeoutPromise]);

    if (!error && Array.isArray(data)) {
      const now = new Date();
      const ocupadasActualizadas = data
        .filter((r) => {
          if (r.estado === "PAGADO") return true;
          if (r.estado === "HOLD") {
            if (!r.expires_at) return true;
            return new Date(r.expires_at) > now;
          }
          return false;
        })
        .map((r) => r.hora);

      // Guardar en caché RAM
      reservasCache.set(cacheKey, ocupadasActualizadas);

      // Actualizar silenciosamente los slots en pantalla sin rehacer todo el DOM
      actualizarDisponibilidadDOM(ocupadasActualizadas);
    }
  } catch (err) {
    // Si hay timeout o error de red, la interfaz ya mostró los slots sin retraso
    console.warn("Sincronización en segundo plano:", err.message);
  }
}

function actualizarDisponibilidadDOM(ocupadas) {
  const slots = document.querySelectorAll(".hora-slot");
  let horaActualSigueValida = true;

  slots.forEach((div) => {
    const rango = div.getAttribute("data-hora");
    if (ocupadas.includes(rango)) {
      div.classList.add("disabled");
      div.classList.remove("active");
      div.title = "Ocupado (pagado o en reserva)";
      div.onclick = null;
      if (hora === rango) {
        horaActualSigueValida = false;
      }
    }
  });

  // Si el turno que estaba seleccionado resultó ocupado, reasignar al siguiente disponible
  if (!horaActualSigueValida) {
    const primerHabilitado = document.querySelector(".hora-slot:not(.disabled)");
    if (primerHabilitado) {
      const hNum = parseInt(primerHabilitado.getAttribute("data-h"), 10);
      seleccionarHora(primerHabilitado, hNum);
    } else {
      hora = "";
      actualizarResumenSinHorarios();
    }
  }
}

// ==========================================
// 7. SELECCIÓN DE HORA Y RESUMEN EN VIVO
// ==========================================
function seleccionarHora(el, h) {
  document.querySelectorAll(".hora-slot").forEach((x) => x.classList.remove("active"));
  if (el) el.classList.add("active");

  hora = el ? el.getAttribute("data-hora") : `${h}:00 - ${h + 1}:00`;
  calcularPrecio(h);
}

function calcularPrecio(h) {
  precio = tipo === "grass" ? (h < 17 ? 40 : 60) : (h < 17 ? 12 : 15);
  actualizarCajaResumen();
}

function actualizarCajaResumen() {
  if (!resultadoDiv) return;

  const fechaTexto = fechaInput && fechaInput.value ? fechaInput.value : "Fecha no seleccionada";

  resultadoDiv.innerHTML = `
    <div class="resultado-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:6px;">
        <h3 style="margin:0;font-family:var(--f-display);font-size:16px;font-weight:700;text-transform:uppercase;letter-spacing:0.02em;color:var(--verde);display:flex;align-items:center;gap:6px;">
          <span>✅</span> Turno Seleccionado
        </h3>
        <span class="badge badge-pagado" style="font-size:11px;">Disponible</span>
      </div>
      <div class="resumen-list" style="margin-bottom:8px;">
        <div class="resumen-item resumen-item-cancha">
          <div class="resumen-label">Instalación Deportiva</div>
          <div class="resumen-val">${cancha}</div>
        </div>
        <div class="resumen-item">
          <div class="resumen-label">Fecha</div>
          <div class="resumen-val" style="font-family:var(--f-mono);">${fechaTexto}</div>
        </div>
        <div class="resumen-item">
          <div class="resumen-label">Horario</div>
          <div class="resumen-val" style="color:var(--texto);font-family:var(--f-mono);">${hora}</div>
        </div>
        <div class="resumen-item resumen-item-precio">
          <div>
            <div class="resumen-label">Tarifa Oficial</div>
            <div style="font-size:11px;color:var(--suave);margin-top:2px;">Reglamento Oficial</div>
          </div>
          <div class="resumen-val resumen-precio">S/ ${precio}.00</div>
        </div>
      </div>
      <p style="font-size:12px;color:var(--suave);margin:0;line-height:1.4;">
        🔒 Al confirmar, se generará un bloqueo de 10 minutos para abonar mediante Izipay.
      </p>
    </div>
  `;
}

function actualizarResumenSinHorarios() {
  if (!resultadoDiv) return;
  resultadoDiv.innerHTML = `
    <div class="resultado-box" style="border-color:rgba(234, 179, 8, 0.4);background:rgba(234, 179, 8, 0.08);">
      <h3 style="color:#facc15;font-family:var(--f-display);font-size:16px;text-transform:uppercase;margin:0 0 6px;">⚠️ Todos los turnos ocupados</h3>
      <p style="font-size:13px;color:var(--suave);margin:0;">
        No quedan horarios disponibles para la fecha seleccionada. Por favor elija otro día en el calendario.
      </p>
    </div>
  `;
}

// ==========================================
// 8. ENVÍO: HOLD + PASARELA IZIPAY
// ==========================================
function detectarScript(cadena) {
  if (!cadena) return false;
  const s = String(cadena).toLowerCase();
  const patronesPeligrosos = [
    /<script\b/i,
    /<\/script>/i,
    /javascript:/i,
    /onerror\s*=/i,
    /onload\s*=/i,
    /onclick\s*=/i,
    /onmouseover\s*=/i,
    /eval\s*\(/i,
    /document\.cookie/i,
    /<iframe\b/i,
    /<img\b/i,
    /<svg\b/i,
    /<embed\b/i,
    /<object\b/i,
    /vbscript:/i,
    /data:text\/html/i
  ];
  return patronesPeligrosos.some((p) => p.test(s));
}

function inicializarBlindajeInputs() {
  const dniEl = document.getElementById("dni");
  const celEl = document.getElementById("celular");
  const nomEl = document.getElementById("nombre");
  const emailEl = document.getElementById("email");

  // DNI: Solo dígitos numéricos 0-9, exactamente máx 8 caracteres (rechaza letras, espacios y símbolos)
  if (dniEl) {
    dniEl.addEventListener("keydown", (e) => {
      if (
        e.key === "Backspace" ||
        e.key === "Delete" ||
        e.key === "Tab" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End" ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return;
      }
      if (!/^\d$/.test(e.key)) {
        e.preventDefault();
      }
    });

    dniEl.addEventListener("input", function () {
      const filtrado = this.value.replace(/\D/g, "").slice(0, 8);
      if (this.value !== filtrado) {
        this.value = filtrado;
      }
    });

    dniEl.addEventListener("paste", (e) => {
      e.preventDefault();
      const pegado = (e.clipboardData || window.clipboardData).getData("text") || "";
      const limpio = pegado.replace(/\D/g, "").slice(0, 8);
      document.execCommand("insertText", false, limpio);
    });
  }

  // CELULAR: Solo dígitos numéricos 0-9, máx 9 caracteres
  if (celEl) {
    celEl.addEventListener("keydown", (e) => {
      if (
        e.key === "Backspace" ||
        e.key === "Delete" ||
        e.key === "Tab" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End" ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return;
      }
      if (!/^\d$/.test(e.key)) {
        e.preventDefault();
      }
    });

    celEl.addEventListener("input", function () {
      const filtrado = this.value.replace(/\D/g, "").slice(0, 9);
      if (this.value !== filtrado) {
        this.value = filtrado;
      }
    });

    celEl.addEventListener("paste", (e) => {
      e.preventDefault();
      const pegado = (e.clipboardData || window.clipboardData).getData("text") || "";
      const limpio = pegado.replace(/\D/g, "").slice(0, 9);
      document.execCommand("insertText", false, limpio);
    });
  }

  // NOMBRE: Solo letras con acentos, eñes y espacios. NO números, NO símbolos, NO scripts
  if (nomEl) {
    nomEl.addEventListener("keydown", (e) => {
      if (
        e.key === "Backspace" ||
        e.key === "Delete" ||
        e.key === "Tab" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End" ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return;
      }
      // Bloquear dígitos, etiquetas HTML, comillas, punto y coma, llaves, etc.
      if (/[0-9<>;"'=(){}[\]/\\]/.test(e.key)) {
        e.preventDefault();
      }
    });

    nomEl.addEventListener("input", function () {
      const filtrado = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
      if (this.value !== filtrado) {
        this.value = filtrado;
      }
    });

    nomEl.addEventListener("paste", (e) => {
      e.preventDefault();
      const pegado = (e.clipboardData || window.clipboardData).getData("text") || "";
      const limpio = pegado.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "").slice(0, 80);
      document.execCommand("insertText", false, limpio);
    });
  }

  // EMAIL: Caracteres estándar de email. Cero caracteres de inyección de script
  if (emailEl) {
    emailEl.addEventListener("input", function () {
      const filtrado = this.value.replace(/[<>'"`;()\\/[\]{}]/g, "");
      if (this.value !== filtrado) {
        this.value = filtrado;
      }
    });
  }
}

if (formEl) {
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (isSubmitting) return;
    isSubmitting = true;
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = `⏳ Conectando pasarela de pago...`;
    }

    const dni = document.getElementById("dni")?.value.trim() || "";
    const nombre = document.getElementById("nombre")?.value.trim() || "";
    const email = document.getElementById("email")?.value.trim() || "";
    const celular = document.getElementById("celular")?.value.trim() || "";
    const fecha = fechaInput ? fechaInput.value : "";

    const chkTerminos = document.getElementById("chk-terminos");
    const chkPrivacidad = document.getElementById("chk-privacidad");
    if (chkTerminos && !chkTerminos.checked) {
      alert("⚠️ Debe marcar la casilla de Términos y Condiciones para continuar.");
      restablecerSubmit();
      return;
    }
    if (chkPrivacidad && !chkPrivacidad.checked) {
      alert("⚠️ Debe marcar la casilla de consentimiento de datos personales (Ley N° 29733).");
      restablecerSubmit();
      return;
    }

    // Mitigación y detección de ataques de inyección y script (Guía Ciberseguridad)
    if (
      detectarScript(dni) ||
      detectarScript(celular) ||
      detectarScript(nombre) ||
      detectarScript(email)
    ) {
      alert("🛡️ Bloqueo de Seguridad: Se detectaron caracteres o secuencias de scripts no permitidos.");
      restablecerSubmit();
      return;
    }

    // Validación estricta de DNI: exactamente 8 dígitos numéricos
    if (!/^\d{8}$/.test(dni)) {
      alert("⚠️ El DNI no puede contener letras ni símbolos y debe tener exactamente 8 dígitos numéricos.");
      restablecerSubmit();
      return;
    }

    // Validación estricta de Celular: exactamente 9 dígitos e iniciar con 9
    if (!/^9\d{8}$/.test(celular)) {
      alert("⚠️ El celular no puede contener letras ni símbolos, debe tener 9 dígitos numéricos y comenzar con 9.");
      restablecerSubmit();
      return;
    }

    // Validación estricta de Nombre: solo letras y espacios, mínimo 3 caracteres
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]{3,80}$/.test(nombre)) {
      alert("⚠️ El nombre y apellidos solo deben contener letras y espacios (sin números ni caracteres especiales).");
      restablecerSubmit();
      return;
    }

    // Validación estricta de Email
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
      alert("⚠️ Ingrese un correo electrónico válido (ej. usuario@correo.com).");
      restablecerSubmit();
      return;
    }

    try {
      if (!cancha || !hora || !fecha || !nombre || !email || !celular || !dni) {
        alert("⚠️ Por favor complete todos los datos requeridos.");
        restablecerSubmit();
        return;
      }

      // Registro de auditoría legal
      fetch(`${PAGOS_URL}/api/legal/consentimiento`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni, nombre, versionTerminos: "1.0", versionPrivacidad: "1.0" })
      }).catch((e) => console.log("Auditoría legal:", e));

      // 1. Guardar en Supabase como HOLD (10 minutos)
      const expireTime = new Date(Date.now() + 10 * 60000).toISOString();
      const sbClient = await getSupabaseClient();
      let myReservaId = "RES" + Date.now();

      if (sbClient) {
        const { data: dbData, error: dbError } = await sbClient
          .from("reservas")
          .insert([{
            cancha, tipo, fecha, hora, nombre, email, celular, precio, estado: "HOLD", expires_at: expireTime
          }])
          .select("id")
          .single();

        if (dbError) {
          console.error("Error guardando en Supabase:", dbError);
          alert("❌ No se pudo reservar en la base de datos.");
          restablecerSubmit();
          return;
        }
        myReservaId = dbData.id;
      }

      // 2. Generar Token con el Backend
      const res = await fetch(`${PAGOS_URL}/hold-y-crear-pago`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cancha, tipo, fecha, hora, nombre, email, celular, dni, precio
        })
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        console.error("hold-y-crear-pago error:", data);
        alert(data?.error || "❌ No se pudo iniciar el proceso de pago.");
        generarHorariosInstantaneo();
        restablecerSubmit();
        return;
      }

      const { token, reservaId, orderId, transactionId, publicKeyRSA, amountFormat } = data;

      // 3. Izipay Pop-up Directo
      if (window.Izipay) {
        const checkout = new window.Izipay({
          config: {
            transactionId: transactionId,
            action: "pay",
            merchantCode: "4004353",
            order: {
              orderNumber: orderId,
              currency: "PEN",
              amount: amountFormat,
              payMethod: "CARD,QR,YAPE_CODE,PAGO_PUSH",
              processType: "AT",
              merchantBuyerId: "CUST" + Date.now(),
              dateTimeTransaction: (Date.now() * 1000).toString()
            },
            billing: {
              firstName: nombre || "Usuario",
              lastName: "Deportes",
              email: email || "atencion@canchas.com",
              phoneNumber: celular || "999999999",
              documentType: "DNI",
              document: dni || "00000000",
              street: "Av. Elmer Faucett",
              city: "Callao",
              state: "Callao",
              country: "PE",
              postalCode: "07006"
            },
            render: {
              typeForm: "pop-up"
            }
          }
        });

        const callbackResponsePayment = async (response) => {
          console.log("Respuesta de Izipay:", response);
          if (response && response.code === "00") {
            if (sbClient) {
              await sbClient.from("reservas").update({ estado: "PAGADO" }).eq("id", myReservaId);
            }
            alert("✅ ¡Pago procesado exitosamente!");
            window.location.href = `pago-exito.html?reservaId=${myReservaId}&orderId=${orderId}`;
          } else if (response && response.code === "021") {
            console.log("Ventana cerrada por el usuario.");
          } else if (response && response.code === "03") {
            alert("Su pago está pendiente en su aplicación bancaria (Código 03).");
          } else {
            alert("Transacción no completada (Código: " + (response ? response.code : "N/A") + ")");
          }
        };

        try {
          checkout.LoadForm({
            authorization: token,
            keyRSA: publicKeyRSA,
            callbackResponse: callbackResponsePayment
          });
        } catch (error) {
          console.error("Error al cargar Izipay SDK:", error);
          alert("Ocurrió un error al cargar la pasarela de pago.");
        }
      } else {
        alert("❌ No se pudo cargar la librería de pago seguro. Verifique su conexión.");
      }
    } catch (err) {
      console.error(err);
      alert("❌ Inconveniente temporal: " + err.message);
    } finally {
      restablecerSubmit();
    }
  });
}

function restablecerSubmit() {
  isSubmitting = false;
  if (btnSubmit) {
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = `⚽ Confirmar Reserva y Proceder al Pago`;
  }
}

// ==========================================
// 9. ARRANQUE INMEDIATO
// ==========================================
function arranqueInmediato() {
  getSupabaseClient();
  inicializarFecha();
  inicializarBlindajeInputs();

  const primeraCancha = document.querySelector(".cancha-card");
  if (primeraCancha) {
    primeraCancha.classList.add("active");
  }

  actualizarMapa(cancha);
  generarHorariosInstantaneo();

  setTimeout(() => {
    const preloader = document.getElementById("mcdl-preloader-overlay");
    if (preloader) {
      preloader.classList.add("fade-out");
      setTimeout(() => preloader.remove(), 400);
    }
  }, 350);
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", arranqueInmediato);
} else {
  arranqueInmediato();
}
