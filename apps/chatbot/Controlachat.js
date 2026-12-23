document.addEventListener("DOMContentLoaded", function () {
  if (!window.chatMenus) {
  console.error("chatMenus no está definido");
  return;
}

  const chatBox = document.getElementById("chat-box");
  const input = document.getElementById("message");
  const chatWidget = document.getElementById("chat-widget");
  const chatButton = document.getElementById("chat-button");
  const sendButton = document.getElementById("send-button") || document.querySelector('.chat-input button#send-button') || document.querySelector('.chat-input button:last-of-type');	
// ================= HOVER MENSAJES =================
let mensajesHover = [
  "👋 ¡Hola! Soy Goberna, tu asistente virtual",
  "💬 ¿Tienes dudas con algún trámite?",
  "📄 Consulta tu estado de cuenta aquí",
  "🧾 Realiza tus solicitudes fácilmente",
  "⚡ ¡Haz clic aquí para chatear conmigo!"
];

let hoverIndex = 0;
let chatAbierto = false;
let timeoutTooltip;


// ================= HOVER TOOLTIP CORREGIDO =================
chatButton.addEventListener("mouseenter", () => { 
  if (chatAbierto) return;

  clearTimeout(timeoutTooltip); // 🔥 evita acumulación

  mostrarTooltip(mensajesHover[hoverIndex]);

  hoverIndex = (hoverIndex + 1) % mensajesHover.length;
});

chatButton.addEventListener("mouseleave", () => {
  clearTimeout(timeoutTooltip); // 🔥 cancela cualquier temporizador
  eliminarTooltip();            // 🔥 elimina al instante
});

function enviarDatosGoogleSheet(datos) {
  // Enrutamiento seguro: se envía al backend local en vez de exponer el Webhook
  const URL_API = "/api/chat";

  const formData = new URLSearchParams();
  Object.keys(datos).forEach(key => {
    formData.append(key, datos[key]);
  });

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;

  fetch(URL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData.toString(),
    signal: controller ? controller.signal : undefined
  }).catch(() => {
    // Falla silenciosa conforme al Principio de Cero Exposición Técnica
  }).finally(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });
}

// ================= SANITIZACIÓN Y PROTECCIÓN DE DATOS SENSIBLES (DNI Y PAGOS) =================
function sanitizarDatosSensibles(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    // 1. Tarjetas de crédito / débito (13-19 dígitos continuos o agrupados)
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[TARJETA PROTEGIDA]')
    // 2. Códigos de cuenta interbancaria (CCI de 20 dígitos)
    .replace(/\b\d{20}\b/g, '[CUENTA PROTEGIDA]')
    // 3. Códigos CVV / CVC (3-4 dígitos con etiqueta previa)
    .replace(/\b(cvv|cvc|clave|seguridad|token)[:\s]*\d{3,4}\b/gi, '$1: [PROTEGIDO]')
    // 4. Códigos de comprobante / operación / voucher
    .replace(/\b(voucher|operaci[oó]n|transacci[oó]n|comprobante|recibo)[:\s]*\d{4,}\b/gi, '$1: [PROTEGIDO]')
    // 5. DNI peruano (8 dígitos numéricos aislados) -> enmascara preservando 2 iniciales y 2 finales
    .replace(/\b(\d{2})\d{4}(\d{2})\b/g, '$1****$2')
    // 6. Celulares peruanos (9 dígitos iniciando con 9)
    .replace(/\b(9\d{2})\d{4}(\d{2})\b/g, '$1****$2');
}

// ================= TELEMETRÍA EN VIVO (CLICS Y PREGUNTAS AL SEGUNDO) =================
function registrarEventoTelemetria(payload) {
  try {
    const ahora = new Date();
    const textoLimpio = sanitizarDatosSensibles(payload.texto || '');
    const accionLimpia = sanitizarDatosSensibles(payload.accion || (payload.tipo === 'apertura' ? 'Apertura de Chatbot' : 'Consulta Ciudadana'));
    const datos = {
      tipo: payload.tipo || 'consulta',
      accion: accionLimpia,
      texto: textoLimpio,
      area: (payload.area || (typeof contextoAtencion !== 'undefined' && contextoAtencion.area) || 'General'),
      subarea: (payload.subarea || (typeof contextoAtencion !== 'undefined' && contextoAtencion.subarea) || 'General'),
      tramite: (payload.tramite || (typeof contextoAtencion !== 'undefined' && contextoAtencion.tramite) || 'General'),
      fecha_hora: ahora.toISOString()
    };

    // 1. Guardar en Dashboard local
    fetch('/api/telemetria', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    }).catch(() => {});

    // 2. Guardar en Google Sheets
    enviarDatosGoogleSheet({
      action: 'registrarTelemetria',
      tipo: 'telemetria',
      tipoEvento: datos.tipo === 'apertura' ? 'Apertura Chatbot' : 'Pregunta Ciudadana',
      detalle: datos.texto || datos.accion,
      area: datos.area,
      subarea: datos.subarea,
      tramite: datos.tramite
    });
  } catch (e) {}
}

  // ================= ESTADOS =================
  let iniciado = false;
  let currentMenu = window.chatMenus.menuAreas;
  let menuStack = [];
  let esperandoDNI = false;
  let esperandoNombre = false;
  let esperandoTextoLibre = false;
  let datosSolicitud = {};
  let dniTemporal = "";
  let cargandoEstadoCuenta = false;
  let enviandoFormulario = false;
  let ultimoEstadoCuenta = null;
  const menuNames = new Map([
  // PRINCIPAL
  [window.chatMenus.menuAreas, "Inicio"],

  // AREAS
  [window.chatMenus.menuRentas, "Rentas"],
  [window.chatMenus.menuRegistroCivil, "Registro Civil"],
  [window.chatMenus.menuLimpieza, "Limpieza Pública"],
  [window.chatMenus.menuFiscalizacion, "Fiscalización"],
  [window.chatMenus.menuTransporte, "Transporte"],

  // ===== RENTAS =====
  [window.chatMenus.rentasServicios, "Servicios"],
  [window.chatMenus.rentasRequisitos, "Requisitos"],
  [window.chatMenus.rentasEstadoCuenta, "Estado de Cuenta"],
  [window.chatMenus.rentasFormatos, "Formatos"],
  [window.chatMenus.rentasBeneficios, "Beneficios"],
  [window.chatMenus.rentasVecinosPuntuales, "Vecinos Puntuales"],
  [window.chatMenus.rentasConstanciaNoDeuda, "Constancia No Deuda"],
  [window.chatMenus.rentasTransferenciaPagos, "Transferencia de Pagos"],
  [window.chatMenus.rentasPrescripcion, "Prescripción"],
  [window.chatMenus.rentasInscribirPropiedad, "Inscribir Propiedad"],
  [window.chatMenus.rentasRectificacionAutovaluo, "Rectificación Autovalúo"],
  [window.chatMenus.rentasIndependizacion, "Independización"],

  // ===== LIMPIEZA =====
  [window.chatMenus.limpiezaRecicla, "Programa Recicla"],
  [window.chatMenus.limpiezaReciclaInscripcion, "Inscripción Recicla"],
  [window.chatMenus.limpiezaReciclaReciclables, "Residuos Reciclables"],
  [window.chatMenus.limpiezaReciclaOrganicos, "Residuos Orgánicos"],
  [window.chatMenus.limpiezaEcoparque, "Ecoparque"],
  [window.chatMenus.limpiezaDesmontes, "Recojo de Desmontes"],
  [window.chatMenus.limpiezaVivero, "Vivero Municipal"],
  [window.chatMenus.limpiezaCompost, "Venta de Compost"],
  [window.chatMenus.limpiezaOtrosServicios, "Otros Servicios"],
  [window.chatMenus.limpiezaCorteGrass, "Corte de Grass"],
  [window.chatMenus.limpiezaMantenimientoJardines, "Mantenimiento de Jardines"],
  [window.chatMenus.limpiezaSiembraEspecies, "Siembra de Especies Herbáceas"],
  [window.chatMenus.limpiezaPodaArboles, "Poda de Árboles en Jardines Frontales"],
  [window.chatMenus.limpiezaVentaTroncos, "Venta de Troncos y Ramas"],
  [window.chatMenus.limpiezaBaldeo, "Baldeo, Limpieza y Desinfección"],
  [window.chatMenus.limpiezaTechos, "Limpieza de Techos y Eliminación de Trastos"],

  // ===== FISCALIZACIÓN =====
  [window.chatMenus.fiscalizacionA, "Fraccionamiento"],
  [window.chatMenus.fiscalizacionB, "Prescripción de Sanciones y Multas"],
  [window.chatMenus.fiscalizacionC, "Reconsideración"],

  // ===== TRANSPORTE =====
  [window.chatMenus.transporteA, "Permiso de Operación"],
  [window.chatMenus.transporteB, "Renovación"],
  [window.chatMenus.transporteC, "Inclusión / Sustitución Vehículos"],
  [window.chatMenus.transporteD, "Retiro Vehículos"],
  [window.chatMenus.transporteE, "Inclusión Conductores"],
  [window.chatMenus.transporteF, "Retiro Conductores"],
  [window.chatMenus.transporteG, "Elementos de Seguridad"],
  [window.chatMenus.transporteH, "Duplicado Permiso"],
  [window.chatMenus.transporteCredencial, "Credencial de Conductor"],
  [window.chatMenus.transporteReductores, "Reductores de Velocidad"],

  // ===== REGISTRO CIVIL =====
  [window.chatMenus.rcSeparacionConvencional, "Separación Convencional"],
  [window.chatMenus.rcDivorcioUlterior, "Divorcio Ulterior"],
  [window.chatMenus.rcDispensaEdictos, "Dispensa Edictos"],
  [window.chatMenus.rcMatrimonioCivil, "Matrimonio Civil"],
  [window.chatMenus.rcExhibicionEdictos, "Exhibición Edictos"],
  [window.chatMenus.rcReprogramacion, "Reprogramación"]
]);

  // ================= MENÚS DE TEXTO LIBRE =================
  const menusTextoLibre = new Set([
    window.chatMenus.limpiezaReciclaReciclables,
    window.chatMenus.limpiezaReciclaOrganicos,
    window.chatMenus.limpiezaDesmontes,
    window.chatMenus.limpiezaCorteGrass,
    window.chatMenus.limpiezaMantenimientoJardines,
    window.chatMenus.limpiezaSiembraEspecies,
    window.chatMenus.limpiezaPodaArboles,
    window.chatMenus.limpiezaVentaTroncos,
    window.chatMenus.limpiezaBaldeo,
    window.chatMenus.limpiezaTechos
  ]);

  // Menús de navegación interna que NO deben mostrarse al vecino
  const menusSinMostrar = new Set([]);

  // ================= ⭐ ENCUESTA DE SATISFACCIÓN CSAT CON CONTEXTO INTELIGENTE =================
  let contextoAtencion = {
    area: "Orientación General",
    subarea: "Atención Ciudadana",
    tramite: "Orientación General",
    ticket: "",
    estadoTicket: "",
    tiempoEspera: "",
    minutosEspera: 0,
    origen: "Menú Principal",
    detalle: ""
  };

  function resetearContextoAtencion(motivo = "inicio") {
    contextoAtencion = {
      area: "Orientación General",
      subarea: "Atención Ciudadana",
      tramite: "Orientación General",
      ticket: "",
      estadoTicket: "",
      tiempoEspera: "",
      minutosEspera: 0,
      origen: motivo === "ticket" ? "Consulta de Ticket" : "Menú Principal",
      detalle: ""
    };
  }

  // Formateador limpio de fecha y hora para tickets (elimina artefactos 1899 y formatos ISO crudos)
  function formatearFechaHoraTicket(fechaRaw, horaRaw) {
    let fStr = "";
    let hStr = "";

    if (fechaRaw) {
      if (fechaRaw instanceof Date && !isNaN(fechaRaw.getTime())) {
        const dia = String(fechaRaw.getDate()).padStart(2, '0');
        const mes = String(fechaRaw.getMonth() + 1).padStart(2, '0');
        const anio = fechaRaw.getFullYear();
        fStr = `${dia}/${mes}/${anio}`;
      } else if (typeof fechaRaw === "string") {
        const matchIso = fechaRaw.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (matchIso) {
          fStr = `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`;
        } else {
          fStr = fechaRaw.split("T")[0].trim();
        }
      }
    }

    if (horaRaw) {
      if (typeof horaRaw === "string") {
        const matchHora = horaRaw.match(/T(\d{2}):(\d{2})/);
        if (matchHora) {
          let hr = parseInt(matchHora[1], 10);
          const mn = matchHora[2];
          const ampm = hr >= 12 ? "PM" : "AM";
          hr = hr % 12 || 12;
          hStr = `${String(hr).padStart(2, '0')}:${mn} ${ampm}`;
        } else {
          const partes = horaRaw.trim().split(":");
          if (partes.length >= 2) {
            let hr = parseInt(partes[0], 10);
            const mn = partes[1];
            if (!isNaN(hr)) {
              const ampm = hr >= 12 ? "PM" : "AM";
              hr = hr % 12 || 12;
              hStr = `${String(hr).padStart(2, '0')}:${mn} ${ampm}`;
            }
          }
          if (!hStr) {
            hStr = horaRaw.replace(/1899-12-31T?/g, "").split(".")[0].trim();
          }
        }
      } else if (horaRaw instanceof Date && !isNaN(horaRaw.getTime())) {
        let hr = horaRaw.getHours();
        const mn = String(horaRaw.getMinutes()).padStart(2, '0');
        const ampm = hr >= 12 ? "PM" : "AM";
        hr = hr % 12 || 12;
        hStr = `${String(hr).padStart(2, '0')}:${mn} ${ampm}`;
      }
    }

    if (fStr && hStr) return `${fStr} a las ${hStr}`;
    if (fStr) return fStr;
    if (hStr) return hStr;
    return new Date().toLocaleDateString("es-PE");
  }

  // Cálculo del tiempo transcurrido desde la creación del ticket para diagnóstico analítico de SLAs
  function calcularTiempoTranscurrido(fechaRaw, horaRaw) {
    try {
      let creacion = null;
      if (fechaRaw) {
        let strFecha = "";
        if (fechaRaw instanceof Date) {
          strFecha = `${fechaRaw.getFullYear()}-${String(fechaRaw.getMonth() + 1).padStart(2, '0')}-${String(fechaRaw.getDate()).padStart(2, '0')}`;
        } else {
          strFecha = String(fechaRaw).split("T")[0];
        }
        let strHora = "12:00:00";
        if (horaRaw) {
          const m = String(horaRaw).match(/T?(\d{2}:\d{2}:\d{2})/);
          if (m) strHora = m[1];
          else if (String(horaRaw).includes(":")) strHora = String(horaRaw).trim();
        }
        creacion = new Date(`${strFecha}T${strHora}`);
      }
      if (!creacion || isNaN(creacion.getTime())) {
        creacion = new Date(Date.now() - 3 * 60 * 1000);
      }

      const diffMs = Math.max(0, Date.now() - creacion.getTime());
      const diffMins = Math.floor(diffMs / 60000);
      const diffHoras = (diffMs / 3600000).toFixed(1);
      const diffDias = Math.floor(diffMs / (24 * 3600000));

      let textoTiempo = "";
      if (diffMins < 1) textoTiempo = "hace menos de 1 minuto";
      else if (diffMins === 1) textoTiempo = "hace 1 minuto";
      else if (diffMins < 60) textoTiempo = `hace ${diffMins} minutos`;
      else if (diffHoras < 24) textoTiempo = `hace ${Math.floor(diffHoras)} hora(s)`;
      else if (diffDias === 1) textoTiempo = "hace 1 día";
      else textoTiempo = `hace ${diffDias} días`;

      return {
        textoTiempo,
        minutos: diffMins,
        horas: parseFloat(diffHoras),
        dias: diffDias
      };
    } catch (e) {
      return { textoTiempo: "recientemente", minutos: 3, horas: 0.1, dias: 0 };
    }
  }

  function actualizarContextoAtencion(menu, tramiteManual, areaManual, subareaManual) {
    if (areaManual) contextoAtencion.area = areaManual;
    if (subareaManual) contextoAtencion.subarea = subareaManual;
    if (tramiteManual) contextoAtencion.tramite = tramiteManual;

    if (menu) {
      const nombre = menuNames.get(menu) || "";
      if (nombre && !tramiteManual) {
        contextoAtencion.tramite = nombre;
      }
      if (!areaManual) {
        if (menu === window.chatMenus.menuRentas || (menuStack && menuStack.includes(window.chatMenus.menuRentas))) {
          contextoAtencion.area = "Rentas";
          contextoAtencion.subarea = "Subgerencia de Recaudación y Control";
        } else if (menu === window.chatMenus.menuLimpieza || (menuStack && menuStack.includes(window.chatMenus.menuLimpieza))) {
          contextoAtencion.area = "Limpieza Pública";
          contextoAtencion.subarea = "Servicios a la Ciudad y Gestión Ambiental";
        } else if (menu === window.chatMenus.menuRegistroCivil || (menuStack && menuStack.includes(window.chatMenus.menuRegistroCivil))) {
          contextoAtencion.area = "Registro Civil";
          contextoAtencion.subarea = "Gerencia de Registro y Estado Civil";
        } else if (menu === window.chatMenus.menuFiscalizacion || (menuStack && menuStack.includes(window.chatMenus.menuFiscalizacion))) {
          contextoAtencion.area = "Fiscalización";
          contextoAtencion.subarea = "Subgerencia de Fiscalización y Control";
        } else if (menu === window.chatMenus.menuTransporte || (menuStack && menuStack.includes(window.chatMenus.menuTransporte))) {
          contextoAtencion.area = "Transporte";
          contextoAtencion.subarea = "Subgerencia de Tránsito y Transporte";
        }
      }
    }
  }

  let encuestaMostrada = false;
  let encuestaRespondida = false;

  window.obtenerHtmlEstrellas = function (titulo) {
    encuestaMostrada = true;
    encuestaRespondida = false;
    const cardId = "csat-" + Math.floor(Math.random() * 100000);
    const tituloTexto = (titulo || "¿Cómo calificarías la atención de Ichmy?").replace(/^⭐\s*/, '').trim();
    return `<div class="chat-csat-card" id="${cardId}"><div class="csat-title">⭐ ${tituloTexto}</div><div class="csat-stars-row"><button type="button" class="csat-btn" data-estrellas="1" title="1 estrella">⭐ 1</button><button type="button" class="csat-btn" data-estrellas="2" title="2 estrellas">⭐ 2</button><button type="button" class="csat-btn" data-estrellas="3" title="3 estrellas">⭐ 3</button><button type="button" class="csat-btn" data-estrellas="4" title="4 estrellas">⭐ 4</button><button type="button" class="csat-btn" data-estrellas="5" title="5 estrellas">⭐ 5</button></div></div>`;
  };

  window.calificarAtencion = function (estrellas, evt, cardId) {
    encuestaRespondida = true;
    encuestaMostrada = false;
    if (evt) {
      if (evt.preventDefault) evt.preventDefault();
      if (evt.stopPropagation) evt.stopPropagation();
    }
    const n = parseInt(estrellas) || 5;
    const cont = cardId ? document.getElementById(cardId) : document.getElementById("csat-stars-container");
    const esConsultaTicket = (contextoAtencion.origen === "Consulta de Ticket");

    // Área real: si el trámite o ticket tiene un área asignada, reflejarla; si no, respetar el área/orientación del contexto
    let areaTexto = contextoAtencion.area || "Orientación General";
    if (esConsultaTicket && contextoAtencion.areaRealTicket) {
      areaTexto = contextoAtencion.areaRealTicket;
    } else if (contextoAtencion.areaRealTicket) {
      areaTexto = contextoAtencion.areaRealTicket;
    }
    const subareaTexto = esConsultaTicket ? "Consulta y Seguimiento de Ticket" : (contextoAtencion.subarea || "Atención Ciudadana");
    const tramiteTexto = contextoAtencion.servicioRealTicket ? `${contextoAtencion.servicioRealTicket} (Ticket #${contextoAtencion.ticket})` : (contextoAtencion.tramite || (contextoAtencion.ticket ? `Consulta de Ticket #${contextoAtencion.ticket}` : "Orientación General"));
    const ticketTexto = contextoAtencion.ticket ? ` (Ticket: #${contextoAtencion.ticket})` : "";
    const estadoTicket = contextoAtencion.estadoTicket || "";
    const tiempoEspera = contextoAtencion.tiempoEspera || "";
    const mins = contextoAtencion.minutosEspera || 0;

    // Diagnóstico analítico con sentido operativo para la gestión municipal
    let diagnostico = "";
    if (esConsultaTicket) {
      if (n <= 2) {
        if (mins <= 120 && (!estadoTicket || estadoTicket.includes("PENDIENTE"))) {
          diagnostico = `[Diagnóstico analítico: Consulta temprana (${tiempoEspera || 'pocos minutos'} tras registro). El solicitante califica ${n}⭐ porque aún figura PENDIENTE, aunque está dentro del plazo de atención reglamentario de 24 a 48 hrs].`;
        } else if (mins > 120 && estadoTicket.includes("PENDIENTE")) {
          diagnostico = `[Diagnóstico analítico: Ticket PENDIENTE tras ${tiempoEspera}. Calificación baja (${n}⭐) por posible demora en la asignación de cuadrilla].`;
        } else {
          diagnostico = `[Diagnóstico analítico: Calificación ${n}⭐ en consulta de ticket con estado ${estadoTicket || 'en trámite'}].`;
        }
      } else {
        diagnostico = `[Diagnóstico analítico: Vecino conforme (${n}⭐) con la información y estado ${estadoTicket || 'registrado'} de su ticket].`;
      }
    } else {
      diagnostico = `[Diagnóstico analítico: Calificación directa sobre ${tramiteTexto} en ${areaTexto}].`;
    }

    if (cont) {
      if (n <= 3) {
        cont.innerHTML = `
          <div class="csat-thankyou-msg" style="text-align:center; padding:6px 8px; border-radius:8px;">
            <div style="font-weight:700; font-size:12.5px; margin-bottom:4px;">
              ✔ Calificación: <strong>${n} ⭐</strong>
            </div>
            <div class="csat-low-rating-feedback" id="${cardId}-feedback" style="margin-top:4px;">
              <div style="font-size:11.5px; font-weight:600; color:#b45309; margin-bottom:4px;">
                ¿En qué podemos mejorar? (opcional)
              </div>
              <textarea id="${cardId}-feedback-input" class="csat-comment-textarea" placeholder="Escribe tu sugerencia aquí..." rows="2" maxlength="200"></textarea>
              <div style="display:flex; justify-content:flex-end; gap:6px; margin-top:5px;">
                <button type="button" class="csat-btn-skip-feedback" onclick="window.omitirFeedbackDetallado('${cardId}', event)">Omitir</button>
                <button type="button" class="csat-btn-submit-feedback" onclick="window.enviarFeedbackDetallado(${n}, '${cardId}', '${escaparHTML(areaTexto)}', '${escaparHTML(tramiteTexto)}', '${escaparHTML(contextoAtencion.ticket || '')}', event)">Enviar</button>
              </div>
            </div>
          </div>
        `;
      } else {
        cont.innerHTML = `
          <div class="csat-thankyou-msg" style="text-align:center; padding:8px 12px; border-radius:8px; font-size:12.5px;">
            ✔ ¡Gracias por calificar con <strong>${n} ⭐</strong>! 🏛️
          </div>
        `;
      }
    }

    const comentariosFull = `Calificación: ${n} estrellas | Origen: ${esConsultaTicket ? 'Consulta de Ticket' : 'Atención Directa'} | Área: ${areaTexto} | Subárea: ${subareaTexto} | Trámite: ${tramiteTexto}${ticketTexto}${estadoTicket ? ` | Estado: ${estadoTicket}` : ''}${tiempoEspera ? ` | Espera: ${tiempoEspera}` : ''} | ${diagnostico}`;

    // 1. Guardar en Google Sheets con todos los metadatos analíticos
    enviarDatosGoogleSheet({
      action: "guardarEncuesta",
      tipo: "encuesta",
      estrellas: n,
      area: areaTexto,
      subarea: subareaTexto,
      tramite: tramiteTexto,
      ticket: contextoAtencion.ticket || "",
      origen: esConsultaTicket ? "Consulta de Ticket" : "Atención Directa",
      estadoTicket: estadoTicket,
      tiempoEspera: tiempoEspera,
      diagnostico: diagnostico,
      comentarios: comentariosFull
    });

    // 2. Guardar en Dashboard local con todos los detalles
    try {
      fetch("/api/encuestas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estrellas: n,
          area: areaTexto,
          subarea: subareaTexto,
          tramite: tramiteTexto,
          ticket: contextoAtencion.ticket || "",
          origen: esConsultaTicket ? "Consulta de Ticket" : "Atención Directa",
          estado_ticket: estadoTicket,
          tiempo_espera: tiempoEspera,
          diagnostico: diagnostico,
          comentarios: comentariosFull,
          fecha: new Date().toISOString()
        })
      }).catch(() => {});
    } catch (e) {}

    // 3. Mensaje de seguimiento posterior a la calificación (solo si es 4 o 5 estrellas, ya que 1, 2 y 3 tienen caja de sugerencia)
    if (n >= 4) {
      setTimeout(() => {
        addBotMessageWithDelay(
          "🤝 ¿Deseas realizar otra consulta? Escribe tu mensaje o *\"volver\"* para el menú.",
          500
        );
      }, 900);
    }
  };

  // Callback de envío de sugerencia abierta de 1 o 2 estrellas
  window.enviarFeedbackDetallado = function (estrellas, cardId, area, tramite, ticket, evt) {
    if (evt) {
      if (evt.preventDefault) evt.preventDefault();
      if (evt.stopPropagation) evt.stopPropagation();
    }
    const inputEl = document.getElementById(`${cardId}-feedback-input`);
    const sugerencia = inputEl ? inputEl.value.trim() : "";
    const feedbackBox = document.getElementById(`${cardId}-feedback`);

    if (feedbackBox) {
      feedbackBox.innerHTML = `
        <div style="font-size:11.5px; color:#15803d; font-weight:600; text-align:center; padding:4px 0;">
          ✔ ¡Gracias por tu sugerencia! La tomaremos en cuenta. 🏛️
        </div>
      `;
    }

    if (sugerencia) {
      const comentarioExtendido = `Calificación: ${estrellas}⭐ | Área: ${area} | Trámite: ${tramite} ${ticket ? `(Ticket #${ticket})` : ''} | Sugerencia: "${sugerencia}"`;

      enviarDatosGoogleSheet({
        action: "guardarEncuesta",
        tipo: "encuesta",
        estrellas: estrellas,
        area: area,
        subarea: "Sugerencia de Mejora",
        tramite: tramite,
        ticket: ticket || "",
        comentarios: comentarioExtendido
      });

      try {
        fetch("/api/encuestas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            estrellas: estrellas,
            area: area,
            subarea: "Sugerencia de Mejora",
            tramite: tramite,
            ticket: ticket || "",
            comentarios: comentarioExtendido,
            fecha: new Date().toISOString()
          })
        }).catch(() => {});
      } catch (e) {}
    }

    setTimeout(() => {
      addBotMessageWithDelay(
        "🤝 ¿Deseas realizar otra consulta? Escribe tu mensaje o *\"volver\"* para el menú.",
        500
      );
    }, 800);
  };

  window.omitirFeedbackDetallado = function (cardId, evt) {
    if (evt) {
      if (evt.preventDefault) evt.preventDefault();
      if (evt.stopPropagation) evt.stopPropagation();
    }
    const feedbackBox = document.getElementById(`${cardId}-feedback`);
    if (feedbackBox) {
      feedbackBox.remove();
    }
    setTimeout(() => {
      addBotMessageWithDelay(
        "🤝 ¿Deseas realizar otra consulta? Escribe tu mensaje o *\"volver\"* para el menú.",
        500
      );
    }, 500);
  };

  // ================= 🎙️ DICTADO POR VOZ (SPEECH-TO-TEXT) =================
  let recognitionInstance = null;
  let isRecordingVoice = false;

  window.toggleGrabacionVoz = function () {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = document.getElementById("chat-mic-btn");

    if (!SpeechRecognition) {
      addBotMessageWithDelay(
        "ℹ️ Tu navegador no soporta el reconocimiento de voz nativo. Puedes escribir tu consulta en el teclado con toda comodidad. 😊🏛️",
        300
      );
      return;
    }

    if (isRecordingVoice) {
      if (recognitionInstance) {
        try { recognitionInstance.stop(); } catch (e) {}
      }
      isRecordingVoice = false;
      if (micBtn) micBtn.classList.remove("recording");
      return;
    }

    try {
      recognitionInstance = new SpeechRecognition();
      recognitionInstance.lang = "es-PE";
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = true;

      recognitionInstance.onstart = function () {
        isRecordingVoice = true;
        if (micBtn) micBtn.classList.add("recording");
        if (input) {
          input.placeholder = "🎙️ Escuchando... Habla ahora";
        }
      };

      recognitionInstance.onresult = function (event) {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        if (input) {
          input.value = transcript;
          input.dispatchEvent(new Event("input"));
        }
      };

      recognitionInstance.onerror = function (event) {
        console.warn("Speech recognition error:", event.error);
        isRecordingVoice = false;
        if (micBtn) micBtn.classList.remove("recording");
        if (input) input.placeholder = "Escribe aquí...";
      };

      recognitionInstance.onend = function () {
        isRecordingVoice = false;
        if (micBtn) micBtn.classList.remove("recording");
        if (input) {
          input.placeholder = "Escribe aquí...";
          input.focus();
        }
      };

      recognitionInstance.start();
    } catch (err) {
      console.error("Error iniciando reconocimiento de voz:", err);
      isRecordingVoice = false;
      if (micBtn) micBtn.classList.remove("recording");
      if (input) input.placeholder = "Escribe aquí...";
    }
  };

  // ================= 🚨 CENTRAL DE EMERGENCIAS (ALERTA CARMEN / SERENAZGO) =================
  window.abrirModalEmergencia = function () {
    const modal = document.getElementById("chat-emergency-modal");
    if (modal) modal.style.display = "flex";
  };

  window.cerrarModalEmergencia = function () {
    const modal = document.getElementById("chat-emergency-modal");
    if (modal) modal.style.display = "none";
  };

  window.compartirUbicacionEmergencia = function () {
    window.cerrarModalEmergencia();
    if (!navigator.geolocation) {
      addBotMessageWithDelay("⚠️ Tu navegador no permite obtener la ubicación GPS directamente.", 300);
      return;
    }
    addBotMessageWithDelay("📡 Obteniendo tu ubicación satelital para la Central de Serenazgo...", 300);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const gpsLink = `https://maps.google.com/?q=${lat},${lon}`;
        const ticketSOS = "SOS-" + Math.floor(1000 + Math.random() * 9000);
        const idSOS = Date.now();

        addMessage(`🚨 ¡SOLICITUD DE AUXILIO URGENTE! Mi ubicación en Carmen de la Legua: ${gpsLink}`, "user");

        // 1. Guardar en Google Sheets de la Municipalidad
        enviarDatosGoogleSheet({
          ticket: ticketSOS,
          id: idSOS,
          area: "Seguridad Ciudadana",
          subarea: "Alerta Carmen",
          servicio: "🚨 Emergencia SOS Serenazgo",
          nombre: "Alerta SOS Vecinal (GPS Satelital)",
          direccion: `GPS: ${lat.toFixed(5)}, ${lon.toFixed(5)} | ${gpsLink}`,
          descripcion: `🚨 ¡AUXILIO URGENTE! Coordenadas GPS: ${lat.toFixed(5)}, ${lon.toFixed(5)}. Ubicación: ${gpsLink}`,
          contacto: "(01) 719-7900 / 924 974 084",
          mapsUrl: gpsLink,
          gps: gpsLink,
          foto: "Alerta Satelital SOS"
        });

        // 2. Notificar al Dashboard en tiempo real (Bandeja de Gestión)
        try {
          fetch("/api/solicitudes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: idSOS,
              ticket: ticketSOS,
              tipo_servicio: "🚨 Emergencia SOS Serenazgo",
              nombre: "Alerta SOS Vecinal (GPS Satelital)",
              direccion: `Carmen de la Legua | GPS: ${lat.toFixed(5)}, ${lon.toFixed(5)} ${gpsLink}`,
              detalle: `🚨 Solicitud de auxilio urgente emitida desde el Chatbot. Coordenadas: ${lat.toFixed(5)}, ${lon.toFixed(5)}. Enlace Maps: ${gpsLink}`,
              contacto: "(01) 719-7900 / 924 974 084",
              foto: "",
              estado: "Pendiente",
              cuadrilla: "Equipo Serenazgo",
              subgerencia: "SERENAZGO"
            })
          }).catch(() => {});
        } catch (e) {}

        // 3. Registrar en Telemetría
        registrarEventoTelemetria({
          tipo: 'emergencia_sos',
          accion: 'Alerta SOS Distrital con GPS',
          texto: `Ticket #${ticketSOS} - GPS: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
          area: 'Seguridad Ciudadana',
          subarea: 'Alerta Carmen',
          tramite: 'Emergencia Serenazgo'
        });

        // 4. Mensaje oficial al vecino con botones de acción directa
        const msgRespuesta = 
          `🚨 **¡ALERTA SOS REGISTRADA EN CENTRAL CARMEN!**\n\n` +
          `🎫 **Ticket Oficial:** \`#${ticketSOS}\`\n` +
          `📍 **Coordenadas Satelitales:** ${lat.toFixed(5)}, ${lon.toFixed(5)}\n` +
          `🗺️ **Ubicación:** [Ver en Google Maps](${gpsLink})\n` +
          `🛡️ **Estado:** Alerta remitida al Centro de Control y Despacho de Serenazgo.\n\n` +
          `<div style="margin-top:10px; display:flex; flex-direction:column; gap:8px;">` +
            `<a href="https://wa.me/51924974084?text=${encodeURIComponent('🚨 ¡AUXILIO URGENTE EN CARMEN DE LA LEGUA! Ticket #' + ticketSOS + '. Mi ubicación satelital es: ' + gpsLink)}" target="_blank" rel="noopener noreferrer" style="background:#16a34a; color:#ffffff !important; padding:9px 14px; border-radius:8px; text-decoration:none; font-weight:700; font-size:12.5px; display:inline-flex; align-items:center; justify-content:center; gap:6px;">` +
              `💬 Enviar GPS al WhatsApp Serenazgo (924 974 084)` +
            `</a>` +
            `<a href="tel:017197900" style="background:#dc2626; color:#ffffff !important; padding:9px 14px; border-radius:8px; text-decoration:none; font-weight:700; font-size:12.5px; display:inline-flex; align-items:center; justify-content:center; gap:6px;">` +
              `📞 Llamar directo a Central Serenazgo ((01) 719-7900)` +
            `</a>` +
          `</div>`;

        addBotMessageWithDelay(msgRespuesta, 400);
      },
      (err) => {
        addBotMessageWithDelay(
          `⚠️ No pudimos obtener tu GPS automático (${err.message}). Por favor comunícate de inmediato con la **Central Alerta Carmen** al **(01) 719-7900** o por WhatsApp al **924 974 084**.`,
          400
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  // ================= ⏳ TEMPORIZADOR DE INACTIVIDAD (1 MINUTO) =================
  let temporizadorInactividad = null;
  let mensajeInactividadEnviado = false;
  let usuarioRealizoAccion = false;

  function reiniciarTemporizadorInactividad() {
    if (temporizadorInactividad) {
      clearTimeout(temporizadorInactividad);
      temporizadorInactividad = null;
    }

    const chatAbierto = document.body.classList.contains("chat-open") || (chatWidget && !chatWidget.classList.contains("chat-hidden"));
    if (!chatAbierto) return;

    temporizadorInactividad = setTimeout(() => {
      if (mensajeInactividadEnviado) return;
      const sigueAbierto = document.body.classList.contains("chat-open") || (chatWidget && !chatWidget.classList.contains("chat-hidden"));
      if (!sigueAbierto) return;
      // La bienvenida a pantalla completa sigue visible: no hay conversación que retomar
      if (chatWidget.classList.contains("chat-expandido") && chatWidget.classList.contains("chat-bienvenida")) return;

      mensajeInactividadEnviado = true;
      esperandoTicket = false; // Resetear para que el usuario pueda escribir cualquier consulta (ej. limpieza) sin forzar búsqueda de ticket

      if (usuarioRealizoAccion) {
        if (!encuestaMostrada && !encuestaRespondida && !contextoAtencion.ticket) {
          const tituloPregunta = (contextoAtencion.tramite && contextoAtencion.tramite !== "Orientación General")
            ? `¿Cómo calificarías la atención en ${escaparHTML(contextoAtencion.tramite)}?`
            : `¿Cómo calificarías la atención de Ichmy hoy?`;
          const csatHtml = window.obtenerHtmlEstrellas(tituloPregunta);
          addBotMessageWithDelay(
            `👋 ¿Pudimos ayudarte hoy con tu consulta?\nCalifícanos antes de salir:<br>${csatHtml}`,
            400
          );
        } else {
          addBotMessageWithDelay(
            `👋 ¿Sigues ahí, estimado vecino? 😊🏛️\nEscribe tu consulta o *"volver"* para ver el menú.`,
            400
          );
        }
      } else {
        addBotMessageWithDelay(
          `👋 ¿Sigues ahí, estimado vecino? 😊🏛️\nEscribe tu consulta cuando estés listo.`,
          400
        );
      }
    }, 60000); // 1 minuto = 60000 ms
  }

  function getBreadcrumb() {
    const path = [];
    menuStack.forEach(m => {
      if (menuNames.has(m)) path.push(menuNames.get(m));
    });
    if (menuNames.has(currentMenu)) path.push(menuNames.get(currentMenu));
    return "📍 " + path.join(" > ");
  }

  // ================= TAMAÑO DEL CHAT (PANTALLA COMPLETA / REDUCIDO) =================
  function aplicarTamanoChat(expandido) {
    const alFinal = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 40;
    chatWidget.classList.toggle("chat-expandido", expandido);
    document.body.classList.toggle("chat-pantalla-completa", expandido);

    const btn = document.getElementById("chat-size-btn");
    if (btn) {
      const etiqueta = expandido ? "Reducir tamaño del chat" : "Ampliar a pantalla completa";
      btn.setAttribute("aria-label", etiqueta);
      btn.title = etiqueta;
    }
    if (alFinal) chatBox.scrollTop = chatBox.scrollHeight;
  }

  window.toggleTamanoChat = function () {
    aplicarTamanoChat(!chatWidget.classList.contains("chat-expandido"));
    enfocarEntrada();
  };

  // ================= BIENVENIDA A PANTALLA COMPLETA =================
  // Se muestra mientras la conversación solo tenga el saludo inicial
  function actualizarBienvenida() {
    const sinConversacion = chatBox.querySelectorAll(".message-wrapper").length <= 1
      && !chatBox.querySelector(".message-wrapper.user");
    chatWidget.classList.toggle("chat-bienvenida", sinConversacion);
  }

  function crearTarjetasBienvenida() {
    const grid = document.getElementById("chat-welcome-grid");
    const cfg = window.menuConfigs && window.menuConfigs.menuAreas;
    if (!grid || !cfg) return;
    cfg.options.forEach(opt => {
      const espacio = opt.text.indexOf(" ");
      const tarjeta = document.createElement("button");
      tarjeta.type = "button";
      tarjeta.className = "chat-welcome-card";

      const icono = document.createElement("span");
      icono.className = "chat-welcome-icon";
      icono.setAttribute("aria-hidden", "true");
      icono.textContent = opt.text.slice(0, espacio);

      const nombre = document.createElement("span");
      nombre.textContent = opt.text.slice(espacio + 1);

      tarjeta.append(icono, nombre);
      tarjeta.addEventListener("click", () => {
        resetearContextoAtencion("menuAreas");
        window.seleccionarOpcion(cfg.key, opt.text, opt.action);
      });
      grid.appendChild(tarjeta);
    });
  }

  crearTarjetasBienvenida();
  actualizarBienvenida();
  new MutationObserver(actualizarBienvenida).observe(chatBox, { childList: true });

  // En pantallas táctiles no se enfoca solo: el teclado taparía el contenido
  function enfocarEntrada() {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    input.focus();
  }

  window.nuevaConversacionChat = function () {
    window.irAlInicioChat();
    usarTecladoTexto();
    enfocarEntrada();
  };

  // ================= CHAT TOGGLE =================
  window.toggleChat = function () {
    const body = document.body;
    const abierto = !chatWidget.classList.contains("chat-hidden");

    if (abierto) {
      chatWidget.classList.add("chat-hidden");
      body.classList.remove("chat-open");
      cerrarChat();
      chatAbierto = false; // vuelve a activar hover
    } else {
      aplicarTamanoChat(true); // siempre abre a pantalla completa
      chatWidget.classList.remove("chat-hidden");
      body.classList.add("chat-open");
      chatAbierto = true;     // desactiva hover
      eliminarTooltip();      // borra mensaje inmediatamente

      if (!iniciado) {
        iniciado = true;
        resetearContextoAtencion("inicio");
        // Presentar mensaje principal con animación de espera y luego el mensaje de siempre
        const initialContent = (window.menuConfigs && window.menuConfigs.menuAreas)
          ? window.menuConfigs.menuAreas
          : (window.chatMenus && window.chatMenus.menuAreas)
            ? window.chatMenus.menuAreas
            : "✔ ¡Hola! Soy Ichmy, tu asistente virtual de la Municipalidad de Carmen de la Legua Reynoso.";

        addBotMessageWithDelay(initialContent, 600);
      }

      // Registrar telemetría de clic de apertura al segundo exacto
      registrarEventoTelemetria({
        tipo: 'apertura',
        accion: 'Apertura de chatbot (clic)',
        area: (typeof contextoAtencion !== 'undefined' && contextoAtencion.area) ? contextoAtencion.area : 'General',
        tramite: (typeof contextoAtencion !== 'undefined' && contextoAtencion.tramite) ? contextoAtencion.tramite : 'Inicio'
      });

      setTimeout(() => {
        enfocarEntrada();
        input.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
      reiniciarTemporizadorInactividad();
    }
  };

  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest(".chat-close")) {
      e.stopPropagation();
      chatWidget.classList.add("chat-hidden");
      document.body.classList.remove("chat-open");
      cerrarChat();
      chatAbierto = false;
      eliminarTooltip();  
    }
    // Un clic fuera no cierra el chat: cerrar borra la conversación y solo lo hace la ✕
  });

  function cerrarChat() {
    generacionChat++;
    window.VozChat.terminar();
    window.VozChat.callar();
    if (temporizadorInactividad) {
      clearTimeout(temporizadorInactividad);
      temporizadorInactividad = null;
    }
    mensajeInactividadEnviado = false;
    usuarioRealizoAccion = false;
    chatBox.innerHTML = "";
    iniciado = false;
    try {
      sessionStorage.removeItem("ichmy_chat_historial");
      sessionStorage.removeItem("ichmy_chat_iniciado");
    } catch (e) {}
    currentMenu = window.chatMenus ? window.chatMenus.menuAreas : null;
    menuStack = [];
    esperandoTextoLibre = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;
    resetearContextoAtencion("cierre");
    cerebro.reiniciar();
    preguntaAnteriorIA = "";
    encuestaOfrecida = false;
    cerrarBottomSheet();
  }

  function escaparHTML(str) {
    if (typeof str !== "string") str = String(str || "");
    return str.replace(/[&<>"']/g, function (m) {
      return ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[m];
    });
  }

  // Sanitización estricta anti-script y blindaje XSS (según directriz www_app)
  function sanitizarEntradaUsuario(str) {
    if (typeof str !== "string") str = String(str || "");
    // 1. Elimina etiquetas <script> y su contenido completo
    let limpio = str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
    // 2. Elimina protocolos ejecutables (javascript:, vbscript:, data:text/html)
    limpio = limpio.replace(/javascript\s*:/gi, "");
    limpio = limpio.replace(/vbscript\s*:/gi, "");
    limpio = limpio.replace(/data\s*:\s*text\/html/gi, "");
    // 3. Elimina atributos manejadores de eventos (onclick, onerror, onload, onmouseover, etc.)
    limpio = limpio.replace(/\son[a-zA-Z]+\s*=\s*(['"]).*?\1/gi, "");
    limpio = limpio.replace(/\son[a-zA-Z]+\s*=\s*[^\s>]+/gi, "");
    // 4. Elimina etiquetas potencialmente peligrosas (iframe, object, embed, style, link, meta, form, base)
    limpio = limpio.replace(/<\/?(iframe|object|embed|style|link|meta|form|base|applet)\b[^>]*>/gi, "");
    return limpio.trim();
  }

  // ================= MENSAJES =================
  function convertirLinks(texto) {
    if (typeof texto !== "string") texto = String(texto || "");
    texto = sanitizarEntradaUsuario(texto);

    if (texto.startsWith("<img") || texto.includes("chat-uploaded-img")) {
      return texto;
    }

    // Si ya contiene etiquetas HTML estructurales (como tarjetas interactivas, botones CSAT o enlaces armados), no escapar
    const contieneHTML = /<(div|button|span|a|p|img|table|ul|li|hr|strong|em)\b/i.test(texto);
    if (contieneHTML) {
      return texto
        .replace(/🤖/g, `<img src="goberna/goberna-isotipo-circular.svg" class="inline-emoji-avatar" alt="Goberna" />`)
        .replace(/\n/g, "<br>");
    }

    texto = escaparHTML(texto);

    // 🔗 Convertir URLs en links seguros
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    let textoProcesado = texto.replace(urlRegex, url =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
    );

    // 🌟 SOPORTAR NEGRILLA Y CURSIVA BÁSICA (Markdown)
    textoProcesado = textoProcesado.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    textoProcesado = textoProcesado.replace(/__(.*?)__/g, "<strong>$1</strong>");
    textoProcesado = textoProcesado.replace(/\*(.*?)\*/g, "<em>$1</em>");
    textoProcesado = textoProcesado.replace(/_(.*?)_/g, "<em>$1</em>");

    // 🤖 Reemplazar emoji de robot con la imagen del asistente Goberna
    textoProcesado = textoProcesado.replace(/🤖/g, `<img src="goberna/goberna-isotipo-circular.svg" class="inline-emoji-avatar" alt="Goberna" />`);

    // ↩️ Saltos de línea
    textoProcesado = textoProcesado.replace(/\n/g, "<br>");

    return textoProcesado;
  }

  // ================= TOOLTIP =================
  function mostrarTooltip(texto) {
    eliminarTooltip();
    const tooltip = document.createElement("div");
    tooltip.id = "chat-tooltip";
    tooltip.innerText = texto;
    document.body.appendChild(tooltip);
  }

  function eliminarTooltip() {
    const existente = document.getElementById("chat-tooltip");
    if (existente) existente.remove();
  }

  // ================= HELPER PARA BUSCAR CONFIG DE MENÚ =================
  function findMenuConfig(textOrConfig) {
    if (!textOrConfig) return null;
    if (typeof textOrConfig === "object" && textOrConfig.key && window.menuConfigs && window.menuConfigs[textOrConfig.key]) {
      return window.menuConfigs[textOrConfig.key];
    }
    if (typeof textOrConfig === "string" && window.menuConfigs && window.menuConfigs[textOrConfig]) {
      return window.menuConfigs[textOrConfig];
    }
    if (!window.chatMenus || !window.menuConfigs) return null;

    if (textOrConfig === window.chatMenus.menuAreas) return window.menuConfigs.menuAreas;
    if (textOrConfig === window.chatMenus.menuRentas) return window.menuConfigs.menuRentas;
    if (textOrConfig === window.chatMenus.rentasServicios) return window.menuConfigs.rentasServicios;
    if (textOrConfig === window.chatMenus.rentasRequisitos) return window.menuConfigs.rentasRequisitos;
    if (textOrConfig === window.chatMenus.menuRegistroCivil) return window.menuConfigs.menuRegistroCivil;
    if (textOrConfig === window.chatMenus.menuLimpieza) return window.menuConfigs.menuLimpieza;
    if (textOrConfig === window.chatMenus.limpiezaRecicla) return window.menuConfigs.limpiezaRecicla;
    if (textOrConfig === window.chatMenus.limpiezaOtrosServicios) return window.menuConfigs.limpiezaOtrosServicios;
    if (textOrConfig === window.chatMenus.menuFiscalizacion) return window.menuConfigs.menuFiscalizacion;
    if (textOrConfig === window.chatMenus.menuTransporte) return window.menuConfigs.menuTransporte;

    return null;
  }

  // ================= BOTTOM SHEET (ESTILO WHATSAPP chat1.jpeg) =================
  window.abrirBottomSheet = function (menuKey) {
    const sheet = document.getElementById("chat-bottom-sheet");
    const titleEl = document.getElementById("sheet-title");
    const listEl = document.getElementById("sheet-list");
    if (!sheet || !listEl) return;

    if (menuKey === "menuAreas" || !menuKey) {
      resetearContextoAtencion("menuAreas");
    }

    const cfg = (window.menuConfigs && window.menuConfigs[menuKey]) || (window.menuConfigs && window.menuConfigs.menuAreas);
    if (!cfg) return;

    if (titleEl) titleEl.innerText = cfg.title || "Opciones";
    listEl.innerHTML = "";

    cfg.options.forEach((opt) => {
      const item = document.createElement("div");
      item.className = "sheet-item";
      item.onclick = function () {
        window.seleccionarOpcion(cfg.key || menuKey, opt.text, opt.action);
      };

      const titleSpan = document.createElement("span");
      titleSpan.className = "sheet-item-title";
      titleSpan.innerText = opt.text;

      const radio = document.createElement("span");
      radio.className = "sheet-radio-circle";

      item.appendChild(titleSpan);
      item.appendChild(radio);
      listEl.appendChild(item);
    });

    sheet.classList.add("open");
  };

  window.cerrarBottomSheet = function () {
    const sheet = document.getElementById("chat-bottom-sheet");
    if (sheet) sheet.classList.remove("open");
  };

  window.seleccionarOpcion = function (menuKey, itemText, action) {
    window.cerrarBottomSheet();
    usuarioRealizoAccion = true;
    reiniciarTemporizadorInactividad();

    // Cancelar cualquier formulario anterior si el usuario hace clic en una opción de menú
    esperandoTextoLibre = false;
    esperandoDNI = false;
    esperandoNombre = false;
    esperandoTicket = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;

    // Contexto de atención según selección con reseteo previo de ticket/área antigua
    if (itemText) {
      const limpio = itemText.replace(/^[^\wáéíóúÁÉÍÓÚñÑ]+/, '').trim();
      const limpioLower = limpio.toLowerCase();
      if (limpioLower.includes("rentas")) {
        contextoAtencion.area = "Rentas";
        contextoAtencion.subarea = "Subgerencia de Recaudación";
        contextoAtencion.tramite = "Orientación de Rentas";
        contextoAtencion.ticket = "";
        contextoAtencion.estadoTicket = "";
        contextoAtencion.origen = "Menú Rentas";
      } else if (limpioLower.includes("limpieza")) {
        contextoAtencion.area = "Limpieza Pública";
        contextoAtencion.subarea = "Servicios a la Ciudad";
        contextoAtencion.tramite = "Servicios de Limpieza";
        contextoAtencion.ticket = "";
        contextoAtencion.estadoTicket = "";
        contextoAtencion.origen = "Menú Limpieza";
      } else if (limpioLower.includes("registro civil")) {
        contextoAtencion.area = "Registro Civil";
        contextoAtencion.subarea = "Registro y Estado Civil";
        contextoAtencion.tramite = "Registro Civil";
        contextoAtencion.ticket = "";
        contextoAtencion.estadoTicket = "";
        contextoAtencion.origen = "Menú Registro Civil";
      } else if (limpioLower.includes("fiscalización") || limpioLower.includes("fiscalizacion")) {
        contextoAtencion.area = "Fiscalización";
        contextoAtencion.subarea = "Fiscalización y Control";
        contextoAtencion.tramite = "Fiscalización y Multas";
        contextoAtencion.ticket = "";
        contextoAtencion.estadoTicket = "";
        contextoAtencion.origen = "Menú Fiscalización";
      } else if (limpioLower.includes("transporte")) {
        contextoAtencion.area = "Transporte";
        contextoAtencion.subarea = "Tránsito y Transporte";
        contextoAtencion.tramite = "Transporte";
        contextoAtencion.ticket = "";
        contextoAtencion.estadoTicket = "";
        contextoAtencion.origen = "Menú Transporte";
      } else if (limpio) {
        contextoAtencion.tramite = limpio;
      }

      // Registrar telemetría al hacer clic en opción de menú
      registrarEventoTelemetria({
        tipo: 'clic_menu',
        accion: `Selección: ${itemText || action || menuKey}`,
        texto: itemText || action || menuKey,
        area: contextoAtencion.area || 'General',
        subarea: contextoAtencion.subarea || 'General',
        tramite: contextoAtencion.tramite || 'Navegación de Menú'
      });
    }

    // Si es consulta de ticket, no mostrar "consultar ticket" en el chat ni en el input
    const actLower = (action || itemText || "").toLowerCase().trim();
    if (actLower === "consultar ticket" || actLower.includes("consultar estado de ticket") || actLower.includes("consultar ticket")) {
      esperandoTicket = true;
      contextoAtencion.area = "Atención Ciudadana";
      contextoAtencion.subarea = "Consulta y Seguimiento de Ticket";
      contextoAtencion.tramite = "Consulta de Ticket";
      contextoAtencion.ticket = "";
      contextoAtencion.estadoTicket = "";
      contextoAtencion.origen = "Consulta de Ticket";
      addBotMessageWithDelay("🔍 Por favor, escribe tu número de ticket:", 300);
      if (input) {
        input.value = "";
        input.placeholder = "Escribe tu número de ticket...";
        input.focus();
      }
      return;
    }

    const cfg = window.menuConfigs && window.menuConfigs[menuKey];
    let quoteText = "Opciones";
    if (cfg && cfg.prompt) {
      quoteText = cfg.prompt.replace(/^✔\s*/, '').replace(/\*\*/g, '').split('\n')[0];
    }

    // 1. Mostrar mensaje del usuario con la cita estilo WhatsApp (chat.jpeg)
    addMessage(itemText, "user", {
      author: "¡Cuenta con Ichmy! ✔",
      quote: quoteText
    });

    // 2. Ejecutar procesamiento del chatbot
    programarEnChat(() => {
      input.value = action || itemText;
      window.sendMessage(true); // true = omitir renderizado repetido del mensaje de usuario
    }, 200);
  };

  function obtenerHoraActual() {
    const ahora = new Date();
    let horas = ahora.getHours();
    let minutos = ahora.getMinutes();
    const ampm = horas >= 12 ? "p. m." : "a. m.";
    horas = horas % 12;
    horas = horas ? horas : 12;
    minutos = minutos < 10 ? "0" + minutos : minutos;
    return `${horas}:${minutos} ${ampm}`;
  }

  // ================= EMOJI PICKER DINÁMICO =================
  const listaEmojis = [
    "😊", "😃", "👋", "👍", "👏", "🤝", "❤️",
    "🏛️", "💰", "📜", "🧹", "⚖️", "🚍", "📄",
    "🏠", "🏢", "🌱", "🌳", "♻️", "🚛", "🌿",
    "💍", "✅", "🔍", "📋", "📞", "📍", "⏰"
  ];

  function ensureEmojiPickerElement() {
    let picker = document.getElementById("emoji-picker");
    if (!picker) {
      picker = document.createElement("div");
      picker.id = "emoji-picker";
      picker.className = "emoji-picker-container";
      picker.onclick = function (e) { e.stopPropagation(); };

      let gridHtml = "";
      listaEmojis.forEach(em => {
        gridHtml += `<span class="emoji-btn-item" onclick="insertEmoji('${em}')">${em}</span>`;
      });

      picker.innerHTML = `
        <div class="emoji-picker-header">
          <span>Emojis 😊</span>
          <button type="button" class="emoji-picker-close" onclick="toggleEmojiPicker(event)" aria-label="Cerrar emojis">✕</button>
        </div>
        <div class="emoji-picker-grid">
          ${gridHtml}
        </div>
      `;

      if (chatWidget) {
        chatWidget.appendChild(picker);
      } else {
        document.body.appendChild(picker);
      }
    }
    return picker;
  }

  window.toggleEmojiPicker = function (e) {
    if (e) {
      if (typeof e.preventDefault === "function") e.preventDefault();
      if (typeof e.stopPropagation === "function") e.stopPropagation();
    }
    const picker = ensureEmojiPickerElement();
    picker.classList.toggle("open");
  };

  window.insertEmoji = function (emoji) {
    const inputEl = document.getElementById("message");
    if (!inputEl) return;
    const start = inputEl.selectionStart || inputEl.value.length;
    const end = inputEl.selectionEnd || inputEl.value.length;
    const val = inputEl.value;
    inputEl.value = val.substring(0, start) + emoji + val.substring(end);
    const newPos = start + emoji.length;
    inputEl.focus();
    inputEl.setSelectionRange(newPos, newPos);
    inputEl.dispatchEvent(new Event("input"));
  };

  document.addEventListener("click", function (e) {
    const picker = document.getElementById("emoji-picker");
    const headImg = document.getElementById("icon-head-input") || document.querySelector(".icon-head-input");
    if (picker && picker.classList.contains("open")) {
      if (!picker.contains(e.target) && headImg !== e.target && !(headImg && headImg.contains(e.target))) {
        picker.classList.remove("open");
      }
    }
  });

  // Vincular eventos del isotipo / selector de emojis
  setTimeout(() => {
    const headImg = document.getElementById("icon-head-input") || document.querySelector(".icon-head-input");
    if (headImg) {
      headImg.style.cursor = "pointer";
      headImg.style.pointerEvents = "auto";
      headImg.setAttribute("title", "Toca para ver emojis 😊");
      headImg.onclick = function (e) {
        window.toggleEmojiPicker(e);
      };
      headImg.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          window.toggleEmojiPicker(e);
        }
      });
    }
  }, 100);

  // ================= CONTROL DE BOTONES CLIP (FOTO) Y GPS =================
  function actualizarBotonAdjuntar(activar) {
    const attachBtn = document.getElementById("chat-attach-btn");
    const locBtn = document.getElementById("chat-location-btn");
    if (attachBtn) {
      if (activar) {
        attachBtn.classList.add("active");
        attachBtn.removeAttribute("disabled");
        attachBtn.setAttribute("title", "Adjuntar foto de evidencia con compresión automática 📎");
      } else {
        attachBtn.classList.remove("active");
        attachBtn.setAttribute("disabled", "true");
        attachBtn.setAttribute("title", "Disponible únicamente en Limpieza Pública para adjuntar fotos");
      }
    }
    if (locBtn) {
      if (activar) {
        locBtn.classList.add("active");
        locBtn.removeAttribute("disabled");
        locBtn.setAttribute("title", "Compartir mi ubicación actual 📍");
      } else {
        locBtn.classList.remove("active");
        locBtn.setAttribute("disabled", "true");
        locBtn.setAttribute("title", "Disponible en Limpieza Pública para enviar tu ubicación actual");
      }
    }
  }

  // ================= ⚡ COMPRESIÓN DE FOTOS VÍA CANVAS (CLIENT-SIDE) =================
  function comprimirImagenCanvas(file, maxWidth = 1200, maxHeight = 1200, calidad = 0.72) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth || h > maxHeight) {
            if (w > h) {
              h = Math.round((h * maxWidth) / w);
              w = maxWidth;
            } else {
              w = Math.round((w * maxHeight) / h);
              h = maxHeight;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", calidad);
          const pesoEstimadoKB = Math.round((dataUrl.length * 0.75) / 1024);
          resolve({
            dataUrl: dataUrl,
            pesoKB: pesoEstimadoKB,
            pesoOriginalKB: Math.round(file.size / 1024),
            ancho: w,
            alto: h
          });
        };
        img.onerror = () => {
          resolve({
            dataUrl: e.target.result,
            pesoKB: Math.round(file.size / 1024),
            pesoOriginalKB: Math.round(file.size / 1024)
          });
        };
        img.src = e.target.result;
      };
      reader.onerror = () => {
        resolve(null);
      };
      reader.readAsDataURL(file);
    });
  }

  window.handlePhotoUpload = async function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const comp = await comprimirImagenCanvas(file);
    if (!comp || !comp.dataUrl) return;

    datosSolicitud.fotoAdjunta = comp.dataUrl;
    datosSolicitud.fotoNombre = file.name;

    const mensajeImg = `
      <div class="chat-photo-card">
        <img src="${comp.dataUrl}" class="chat-uploaded-img" alt="Foto adjunta" />
        <div class="chat-photo-badge">
          <span>📎 ${escaparHTML(file.name)}</span>
        </div>
      </div>
    `;

    addMessage(mensajeImg, "user");

    if (esperandoTextoLibre && datosSolicitud.paso === 4) {
      setTimeout(() => {
        addBotMessageWithDelay("📸 ¡Foto adjunta con éxito a tu reporte!", 400);
        setTimeout(() => {
          addBotMessageWithDelay("📞 Por favor, ingresa tu número de teléfono o celular de contacto:", 450);
          datosSolicitud.paso = 5;
          if (input) {
            input.setAttribute("inputmode", "numeric");
            input.setAttribute("pattern", "[0-9]*");
            input.setAttribute("type", "tel");
            input.setAttribute("maxlength", "9");
            input.placeholder = "Ingresa 9 dígitos (ej: 987654321)";
            input.focus();
          }
        }, 500);
      }, 300);
    } else {
      setTimeout(() => {
        addBotMessageWithDelay("📸 ¡Foto adjunta con éxito a tu trámite!", 500);
      }, 400);
    }

    event.target.value = "";
  };

  // ================= 📍 GEOLOCALIZACIÓN GPS =================
  window.solicitarUbicacionGPS = function () {
    if (!navigator.geolocation) {
      addBotMessageWithDelay("⚠️ Tu navegador o dispositivo no soporta geolocalización.", 400);
      return;
    }

    // Indicador activo de espera con animación mientras consulta el satélite GPS
    const loadingWrapper = document.createElement("div");
    loadingWrapper.className = "message-wrapper bot typing-wrapper gps-loading-indicator";
    loadingWrapper.innerHTML = `
      <img src="goberna/goberna-isotipo-circular.svg" onerror="this.onerror=null;this.src='goberna/goberna-isotipo.png';" class="bot-avatar-img" alt="Goberna">
      <div class="message bot" style="display:inline-flex;align-items:center;gap:8px;">
        <span class="typing-indicator" style="display:inline-flex;padding:0;background:transparent;box-shadow:none;"><span></span><span></span><span></span></span>
        <span>📍 Obteniendo tu ubicación actual...</span>
      </div>
    `;
    chatBox.appendChild(loadingWrapper);
    chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (loadingWrapper.parentNode) loadingWrapper.remove();

        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const mapsUrl = `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
        datosSolicitud.gps = mapsUrl;
        datosSolicitud.mapsUrl = mapsUrl;
        datosSolicitud.lat = lat;
        datosSolicitud.lng = lng;

        // Se guarda silenciosamente sin emitir tarjeta técnica de código
        if (esperandoTextoLibre && datosSolicitud.paso === 2) {
          datosSolicitud.direccion = `GPS: ${mapsUrl}`;
          setTimeout(() => {
            addBotMessageWithDelay("✅ ¡Ubicación capturada con éxito!\n\n📝 Ahora describe brevemente tu reporte de limpieza o desmonte:", 400);
            datosSolicitud.paso = 3;
          }, 200);
        } else {
          setTimeout(() => {
            addBotMessageWithDelay("✅ Ubicación guardada exitosamente.", 400);
          }, 200);
        }
      },
      (err) => {
        if (loadingWrapper.parentNode) loadingWrapper.remove();
        console.warn("Error GPS:", err);
        addBotMessageWithDelay("⚠️ No se pudo acceder a tu GPS. Por favor escribe tu calle o referencia manualmente.", 400);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 }
    );
  };

  // ================= 🔍 CONSULTA DE ESTADO DE TICKET =================
  let esperandoTicket = false;
  window.consultarEstadoTicket = async function (codigo) {
    const codLimpio = (codigo || "").replace(/^#/, "").trim().toUpperCase();
    if (!codLimpio) {
      esperandoTicket = true;
      addBotMessageWithDelay("🔍 Por favor, escribe tu número de ticket:", 350);
      if (input) {
        input.value = "";
        input.placeholder = "Escribe tu número de ticket...";
        input.focus();
      }
      return;
    }

    // Si el usuario escribió un comando de menú o una palabra conversacional común en vez de un código de ticket
    const palabrasNoTicket = [
      "LIMPIEZA", "LIMPIEZA PUBLICA", "LIMPIEZA PÚBLICA", "RENTAS", "REGISTRO CIVIL",
      "FISCALIZACION", "FISCALIZACIÓN", "TRANSPORTE", "MENU", "MENÚ", "INICIO",
      "VOLVER", "ATRAS", "ATRÁS", "HOLA", "AYUDA", "SERVICIOS", "REQUISITOS",
      "PODA", "BASURA", "DESMONTE", "ARBOL", "ÁRBOL", "RECICLA"
    ];
    if (palabrasNoTicket.includes(codLimpio) || codLimpio.includes(" ") || (codLimpio.length > 15 && !codLimpio.startsWith("MCLR"))) {
      esperandoTicket = false;
      setTimeout(() => {
        if (typeof processLocalMessage === "function") {
          processLocalMessage(codigo);
        } else {
          input.value = codigo;
          window.sendMessage(true);
        }
      }, 50);
      return;
    }

    // Indicador activo de espera con animación mientras consulta la base de datos municipal
    const loadingWrapper = document.createElement("div");
    loadingWrapper.className = "message-wrapper bot typing-wrapper ticket-loading-indicator";
    loadingWrapper.innerHTML = `
      <img src="goberna/goberna-isotipo-circular.svg" onerror="this.onerror=null;this.src='goberna/goberna-isotipo.png';" class="bot-avatar-img" alt="Goberna">
      <div class="message bot" style="display:inline-flex;align-items:center;gap:8px;">
        <span class="typing-indicator" style="display:inline-flex;padding:0;background:transparent;box-shadow:none;"><span></span><span></span><span></span></span>
        <span>🔍 Buscando estado del ticket <strong>#${escaparHTML(codLimpio)}</strong> en el sistema municipal...</span>
      </div>
    `;
    chatBox.appendChild(loadingWrapper);
    chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });

    const removerLoading = () => {
      if (loadingWrapper && loadingWrapper.parentNode) {
        loadingWrapper.remove();
      }
    };

    // Cache en memoria para respuestas instantáneas si se vuelve a consultar el mismo ticket
    window.ticketCache = window.ticketCache || new Map();
    if (window.ticketCache.has(codLimpio)) {
      removerLoading();
      const cached = window.ticketCache.get(codLimpio);
      contextoAtencion = cached.contexto;
      usuarioRealizoAccion = true;
      reiniciarTemporizadorInactividad();
      addBotMessageWithDelay(cached.msg, 200);
      setTimeout(() => {
        const csatHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la rapidez y claridad del reporte de tu ticket #${cached.ticket}?`);
        addBotMessageWithDelay(csatHtml, 300);
      }, 1000);
      return;
    }

    // 1. Si estamos en el entorno del Dashboard local, consultar primero la memoria local con timeout ultra-corto
    const esHostLocal = window.location.port === "5189" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (esHostLocal) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 600);
        const respLocal = await fetch("/api/solicitudes", { signal: controller.signal });
        clearTimeout(timeoutId);

        if (respLocal.ok) {
          const items = await respLocal.json();
          if (Array.isArray(items)) {
            const numBuscado = codLimpio.replace(/[^0-9]/g, "");
            const match = items.find(s => {
              const ticketUpper = (s.ticket || "").toString().toUpperCase();
              const idStr = String(s.id || "");
              return ticketUpper === codLimpio || idStr === codLimpio || (numBuscado && idStr === numBuscado) || ticketUpper.endsWith(codLimpio);
            });

            if (match) {
              removerLoading();
              const estadoUpper = (match.estado || "PENDIENTE").toUpperCase();
              let statusIcon = "🟡";
              if (estadoUpper.includes("ATENDIDO") || estadoUpper.includes("COMPLETADO") || estadoUpper.includes("RESUELTO")) {
                statusIcon = "🟢";
              } else if (estadoUpper.includes("PROCESO") || estadoUpper.includes("CUADRILLA") || estadoUpper.includes("ATENCIÓN") || estadoUpper.includes("RUTA")) {
                statusIcon = "🟠";
              }
              const formattedTicket = match.ticket || match.id || codLimpio;
              const tramiteReal = (match.tipo_servicio && match.tipo_servicio.length > 2) ? match.tipo_servicio : (match.servicio && match.servicio.length > 2 ? match.servicio : 'Servicio Municipal');
              const areaReal = (match.area && match.area !== 'Atención Ciudadana') 
                ? match.area 
                : (match.subgerencia ? (match.subgerencia === 'AREAS_VERDES' ? 'Áreas Verdes y Ornato' : (match.subgerencia === 'GESTION_AMBIENTAL' ? 'Gestión Ambiental' : 'Limpieza Pública')) : 'Limpieza Pública');

              const fechaHoraLimpia = formatearFechaHoraTicket(match.fecha, match.hora);
              const tiempoInfo = calcularTiempoTranscurrido(match.fecha, match.hora);

              contextoAtencion = {
                area: areaReal || "Limpieza Pública",
                subarea: "Consulta y Seguimiento de Ticket",
                tramite: tramiteReal ? `${tramiteReal} (Ticket #${formattedTicket})` : `Consulta de Ticket #${formattedTicket}`,
                ticket: formattedTicket,
                areaRealTicket: areaReal,
                servicioRealTicket: tramiteReal,
                estadoTicket: estadoUpper,
                tiempoEspera: tiempoInfo.textoTiempo,
                minutosEspera: tiempoInfo.minutos,
                origen: "Consulta de Ticket",
                detalle: `Seguimiento de Ticket N° ${formattedTicket} (${estadoUpper}) - Registrado ${tiempoInfo.textoTiempo}`
              };
              usuarioRealizoAccion = true;
              reiniciarTemporizadorInactividad();

              let slaMensaje = "";
              if (estadoUpper.includes("PENDIENTE")) {
                if (tiempoInfo.minutos <= 120) {
                  slaMensaje = `\n• **Tiempo transcurrido:** Hace ${tiempoInfo.minutos <= 1 ? '1 minuto' : tiempoInfo.minutos + ' minutos'} ⏱️ *(En cola de atención municipal - plazo reglamentario: 24 a 48 hrs hábiles)*`;
                } else {
                  slaMensaje = `\n• **Tiempo transcurrido:** ${tiempoInfo.textoTiempo} ⏱️ *(En proceso de asignación operativa)*`;
                }
              } else if (estadoUpper.includes("PROCESO") || estadoUpper.includes("CUADRILLA") || estadoUpper.includes("RUTA")) {
                slaMensaje = `\n• **Progreso:** Cuadrilla operativa asignada en ruta 🚛`;
              } else if (estadoUpper.includes("ATENDIDO") || estadoUpper.includes("COMPLETADO") || estadoUpper.includes("RESUELTO")) {
                slaMensaje = `\n• **Resolución:** Solicitud atendida satisfactoriamente ✅`;
              }

              const ticketMsg = 
                `📋 **Información de tu Ticket: N° ${escaparHTML(formattedTicket)}**\n\n` +
                `• **Estado:** ${statusIcon} ${escaparHTML(estadoUpper)}\n` +
                `• **Área Responsable:** ${escaparHTML(areaReal)}\n` +
                `• **Trámite / Servicio:** ${escaparHTML(tramiteReal)}\n` +
                `• **Fecha de registro:** ${escaparHTML(fechaHoraLimpia)}` +
                slaMensaje + `\n` +
                `• **Solicitante:** ${escaparHTML(match.nombre || 'Vecino')}\n` +
                `• **Lugar:** ${escaparHTML(match.direccion || 'Carmen de la Legua')}\n` +
                (match.detalle && match.detalle.length > 1 ? `• **Detalle:** ${escaparHTML(match.detalle)}\n` : '');
              
              window.ticketCache.set(codLimpio, { ticket: formattedTicket, msg: ticketMsg, contexto: contextoAtencion });
              addBotMessageWithDelay(ticketMsg, 300);

              setTimeout(() => {
                const csatHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la rapidez y claridad del reporte de tu ticket #${formattedTicket}?`);
                addBotMessageWithDelay(csatHtml, 400);
              }, 1200);
              return;
            }
          }
        }
      } catch (e) {
        // Continuar de inmediato a Google Apps Script
      }
    }

    // 2. Consulta en vivo a través del servidor backend protegido
    const generacion = generacionChat;
    try {
      const resp = await fetch(`/api/chat?action=consultarTicket&ticket=${encodeURIComponent(codLimpio)}`);
      const json = await resp.json();
      if (generacion !== generacionChat) return;

      removerLoading();

      if (json && json.ok && json.encontrado && json.ticket) {
        const t = json.ticket;
        const estadoUpper = (t.estado || "PENDIENTE").toUpperCase();
        let statusIcon = "🟡";
        if (estadoUpper.includes("ATENDIDO") || estadoUpper.includes("RESUELTO") || estadoUpper.includes("COMPLETADO")) {
          statusIcon = "🟢";
        } else if (estadoUpper.includes("ATENCIÓN") || estadoUpper.includes("RUTA") || estadoUpper.includes("PROCESO") || estadoUpper.includes("CUADRILLA")) {
          statusIcon = "🟠";
        }

        const formattedTicket = t.ticket || codLimpio;
        const tramiteReal = (t.servicio && t.servicio.length > 2) ? t.servicio : (t.tipo_servicio && t.tipo_servicio.length > 2 ? t.tipo_servicio : 'Servicio Municipal');
        const areaReal = (t.area && t.area !== 'Atención Ciudadana') ? t.area : 'Limpieza Pública';

        const fechaHoraLimpia = formatearFechaHoraTicket(t.fecha, t.hora);
        const tiempoInfo = calcularTiempoTranscurrido(t.fecha, t.hora);

        contextoAtencion = {
          area: areaReal || "Limpieza Pública",
          subarea: "Consulta y Seguimiento de Ticket",
          tramite: tramiteReal ? `${tramiteReal} (Ticket #${formattedTicket})` : `Consulta de Ticket #${formattedTicket}`,
          ticket: formattedTicket,
          areaRealTicket: areaReal,
          servicioRealTicket: tramiteReal,
          estadoTicket: estadoUpper,
          tiempoEspera: tiempoInfo.textoTiempo,
          minutosEspera: tiempoInfo.minutos,
          origen: "Consulta de Ticket",
          detalle: `Seguimiento de Ticket N° ${formattedTicket} (${estadoUpper}) - Registrado ${tiempoInfo.textoTiempo}`
        };
        usuarioRealizoAccion = true;
        reiniciarTemporizadorInactividad();

        let slaMensaje = "";
        if (estadoUpper.includes("PENDIENTE")) {
          if (tiempoInfo.minutos <= 120) {
            slaMensaje = `\n• **Tiempo transcurrido:** Hace ${tiempoInfo.minutos <= 1 ? '1 minuto' : tiempoInfo.minutos + ' minutos'} ⏱️ *(En cola de atención municipal - plazo reglamentario: 24 a 48 hrs hábiles)*`;
          } else {
            slaMensaje = `\n• **Tiempo transcurrido:** ${tiempoInfo.textoTiempo} ⏱️ *(En proceso de asignación operativa)*`;
          }
        } else if (estadoUpper.includes("PROCESO") || estadoUpper.includes("CUADRILLA") || estadoUpper.includes("RUTA") || estadoUpper.includes("ATENCIÓN")) {
          slaMensaje = `\n• **Progreso:** Cuadrilla operativa asignada en ruta 🚛`;
        } else if (estadoUpper.includes("ATENDIDO") || estadoUpper.includes("RESUELTO") || estadoUpper.includes("COMPLETADO")) {
          slaMensaje = `\n• **Resolución:** Solicitud atendida satisfactoriamente ✅`;
        }

        const ticketMsg = 
          `📋 **Información de tu Ticket: N° ${escaparHTML(formattedTicket)}**\n\n` +
          `• **Estado:** ${statusIcon} ${escaparHTML(estadoUpper)}\n` +
          `• **Área Responsable:** ${escaparHTML(areaReal)}\n` +
          `• **Trámite / Servicio:** ${escaparHTML(tramiteReal)}\n` +
          `• **Fecha de registro:** ${escaparHTML(fechaHoraLimpia)}` +
          slaMensaje + `\n` +
          `• **Ubicación:** ${escaparHTML(t.direccion || 'Carmen de la Legua')}\n` +
          (t.descripcion && t.descripcion.length > 1 ? `• **Detalle:** ${escaparHTML(t.descripcion)}\n` : '');
        
        window.ticketCache.set(codLimpio, { ticket: formattedTicket, msg: ticketMsg, contexto: contextoAtencion });
        addBotMessageWithDelay(ticketMsg, 300);

        setTimeout(() => {
          const csatHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la rapidez y claridad del reporte de tu ticket #${formattedTicket}?`);
          addBotMessageWithDelay(csatHtml, 400);
        }, 1200);
      } else {
        addBotMessageWithDelay(`⚠️ No encontramos ninguna solicitud registrada con el ticket <strong>#${escaparHTML(codLimpio)}</strong>.\n\nPor favor, verifica que el código sea correcto o vuelve a intentar escribiendo tu código de ticket. 🏛️`, 400);
      }
    } catch (err) {
      if (generacion !== generacionChat) return;
      removerLoading();
      console.warn("Fallo en consulta live:", err);
      addBotMessageWithDelay(`⚠️ No logramos conectar con el sistema municipal para consultar el ticket <strong>#${escaparHTML(codLimpio)}</strong> en este momento.\n\nPor favor, vuelve a intentar en unos segundos escribiendo "ticket". 🏛️`, 400);
    }
  };

  // ================= ♿ HERRAMIENTAS DE ACCESIBILIDAD (USERWAY STYLE) =================
  let currentFontSize = 13.5;
  window.chatVoiceEnabled = false;
  window.chatReducedMotion = false;
  window.chatLinksHighlighted = false;
  window.chatTextSpacingActive = false;

  // ================= 🛠️ MENÚ DE HERRAMIENTAS Y ACCESOS RÁPIDOS =================
  window.toggleToolsMenu = function (e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const a11yPanel = document.getElementById("chat-a11y-panel");
    const dropdown = document.getElementById("chat-tools-dropdown");
    const btn = document.getElementById("chat-tools-menu-btn");

    // 1️⃣ Si el panel de accesibilidad está abierto, presionar los 3 puntos lo cierra inmediatamente
    if (a11yPanel && !a11yPanel.classList.contains("a11y-hidden")) {
      a11yPanel.classList.add("a11y-hidden");
      if (dropdown) dropdown.classList.add("tools-menu-hidden");
      if (btn) {
        btn.classList.remove("active");
        btn.setAttribute("aria-expanded", "false");
      }
      return;
    }

    // 2️⃣ Cuando se vuelva a presionar (con accesibilidad cerrada), abre/cierra las opciones normalmente
    if (!dropdown) return;
    const isHidden = dropdown.classList.contains("tools-menu-hidden");
    if (isHidden) {
      dropdown.classList.remove("tools-menu-hidden");
      if (btn) {
        btn.classList.add("active");
        btn.setAttribute("aria-expanded", "true");
      }
    } else {
      dropdown.classList.add("tools-menu-hidden");
      if (btn) {
        btn.classList.remove("active");
        btn.setAttribute("aria-expanded", "false");
      }
    }
  };

  window.cerrarToolsMenu = function () {
    const dropdown = document.getElementById("chat-tools-dropdown");
    const btn = document.getElementById("chat-tools-menu-btn");
    if (dropdown) dropdown.classList.add("tools-menu-hidden");
    if (btn) {
      btn.classList.remove("active");
      btn.setAttribute("aria-expanded", "false");
    }
  };

  window.toggleA11yPanel = function () {
    const panel = document.getElementById("chat-a11y-panel");
    if (!panel) return;
    panel.classList.toggle("a11y-hidden");
  };

  // ================= ☀️ MODO DÍA Y 🌙 MODO OSCURO GOBERNA =================
  window.toggleModoDiaOscuro = function () {
    const widget = document.getElementById("chat-widget");
    const root = document.documentElement;
    const body = document.body;
    const chatBtn = document.getElementById("chat-button");
    const themeBtn = document.getElementById("chat-theme-btn");
    const themeChipIcon = document.getElementById("a11y-theme-icon");
    const themeChipLabel = document.getElementById("a11y-theme-label");

    const esModoDia = widget ? widget.classList.contains("light-mode") : root.classList.contains("light-mode");
    const nuevoModo = esModoDia ? "oscuro" : "dia";

    if (nuevoModo === "dia") {
      if (widget) widget.classList.add("light-mode");
      if (root) root.classList.add("light-mode");
      if (body) body.classList.add("light-mode");
      if (chatBtn) chatBtn.classList.add("light-mode");

      if (themeBtn) {
        themeBtn.textContent = "🌙";
        themeBtn.setAttribute("title", "🌙 Cambiar a Modo Oscuro");
        themeBtn.setAttribute("aria-label", "Modo Día activado (clic para modo oscuro)");
      }
      if (themeChipIcon) themeChipIcon.textContent = "🌙";
      if (themeChipLabel) themeChipLabel.textContent = "Noche";

      try {
        localStorage.setItem("goberna_theme", "light");
      } catch (e) {}
    } else {
      if (widget) widget.classList.remove("light-mode");
      if (root) root.classList.remove("light-mode");
      if (body) body.classList.remove("light-mode");
      if (chatBtn) chatBtn.classList.remove("light-mode");

      if (themeBtn) {
        themeBtn.textContent = "☀️";
        themeBtn.setAttribute("title", "☀️ Cambiar a Modo Día");
        themeBtn.setAttribute("aria-label", "Modo Oscuro activado (clic para modo día)");
      }
      if (themeChipIcon) themeChipIcon.textContent = "☀️";
      if (themeChipLabel) themeChipLabel.textContent = "Día";

      try {
        localStorage.setItem("goberna_theme", "dark");
      } catch (e) {}
    }
  };

  window.aplicarTemaGuardado = function () {
    let saved = null;
    try {
      saved = localStorage.getItem("goberna_theme");
    } catch (e) {}

    const widget = document.getElementById("chat-widget");
    const root = document.documentElement;
    const body = document.body;
    const chatBtn = document.getElementById("chat-button");
    const themeBtn = document.getElementById("chat-theme-btn");
    const themeChipIcon = document.getElementById("a11y-theme-icon");
    const themeChipLabel = document.getElementById("a11y-theme-label");

    if (saved === "light") {
      if (widget) widget.classList.add("light-mode");
      if (root) root.classList.add("light-mode");
      if (body) body.classList.add("light-mode");
      if (chatBtn) chatBtn.classList.add("light-mode");
      if (themeBtn) {
        themeBtn.textContent = "🌙";
        themeBtn.setAttribute("title", "🌙 Cambiar a Modo Oscuro");
        themeBtn.setAttribute("aria-label", "Modo Día activado (clic para modo oscuro)");
      }
      if (themeChipIcon) themeChipIcon.textContent = "🌙";
      if (themeChipLabel) themeChipLabel.textContent = "Noche";
    } else {
      if (widget) widget.classList.remove("light-mode");
      if (root) root.classList.remove("light-mode");
      if (body) body.classList.remove("light-mode");
      if (chatBtn) chatBtn.classList.remove("light-mode");
      if (themeBtn) {
        themeBtn.textContent = "☀️";
        themeBtn.setAttribute("title", "☀️ Cambiar a Modo Día");
        themeBtn.setAttribute("aria-label", "Modo Oscuro activado (clic para modo día)");
      }
      if (themeChipIcon) themeChipIcon.textContent = "☀️";
      if (themeChipLabel) themeChipLabel.textContent = "Día";
    }
  };

  window.adjustChatFontSize = function (delta) {
    currentFontSize = Math.min(26, Math.max(11, currentFontSize + delta * 1.5));
    if (chatWidget) {
      chatWidget.style.setProperty("--chat-font-size", `${currentFontSize}px`);
      chatWidget.style.setProperty("--chat-line-height", `${currentFontSize >= 16 ? 1.55 : 1.45}`);
    }
    if (chatBox) {
      chatBox.style.setProperty("--chat-font-size", `${currentFontSize}px`);
      chatBox.style.fontSize = `${currentFontSize}px`;
    }
    const sheet = document.getElementById("chat-bottom-sheet");
    if (sheet) {
      sheet.style.setProperty("--chat-font-size", `${currentFontSize}px`);
    }
    document.querySelectorAll(".chat-csat-card, .csat-title, .csat-btn, .inline-option-btn, .sheet-item, .sheet-item-title, .sheet-title").forEach(el => {
      el.style.setProperty("--chat-font-size", `${currentFontSize}px`);
    });
  };

  window.toggleChatContrast = function () {
    if (!chatWidget) return;
    chatWidget.classList.toggle("high-contrast-mode");
    const btn = document.getElementById("a11y-contrast-btn");
    if (btn) btn.classList.toggle("a11y-active", chatWidget.classList.contains("high-contrast-mode"));
  };

  window.toggleChatMotion = function () {
    if (!chatWidget) return;
    window.chatReducedMotion = !window.chatReducedMotion;
    chatWidget.classList.toggle("reduced-motion", window.chatReducedMotion);
    const video = document.querySelector("#chat-button video");
    if (video) {
      if (window.chatReducedMotion) {
        try { video.pause(); } catch(e){}
      } else {
        try { video.play(); } catch(e){}
      }
    }
    const btn = document.getElementById("a11y-motion-btn");
    if (btn) btn.classList.toggle("a11y-active", window.chatReducedMotion);
  };

  window.toggleChatLinks = function () {
    if (!chatWidget) return;
    window.chatLinksHighlighted = !window.chatLinksHighlighted;
    chatWidget.classList.toggle("highlight-links-mode", window.chatLinksHighlighted);
    const btn = document.getElementById("a11y-links-btn");
    if (btn) btn.classList.toggle("a11y-active", window.chatLinksHighlighted);
  };

  window.toggleChatSpacing = function () {
    if (!chatWidget) return;
    window.chatTextSpacingActive = !window.chatTextSpacingActive;
    chatWidget.classList.toggle("text-spacing-mode", window.chatTextSpacingActive);
    const btn = document.getElementById("a11y-spacing-btn");
    if (btn) btn.classList.toggle("a11y-active", window.chatTextSpacingActive);
  };

  window.toggleChatDyslexia = function () {
    if (!chatWidget) return;
    chatWidget.classList.toggle("dyslexic-mode");
    const btn = document.getElementById("a11y-font-btn");
    if (btn) btn.classList.toggle("a11y-active", chatWidget.classList.contains("dyslexic-mode"));
  };

  window.toggleChatVoice = function () {
    window.chatVoiceEnabled = !window.chatVoiceEnabled;
    const btn = document.getElementById("a11y-voice-btn");
    if (btn) btn.classList.toggle("a11y-active", window.chatVoiceEnabled);
    if (window.chatVoiceEnabled) {
      window.VozChat.leer("Lectura en voz alta activada. Ichmy leerá tus respuestas.");
    } else {
      window.VozChat.callar();
    }
  };

  window.resetChatA11y = function () {
    currentFontSize = 13.5;
    window.chatVoiceEnabled = false;
    window.chatReducedMotion = false;
    window.chatLinksHighlighted = false;
    window.chatTextSpacingActive = false;

    if (chatWidget) {
      chatWidget.classList.remove("high-contrast-mode", "dyslexic-mode", "reduced-motion", "highlight-links-mode", "text-spacing-mode");
      chatWidget.style.removeProperty("--chat-font-size");
      chatWidget.style.removeProperty("--chat-line-height");
    }
    if (chatBox) {
      chatBox.style.removeProperty("--chat-font-size");
      chatBox.style.fontSize = "";
    }
    const video = document.querySelector("#chat-button video");
    if (video) { try { video.play(); } catch(e){} }

    document.querySelectorAll(".a11y-card, .a11y-btn").forEach(btn => {
      btn.classList.remove("a11y-active");
    });

    window.VozChat.callar();
  };

  function attachOrMoveSeenAvatar(targetFooter) {
    const oldAvatar = document.querySelector(".user-seen-bot-avatar");
    let oldRect = null;
    if (oldAvatar && oldAvatar.isConnected) {
      oldRect = oldAvatar.getBoundingClientRect();
      oldAvatar.remove();
    }

    const newAvatar = document.createElement("img");
    newAvatar.src = "goberna/goberna-isotipo-circular.svg";
    newAvatar.onerror = function() { this.onerror = null; this.src = "goberna/goberna-isotipo.png"; };
    newAvatar.className = "user-seen-bot-avatar";
    newAvatar.alt = "Goberna";
    newAvatar.title = "Goberna";

    targetFooter.appendChild(newAvatar);

    if (oldRect && oldRect.top > 0) {
      requestAnimationFrame(() => {
        const newRect = newAvatar.getBoundingClientRect();
        const deltaY = oldRect.top - newRect.top;
        const deltaX = oldRect.left - newRect.left;

        newAvatar.style.transition = "none";
        newAvatar.style.transform = `translate(${deltaX}px, ${deltaY}px)`;

        // Forzar reflow para registrar el punto de inicio
        void newAvatar.offsetHeight;

        requestAnimationFrame(() => {
          newAvatar.style.transition = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)";
          newAvatar.style.transform = "translate(0, 0)";
        });
      });
    } else {
      newAvatar.classList.add("avatar-pop-in");
    }
  }

  // sugerencias: botones de respuesta rápida; si se pasa (aunque esté vacía) es un mensaje de conversación, sin el ✔ inicial
  function addMessage(content, type, quoteInfo, sugerencias) {
    const hora = obtenerHoraActual();
    const wrapper = document.createElement("div");
    wrapper.className = `message-wrapper ${type}`;

    const div = document.createElement("div");
    div.className = `message ${type}`;

    if (type === "user") {
      const container = document.createElement("div");
      container.className = "message-container user";

      let html = "";
      if (quoteInfo && quoteInfo.quote) {
        html += `
          <div class="reply-quote">
            <div class="quote-author">${escaparHTML(quoteInfo.author || "Goberna Asistente ✔")}</div>
            <div class="quote-text">${escaparHTML(quoteInfo.quote)}</div>
          </div>
        `;
      }
      // Sanitización estricta www_app: nunca inyectar scripts del usuario
      const textoSanitizado = sanitizarEntradaUsuario(content);
      const textoSeguro = escaparHTML(textoSanitizado)
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>')
        .replace(/\n/g, "<br>");
      html += `<div class="message-body">${textoSeguro}</div>`;
      div.innerHTML = html;

      // Fila que une la hora afuera y la burbuja al mismo nivel inferior
      const bubbleRow = document.createElement("div");
      bubbleRow.className = "user-bubble-row";

      const sideTime = document.createElement("div");
      sideTime.className = "message-footer-outside";
      sideTime.innerHTML = `<span class="message-time">${hora}</span>`;

      bubbleRow.appendChild(sideTime);
      bubbleRow.appendChild(div);

      // Columna de burbuja y foto de perfil debajo
      const bubbleCol = document.createElement("div");
      bubbleCol.className = "user-bubble-col";

      const avatarUnder = document.createElement("div");
      avatarUnder.className = "user-seen-avatar-container";

      bubbleCol.appendChild(bubbleRow);
      bubbleCol.appendChild(avatarUnder);

      container.appendChild(bubbleCol);
      wrapper.appendChild(container);

      // Desplaza suavemente la imagen hacia el nuevo mensaje debajo de él
      attachOrMoveSeenAvatar(avatarUnder);
    } else {
      // Es mensaje del bot con avatar de perfil Goberna
      const avatar = document.createElement("img");
      avatar.src = "goberna/goberna-isotipo-circular.svg";
      avatar.onerror = function() { this.onerror = null; this.src = "goberna/goberna-isotipo.png"; };
      avatar.className = "bot-avatar-img";
      avatar.alt = "Goberna";

      const container = document.createElement("div");
      container.className = "message-container bot";

      const menuConfig = findMenuConfig(content);
      if (menuConfig) {
        let promptText = menuConfig.prompt;
        if (!promptText.startsWith("✔")) {
          promptText = "✔ " + promptText;
        }
        if (menuConfig.inlineButtons && Array.isArray(menuConfig.options)) {
          const btns = menuConfig.options.map(opt => `
            <button class="inline-option-btn" type="button" onclick="seleccionarOpcion('${menuConfig.key}', '${opt.text}', '${opt.action}')">
              ${opt.text}
            </button>
          `).join("");

          div.innerHTML = `
            <div class="bot-prompt-text message-body">${convertirLinks(promptText)}</div>
            <div class="inline-options-container">${btns}</div>
          `;
        } else {
          div.innerHTML = `
            <div class="bot-prompt-text message-body">${convertirLinks(promptText)}</div>
            <hr class="message-divider">
            <button class="message-options-btn" type="button" onclick="abrirBottomSheet('${menuConfig.key}')">
              <span class="btn-icon">☰</span> Opciones
            </button>
          `;
        }
      } else {
        let texto = typeof content === "string" ? content : JSON.stringify(content);
        const yaTieneIconoOHTML = texto.trim().startsWith("<") || texto.startsWith("✔") || texto.startsWith("📍") || texto.startsWith("👋") || texto.startsWith("❌") || texto.startsWith("🔎") || texto.startsWith("💰") || texto.startsWith("🎉") || texto.startsWith("📋") || texto.startsWith("⭐");
        if (!yaTieneIconoOHTML && !sugerencias) {
          texto = "✔ " + texto;
        }
        div.innerHTML = `<div class="message-body">${convertirLinks(texto)}</div>`;
        if (sugerencias && sugerencias.length) {
          const opciones = document.createElement("div");
          opciones.className = "inline-options-container";
          sugerencias.forEach(s => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "inline-option-btn";
            boton.textContent = s.texto;
            if (s.tema) boton.dataset.tema = s.tema;
            if (s.accion) boton.dataset.accion = s.accion;
            if (s.sobre) boton.dataset.sobre = s.sobre;
            if (s.ia) boton.dataset.ia = s.ia;
            opciones.appendChild(boton);
          });
          div.appendChild(opciones);
        }
      }

      const footer = document.createElement("div");
      footer.className = "message-footer-outside";
      footer.innerHTML = `<span class="message-time">${hora}</span>`;

      container.appendChild(div);
      container.appendChild(footer);
      wrapper.appendChild(avatar);
      wrapper.appendChild(container);
    }

    chatBox.appendChild(wrapper);
    if (type !== "user" && typeof reproducirSonidoMensaje === "function") {
      reproducirSonidoMensaje();
    }
    if (window.guardarHistorialSesion) window.guardarHistorialSesion();
    // Después del sonido y ya en la página, para leer el texto tal como se ve
    if (type !== "user") window.VozChat.mensajeDelBot(div, findMenuConfig(content));

    setTimeout(() => {
      // Una respuesta larga se muestra desde su inicio, no desde el final
      const larga = type !== "user" && wrapper.offsetHeight > chatBox.clientHeight;
      chatBox.scrollTo({ top: larga ? wrapper.offsetTop - chatBox.offsetTop : chatBox.scrollHeight, behavior: "smooth" });
    }, 100);
  }

  // Variable global para evitar múltiples indicadores de escritura solapados
  let activeTypingIndicator = null;
  // Cambia al cerrar o reiniciar, para descartar respuestas pendientes de la conversación anterior
  let generacionChat = 0;

  // setTimeout que no se ejecuta si entretanto se cerró o reinició la conversación
  function programarEnChat(accion, espera) {
    const generacion = generacionChat;
    return setTimeout(() => {
      if (generacion === generacionChat) accion();
    }, espera);
  }

  // Envuelve la respuesta del bot en un indicador de escritura con avatar (con 1 segundo extra de espera)
  function addBotMessageWithDelay(text, delay = 600, sugerencias) {
    const wrapper = mostrarEscribiendo();

    const totalDelay = (typeof delay === "number" ? delay : 500) + 150;
    const generacion = generacionChat;

    setTimeout(() => {
      quitarEscribiendo(wrapper);
      if (generacion !== generacionChat) return;
      addMessage(text, "bot", null, sugerencias);
    }, totalDelay);
  }

  function quitarEscribiendo(wrapper) {
    wrapper.remove();
    if (activeTypingIndicator === wrapper) activeTypingIndicator = null;
  }

  // Los tres puntos de "está escribiendo"
  function mostrarEscribiendo() {
    if (activeTypingIndicator && activeTypingIndicator.parentNode) {
      activeTypingIndicator.remove();
    }

    const wrapper = document.createElement("div");
    wrapper.className = "message-wrapper bot typing-wrapper";

    const avatar = document.createElement("img");
    avatar.src = "goberna/goberna-isotipo-circular.svg";
    avatar.onerror = function() { this.onerror = null; this.src = "goberna/goberna-isotipo.png"; };
    avatar.className = "bot-avatar-img";
    avatar.alt = "Goberna";

    const indicator = document.createElement("div");
    indicator.className = "typing-indicator";
    indicator.innerHTML = "<span></span><span></span><span></span>";

    wrapper.appendChild(avatar);
    wrapper.appendChild(indicator);
    chatBox.appendChild(wrapper);
    activeTypingIndicator = wrapper;

    setTimeout(() => {
      chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });
    }, 50);

    return wrapper;
  }

// ================= CONSULTA ESTADO DE CUENTA (GOOGLE SHEET) =================
async function consultarEstadoCuenta(dni, nombre) {

  if (cargandoEstadoCuenta) return;
  cargandoEstadoCuenta = true;

  addMessage("🔎 Consultando estado de cuenta...", "bot");

  const generacion = generacionChat;
  try {
    // 🚀 Consulta a través del servidor backend protegido
    const resp = await fetch(`/api/chat?dni=${encodeURIComponent(dni)}&nombre=${encodeURIComponent(nombre)}`);
    const data = await resp.json();
    if (generacion !== generacionChat) {
      cargandoEstadoCuenta = false;
      return;
    }

    if (data.error) {
      addMessage("❌ No se encontró información del contribuyente.", "bot");
      cargandoEstadoCuenta = false;
      return;
    }

    // ✅ Guardamos los datos para el PDF
    ultimoEstadoCuenta = data;

    contextoAtencion = {
      area: "Rentas",
      subarea: "Subgerencia de Recaudación y Control",
      tramite: "Consulta de Estado de Cuenta",
      ticket: "",
      detalle: `Contribuyente: ${data.nombre_contribuyente || ''} | DNI: ${sanitizarDatosSensibles(dni)}`
    };
    usuarioRealizoAccion = true;
    reiniciarTemporizadorInactividad();

    addMessage(
      `💰 Contribuyente: ${data.nombre_contribuyente}\nTotal pendiente: S/ ${data.total}`,
      "bot"
    );

    addMessage("📄 Escribe 9 para descargar tu estado de cuenta en PDF.", "bot");

    setTimeout(() => {
      const csatHtml = window.obtenerHtmlEstrellas("¿Cómo calificarías la consulta de tu estado de cuenta?");
      addBotMessageWithDelay(csatHtml, 400);
    }, 1600);

  } catch (e) {
    if (generacion !== generacionChat) {
      cargandoEstadoCuenta = false;
      return;
    }
    addMessage("❌ Error al consultar el servidor.", "bot");
  }

  cargandoEstadoCuenta = false;
}
  input.addEventListener("keydown", function (e) {
    // Si estamos en el paso de ingresar número de teléfono/celular (paso 5)
    if (datosSolicitud && datosSolicitud.paso === 5) {
      const teclasPermitidas = ["Backspace", "Tab", "Enter", "Delete", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
      if (teclasPermitidas.includes(e.key) || e.ctrlKey || e.metaKey) {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          window.sendMessage();
        }
        return;
      }
      // Bloquear teclas que no sean dígitos del 0 al 9 o si ya alcanzó los 9 números
      const soloDigitos = (this.value || "").replace(/\D/g, "");
      if (!/^[0-9]$/.test(e.key) || (soloDigitos.length >= 9 && this.selectionStart === this.selectionEnd)) {
        e.preventDefault();
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      window.sendMessage();
    }
  });

  // Auto-expandir textarea — como WhatsApp, corrigiendo colapso en vacío
  input.addEventListener("input", function () {
    // Si estamos en el paso de teléfono/celular (paso 5), restringir estrictamente a 9 dígitos numéricos
    if (datosSolicitud && datosSolicitud.paso === 5) {
      const filtrado = this.value.replace(/\D/g, "").slice(0, 9);
      if (this.value !== filtrado) {
        this.value = filtrado;
      }
    }

    if (!this.value.trim()) {
      this.style.height = "43px";
      this.style.overflowY = "hidden";
      return;
    }
    this.style.height = "43px";                    // colapsa temporal para recalcular
    const alto = this.scrollHeight;
    if (alto <= 130) {
      this.style.height = alto + "px";             // crece hacia abajo
      this.style.overflowY = "hidden";
    } else {
      this.style.height = "130px";                 // tope: scroll interno
      this.style.overflowY = "auto";
    }
  });

  if (sendButton) {
    sendButton.addEventListener("click", function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      window.sendMessage();
    });
  }
  // ================= CONVERSACIÓN =================
  // Las frases están en "Palabras clave.js" y la forma de entenderlas en "Cerebro.js"
  let memoriaNavegador = null;
  try { memoriaNavegador = window.localStorage; } catch (e) { /* navegador sin almacenamiento */ }
  const cerebro = window.CerebroChat.crear({
    conocimiento: window.chatConocimiento,
    fichas: window.chatMenus,
    almacen: memoriaNavegador
  });
  const idDeMenu = new Map(Object.entries(window.chatMenus).map(([id, ficha]) => [ficha, id]));
  let encuestaOfrecida = false;

  function usarTecladoTexto() {
    if (!input) return;
    input.setAttribute("inputmode", "text");
    input.setAttribute("type", "text");
    input.removeAttribute("pattern");
    input.removeAttribute("maxlength");
    input.placeholder = "Escribe aquí...";
  }

  // Deja de esperar datos (DNI, nombre, ticket o formulario)
  function terminarPasoActual() {
    esperandoDNI = false;
    esperandoNombre = false;
    esperandoTextoLibre = false;
    esperandoTicket = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;
    usarTecladoTexto();
  }

  function pedirDNI() {
    esperandoDNI = true;
    if (input) {
      input.setAttribute("inputmode", "numeric");
      input.setAttribute("pattern", "[0-9]*");
      input.setAttribute("type", "tel");
    }
    programarEnChat(() => {
      addBotMessageWithDelay("🔐 Ingresa tu DNI para consultar tu estado de cuenta:", 500);
    }, 550);
  }

  function abrirTramite({ ruta, intro }) {
    terminarPasoActual();
    menuStack = [];
    currentMenu = window.chatMenus.menuAreas;
    ruta.forEach(id => {
      menuStack.push(currentMenu);
      currentMenu = window.chatMenus[id];
    });
    actualizarContextoAtencion(currentMenu);

    // Los menús se muestran tal cual para conservar sus botones
    if (intro && !findMenuConfig(currentMenu)) {
      addBotMessageWithDelay(intro + "\n\n" + currentMenu, 500, []);
    } else {
      addBotMessageWithDelay(currentMenu, 500);
    }

    if (currentMenu === window.chatMenus.rentasEstadoCuenta) pedirDNI();

    if (menusTextoLibre.has(currentMenu)) {
      esperandoTextoLibre = true;
      actualizarBotonAdjuntar(true);
      datosSolicitud.paso = 1;
      programarEnChat(() => {
        addBotMessageWithDelay("📌 Ingresa tu nombre completo:", 500);
      }, 550);
    }
  }

  function volverAtras(alInicio) {
    terminarPasoActual();
    cargandoEstadoCuenta = false;

    let menuAnterior = null;
    while (!alInicio && menuStack.length > 0) {
      menuAnterior = menuStack.pop();
      if (!menusSinMostrar.has(menuAnterior)) break;
      menuAnterior = null;
    }

    if (menuAnterior) {
      currentMenu = menuAnterior;
      cerebro.notarTema(idDeMenu.get(currentMenu));
      addBotMessageWithDelay(currentMenu, 500);
      if (currentMenu === window.chatMenus.rentasEstadoCuenta) pedirDNI();
      return;
    }
    currentMenu = window.chatMenus.menuAreas;
    menuStack = [];
    resetearContextoAtencion("volver");
    addBotMessageWithDelay(
      "👋 De vuelta al inicio. ¿En qué más te puedo ayudar?\n\n" +
      "💰 Rentas  |  📜 Registro Civil  |  🧹 Limpieza\n" +
      "⚖️ Fiscalización  |  🚍 Transporte\n\n" +
      "✍️ Escribe lo que necesitas.", 600);
  }

  function mostrarRespuesta(r) {
    if (r.tipo === "tramite") return abrirTramite(r);
    if (r.tipo === "volver") return volverAtras(r.inicio);
    if (r.tipo === "ticket") {
      terminarPasoActual();
      return window.consultarEstadoTicket(r.codigo);
    }
    addBotMessageWithDelay(r.texto, 500, r.sugerencias);
    // Al despedirse se pide la calificación, una sola vez por conversación
    if (r.despedida && !encuestaOfrecida) {
      encuestaOfrecida = true;
      if (!contextoAtencion.ticket && currentMenu === window.chatMenus.menuAreas) resetearContextoAtencion("menuAreas");
      programarEnChat(() => {
        addBotMessageWithDelay(window.obtenerHtmlEstrellas("¿Cómo calificarías la atención de hoy?"), 400);
      }, 1200);
    }
  }

  // ================= IA LOCAL =================
  // Cuando el cerebro no entiende, contesta al instante como siempre y ofrece un botón para preguntarle a la IA,
  // que tarda. Si no está instalada, el botón no aparece
  let iaDisponible = false;
  let preguntaAnteriorIA = "";
  let temasIA = new Set(); // palabras de los temas enseñados en ia/conocimiento
  fetch("/api/ia").then(r => r.json()).then(d => { iaDisponible = d.disponible === true; temasIA = new Set(d.temas); }).catch(() => {});

  function ofrecerIA(texto, respuesta) {
    if (!iaDisponible) return false;
    const palabras = window.CerebroChat.normalizar(texto).split(" ");
    if (respuesta.dudo) return palabras.length > 2;
    return respuesta.tipo === "texto" && palabras.some(p => temasIA.has(window.CerebroChat.clave(p)));
  }

  async function responderConIA(pregunta) {
    const generacion = generacionChat;
    addMessage("Déjame revisarlo, puedo tardar medio minuto. 🔎", "bot", null, []);
    const escribiendo = mostrarEscribiendo();
    let r = null;
    try {
      const resp = await fetch("/api/ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: pregunta.slice(0, 400), anterior: preguntaAnteriorIA }),
        signal: AbortSignal.timeout(75000)
      });
      r = await resp.json();
    } catch (e) { /* se trata igual que no saber */ }
    quitarEscribiendo(escribiendo);
    if (generacion !== generacionChat) return;
    if (!r || !r.ok || !r.texto) {
      addMessage(`Tampoco encontré eso en la información que tengo, y prefiero no inventarlo. 🙏 Te lo pueden aclarar en la central: 📞 **${window.chatConocimiento.contacto.central}**.`, "bot", null, []);
      return;
    }
    preguntaAnteriorIA = pregunta.slice(0, 200);
    cerebro.atendidoPorIA();
    addMessage(r.texto.replace(/[<>]/g, "") + "\n\n🤖 *Respuesta de IA: confirma lo importante en la central.*", "bot", null,
      (r.tramites || []).map(t => ({ texto: t.nombre, tema: t.id })));
  }

  const PREGUNTA_DEL_PASO = {
    1: "📌 Para seguir con tu solicitud, ingresa tu nombre completo:",
    2: "🏠 Para seguir con tu solicitud, ingresa tu dirección:",
    3: "📝 Para seguir con tu solicitud, describe brevemente lo que necesitas:"
  };
  const quitarPresentacion = texto => texto.replace(/^\s*(me llamo|mi nombre es|soy|a nombre de)\s+/i, "").trim();

  // En un formulario lo escrito es un dato: solo se interrumpe si el vecino cancela o pregunta algo
  function atenderFormulario(text) {
    if (cerebro.quiereCancelar(text)) {
      terminarPasoActual();
      addBotMessageWithDelay("Listo, cancelé la solicitud y no se registró nada. 😊 ¿Qué más necesitas?", 400, []);
      return;
    }
    const paso = datosSolicitud.paso;
    const esDato = paso === 1 ? cerebro.pareceNombre(quitarPresentacion(text)) : !(PREGUNTA_DEL_PASO[paso] && /[?¿]/.test(text));
    if (esDato) {
      processLocalMessage(paso === 1 ? quitarPresentacion(text) : text);
      return;
    }
    const r = cerebro.responder(text);
    if (r && r.tipo !== "texto") return mostrarRespuesta(r);
    addBotMessageWithDelay((r && !r.dudo ? (r.breve || r.texto) + "\n\n" : "") + PREGUNTA_DEL_PASO[paso] + "\n(o escribe *\"cancelar\"*)", 500, []);
  }

  function atenderDNI(text) {
    const dni = text.replace(/(\d)[\s.-]+(?=\d)/g, "$1").match(/(?:^|\D)(\d{8})(?!\d)/);
    if (dni) {
      dniTemporal = dni[1];
      esperandoDNI = false;
      esperandoNombre = true;
      usarTecladoTexto();
      addBotMessageWithDelay("📝 Ingresa tu nombre completo:", 500);
      return;
    }
    if (cerebro.quiereCancelar(text)) {
      terminarPasoActual();
      addBotMessageWithDelay("De acuerdo, lo dejamos ahí. 😊 ¿Qué más necesitas?", 400, []);
      return;
    }
    if (/^[\d\s.-]+$/.test(text)) {
      addBotMessageWithDelay("❌ El DNI debe tener 8 dígitos y escribiste " + text.replace(/\D/g, "").length + ". Revísalo e inténtalo de nuevo.", 400);
      return;
    }
    if (/\bdni\b/i.test(text)) {
      addBotMessageWithDelay("Necesito el DNI del titular solo para buscar su estado de cuenta en el sistema municipal. Escribe los 8 dígitos o *\"cancelar\"* si prefieres otra cosa.", 400, []);
      return;
    }
    const r = cerebro.responder(text);
    if (r && !r.dudo) return mostrarRespuesta(r);
    addBotMessageWithDelay("Para ver la deuda necesito el DNI del titular (8 dígitos). Si prefieres otra cosa, escribe *\"cancelar\"*.", 400, []);
  }

  // Estrellas y botones de sugerencia. Se escuchan desde la caja porque el filtro anti-scripts quita los onclick de
  // los mensajes, y para que sigan funcionando al recuperar la conversación
  chatBox.addEventListener("click", function (e) {
    const estrella = e.target.closest && e.target.closest(".csat-btn[data-estrellas]");
    if (estrella) {
      const tarjeta = estrella.closest(".chat-csat-card");
      window.calificarAtencion(Number(estrella.dataset.estrellas), e, tarjeta && tarjeta.id);
      return;
    }
    const boton = e.target.closest && e.target.closest(".inline-option-btn[data-tema], .inline-option-btn[data-accion], .inline-option-btn[data-ia]");
    if (!boton || activeTypingIndicator || window.isSendingMessage) return;
    usuarioRealizoAccion = true;
    reiniciarTemporizadorInactividad();
    if (boton.dataset.ia) {
      addMessage(boton.innerText.trim(), "user");
      responderConIA(boton.dataset.ia);
      return;
    }
    if (boton.dataset.accion) {
      if (boton.dataset.sobre) cerebro.notarTema(boton.dataset.sobre);
      input.value = boton.dataset.accion;
      window.sendMessage();
      return;
    }
    const r = cerebro.elegir(boton.dataset.tema);
    if (!r) return;
    addMessage(boton.innerText.trim(), "user");
    mostrarRespuesta(r);
    registrarEventoTelemetria({ tipo: "clic_menu", accion: "Selección: " + boton.innerText.trim(), texto: boton.innerText.trim() });
  });

 // ================= ENVÍO MENSAJE =================
window.sendMessage = function (skipUserRender = false) {
  if (typeof skipUserRender === "object" && skipUserRender !== null) {
    if (skipUserRender.preventDefault) skipUserRender.preventDefault();
    if (skipUserRender.stopPropagation) skipUserRender.stopPropagation();
    skipUserRender = false;
  }

  // Candado de idempotencia (estándar de seguridad www_app)
  if (window.isSendingMessage) return;
  // Si el asistente aún está escribiendo, el mensaje espera su turno en vez de perderse
  if (activeTypingIndicator) {
    programarEnChat(() => window.sendMessage(skipUserRender), 150);
    return;
  }

  const rawText = input.value;
  // Sanitización estricta anti-scripts (estándar www_app: nunca enviar <script> ni vectores XSS)
  const text = sanitizarEntradaUsuario(rawText);
  const msg = text.toLowerCase();
  if (!text) {
    input.value = "";
    return;
  }

  // Activar candado de idempotencia
  window.isSendingMessage = true;
  const sendBtn = document.getElementById("send-button");
  if (sendBtn) {
    sendBtn.classList.add("btn-locked");
    sendBtn.setAttribute("disabled", "true");
  }
  setTimeout(() => {
    window.isSendingMessage = false;
    if (sendBtn) {
      sendBtn.classList.remove("btn-locked");
      sendBtn.removeAttribute("disabled");
    }
  }, 450);

  usuarioRealizoAccion = true;
  reiniciarTemporizadorInactividad();

  // Registrar telemetría de consulta / pregunta al segundo
  registrarEventoTelemetria({
    tipo: 'consulta',
    accion: 'Pregunta enviada por vecino',
    texto: text,
    area: (typeof contextoAtencion !== 'undefined' && contextoAtencion.area) ? contextoAtencion.area : 'General',
    tramite: (typeof contextoAtencion !== 'undefined' && contextoAtencion.tramite) ? contextoAtencion.tramite : 'Consulta'
  });

  // Comando directo para alternar Modo Día / Modo Oscuro por texto
  const esComandoTema = (
    msg === "modo dia" || msg === "modo día" || msg === "modo claro" ||
    msg === "tema claro" || msg === "tema dia" || msg === "tema día" ||
    msg === "modo oscuro" || msg === "modo noche" || msg === "tema oscuro" ||
    msg === "tema noche" || msg === "cambiar tema" || msg === "cambiar a modo dia" ||
    msg === "cambiar a modo oscuro"
  );
  if (esComandoTema) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    const quiereDia = (msg.includes("dia") || msg.includes("día") || msg.includes("claro"));
    const quiereOscuro = (msg.includes("oscuro") || msg.includes("noche"));
    const widget = document.getElementById("chat-widget");
    const esDiaActual = widget && widget.classList.contains("light-mode");

    if (quiereDia || (!quiereOscuro && !esDiaActual)) {
      if (!esDiaActual && window.toggleModoDiaOscuro) window.toggleModoDiaOscuro();
      addBotMessageWithDelay("☀️ **Modo Día activado**. La interfaz se ha adaptado a tonos claros institucionales con alto contraste para una lectura diurna óptima. Puedes volver al modo oscuro cuando desees.", 400);
    } else {
      if (esDiaActual && window.toggleModoDiaOscuro) window.toggleModoDiaOscuro();
      addBotMessageWithDelay("🌙 **Modo Oscuro activado**. La interfaz ha regresado al diseño institucional Goberna Deep Navy de alta tecnología. Puedes volver al modo día cuando desees.", 400);
    }
    return;
  }

  const esNavegacion = (text === "0" || msg === "volver" || msg === "menu" || msg === "menú");

  // ✅ 1️⃣ PRIMERO verificar si es navegación para cancelar o retroceder
  if (esNavegacion) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    volverAtras(false);
    return;
  }

  // 🎟️ 1.5️⃣ SI ESTÁ ESPERANDO CÓDIGO DE TICKET (los códigos siempre llevan algún número)
  if (esperandoTicket) {
    esperandoTicket = false;
    const codigo = text.match(/\bMCLR-[\d-]+|(?=[a-z]*\d)[a-z0-9]{1,15}(?![a-z0-9])/i);
    if (codigo && text.trim().split(/\s+/).length <= 5) {
      if (!skipUserRender) addMessage(text, "user");
      input.value = "";
      input.style.height = "43px";
      setTimeout(() => input.focus(), 50);
      window.consultarEstadoTicket(codigo[0]);
      return;
    }
  }

  // 🎟️ 1.7️⃣ CÓDIGO CON ALMOHADILLA DIRECTO (ej: #20, #TK48X)
  if (/^#[a-z0-9]+/i.test(text.trim())) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);
    window.consultarEstadoTicket(text.trim());
    return;
  }

  // ✅ 2️⃣ AQUÍ VA EL PDF (ANTES de validar DNI)
  if (text === "9" && ultimoEstadoCuenta) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);
    generarPDF(ultimoEstadoCuenta);
    programarEnChat(() => {
      const csatHtml = window.obtenerHtmlEstrellas("¿Cómo calificarías la descarga de tu estado de cuenta en PDF?");
      addBotMessageWithDelay(csatHtml, 400);
    }, 1500);
    return;
  }

  if (!skipUserRender) addMessage(text, "user");
  input.value = "";
  input.style.height = "43px";
  setTimeout(() => input.focus(), 50);

  // 🔐 3️⃣ Datos que se están pidiendo
  if (esperandoDNI) return atenderDNI(text);

  if (esperandoNombre) {
    if (cerebro.quiereCancelar(text)) {
      terminarPasoActual();
      addBotMessageWithDelay("De acuerdo, lo dejamos ahí. 😊 ¿Qué más necesitas?", 400, []);
      return;
    }
    const nombreBuscado = quitarPresentacion(text);
    if (!cerebro.pareceNombre(nombreBuscado)) {
      addBotMessageWithDelay("Necesito el nombre completo del titular para buscar su cuenta. Escríbelo, o *\"cancelar\"* si prefieres otra cosa.", 400, []);
      return;
    }
    esperandoNombre = false;
    consultarEstadoCuenta(dniTemporal, nombreBuscado);
    return;
  }

  // 📝 4️⃣ Formulario en curso
  if (esperandoTextoLibre) return atenderFormulario(text);

  // 🔢 5️⃣ Opciones propias del menú abierto y calificación con números
  const enRentas = [window.chatMenus.menuRentas, window.chatMenus.rentasServicios, window.chatMenus.rentasRequisitos].includes(currentMenu);
  const esOpcionDelMenu = (enRentas && (msg === "servicios" || msg === "requisitos")) ||
    (currentMenu === window.chatMenus.menuFiscalizacion && /^prescripci[oó]n$/.test(msg));
  const esCalificacion = encuestaMostrada && !encuestaRespondida && /^[1-5]$/.test(msg);
  if (esOpcionDelMenu || esCalificacion) return processLocalMessage(text);

  // 🤖 6️⃣ Conversación
  const respuesta = cerebro.responder(text);
  if (respuesta && ofrecerIA(text, respuesta)) {
    mostrarRespuesta({ ...respuesta, sugerencias: [...(respuesta.sugerencias || []), { texto: "✨ Preguntar a la IA", ia: text }] });
  } else if (respuesta) mostrarRespuesta(respuesta);
  else processLocalMessage(text);
};

  function processLocalMessage(text) {
    if (menusTextoLibre.has(currentMenu)) {
      if (text === "0") {
        currentMenu = menuStack.length ? menuStack.pop() : window.chatMenus.menuAreas;
        esperandoTextoLibre = false;
        actualizarBotonAdjuntar(false);
        addBotMessageWithDelay(currentMenu, 500);
        return;
      }

      let paso = datosSolicitud.paso || 0;
      actualizarBotonAdjuntar(true);

      switch (paso) {
        case 0:
          addBotMessageWithDelay("📌 Ingresa tu nombre completo:", 500);
          datosSolicitud.paso = 1;
          return;
        case 1:
          datosSolicitud.nombre = text;
          addBotMessageWithDelay('🏠 Ingresa tu dirección o presiona el botón <span class="badge-pin-prompt" title="Botón de ubicación"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></span> (abajo, al costado del clip 📎) para compartir tu ubicación:', 500);
          datosSolicitud.paso = 2;
          return;
        case 2:
          datosSolicitud.direccion = text;
          addBotMessageWithDelay("📝 Describe brevemente tu solicitud o el tipo de residuo:", 500);
          datosSolicitud.paso = 3;
          return;

        case 3:
          datosSolicitud.descripcion = text;
          addBotMessageWithDelay("📸 Adjunta una foto con el clip 📎 (o escribe \"omitir\" si no tienes):", 500);
          datosSolicitud.paso = 4;
          return;

        case 4:
          // El vecino escribió texto en vez de adjuntar foto por clip
          if (!/^(omitir|omite|no|no tengo( foto| una foto)?|sin foto|despu[eé]s)$/i.test(text.trim())) {
            if (!datosSolicitud.fotoNombre) {
              datosSolicitud.fotoTexto = text;
            }
          }
          addBotMessageWithDelay("📞 Ingresa tu número de teléfono o celular de contacto:", 500);
          datosSolicitud.paso = 5;
          if (input) {
            input.setAttribute("inputmode", "numeric");
            input.setAttribute("pattern", "[0-9]*");
            input.setAttribute("type", "tel");
            input.setAttribute("maxlength", "9");
            input.placeholder = "Ingresa 9 dígitos (ej: 987654321)";
            input.focus();
          }
          return;

        case 5:
          const telLimpio = text.replace(/\D/g, "");
          if (telLimpio.length !== 9) {
            addBotMessageWithDelay("⚠️ Por favor ingresa un número de teléfono o celular válido de exactamente 9 dígitos:", 400);
            if (input) {
              input.setAttribute("inputmode", "numeric");
              input.setAttribute("pattern", "[0-9]*");
              input.setAttribute("type", "tel");
              input.setAttribute("maxlength", "9");
              input.placeholder = "Ingresa 9 dígitos (ej: 987654321)";
              input.focus();
            }
            return;
          }

          if (enviandoFormulario) return;
          enviandoFormulario = true;

          input.disabled = true;
          if (sendButton) sendButton.disabled = true;

          datosSolicitud.contacto = telLimpio;

          // Restaurar teclado normal de texto y quitar restricción de tamaño
          if (input) {
            input.setAttribute("inputmode", "text");
            input.removeAttribute("pattern");
            input.removeAttribute("maxlength");
            input.setAttribute("type", "text");
            input.placeholder = "Escribe un mensaje...";
          }

          // Mapeo de subárea y servicio exactos
          const mapaOtrosServicios = new Map([
            [window.chatMenus.limpiezaCorteGrass, "Corte de grass"],
            [window.chatMenus.limpiezaMantenimientoJardines, "Mantenimiento de jardines"],
            [window.chatMenus.limpiezaSiembraEspecies, "Siembra de especies herbáceas"],
            [window.chatMenus.limpiezaPodaArboles, "Poda de árboles en jardines frontales"],
            [window.chatMenus.limpiezaVentaTroncos, "Venta de troncos y ramas"],
            [window.chatMenus.limpiezaBaldeo, "Baldeo, limpieza y desinfección"],
            [window.chatMenus.limpiezaTechos, "Limpieza de techos y eliminación de trastos"]
          ]);

          let subareaEnvio = "Solicitud de Servicio";
          let servicioEnvio = datosSolicitud.servicio || menuNames.get(currentMenu) || "Otros Servicios";

          if (mapaOtrosServicios.has(currentMenu)) {
            subareaEnvio = "Solicitud de Servicio";
            servicioEnvio = mapaOtrosServicios.get(currentMenu);
          } else if (currentMenu === window.chatMenus.limpiezaReciclaReciclables) {
            subareaEnvio = "Programa Recicla";
            servicioEnvio = "Residuos Reciclables";
          } else if (currentMenu === window.chatMenus.limpiezaReciclaOrganicos) {
            subareaEnvio = "Programa Recicla";
            servicioEnvio = "Residuos Orgánicos";
          } else if (currentMenu === window.chatMenus.limpiezaDesmontes) {
            subareaEnvio = "Solicitud de Servicio";
            servicioEnvio = "Recojo de Desmontes";
          }

          // Generación de Ticket Aleatorio de máx 5 caracteres (mezcla de letras y números) independiente de la ID
          const charsLetras = "ABCDEFGHJKLMNPQRSTUVWXYZ";
          const charsNumeros = "23456789";
          const poolChars = charsLetras + charsNumeros;
          let ticketAleatorio = "";
          ticketAleatorio += charsLetras.charAt(Math.floor(Math.random() * charsLetras.length));
          ticketAleatorio += charsNumeros.charAt(Math.floor(Math.random() * charsNumeros.length));
          for (let i = 2; i < 5; i++) {
            ticketAleatorio += poolChars.charAt(Math.floor(Math.random() * poolChars.length));
          }
          ticketAleatorio = ticketAleatorio.split('').sort(() => 0.5 - Math.random()).join('');

          // ID numérico correlativo independiente
          const idCorrelativo = Math.floor(1000 + Math.random() * 9000);

          const dirTexto = datosSolicitud.direccion || (datosSolicitud.mapsUrl ? `GPS: ${datosSolicitud.mapsUrl}` : "Carmen de la Legua Reynoso");
          
          let dirVisual = datosSolicitud.direccion || "Carmen de la Legua Reynoso";
          if (dirVisual.includes("maps.google.com") || dirVisual.startsWith("GPS:")) {
            dirVisual = "📍 Ubicación compartida por GPS";
          }

          // Registrar en Google Sheets (con ID y N° TICKET como columnas separadas)
          enviarDatosGoogleSheet({
            ticket: ticketAleatorio,
            id: idCorrelativo,
            area: "Limpieza Pública",
            subarea: subareaEnvio,
            servicio: servicioEnvio,
            nombre: datosSolicitud.nombre || "Vecino",
            direccion: dirTexto,
            descripcion: datosSolicitud.descripcion || "",
            contacto: datosSolicitud.contacto || "",
            mapsUrl: datosSolicitud.mapsUrl || "",
            gps: datosSolicitud.mapsUrl || "",
            foto: datosSolicitud.fotoAdjunta || datosSolicitud.fotoNombre || datosSolicitud.fotoTexto || "Sin foto"
          });

          // Registrar en Dashboard local
          try {
            fetch("/api/solicitudes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: idCorrelativo,
                ticket: ticketAleatorio,
                tipo_servicio: servicioEnvio,
                nombre: datosSolicitud.nombre || "Vecino",
                direccion: dirTexto,
                detalle: datosSolicitud.descripcion || "",
                contacto: datosSolicitud.contacto || "",
                foto: datosSolicitud.fotoAdjunta || datosSolicitud.fotoNombre || "Sin foto",
                estado: "Pendiente",
                subgerencia: "Limpieza"
              })
            }).catch(() => {});
          } catch (e) {}

          // Actualizar contexto con el ticket y trámite
          contextoAtencion = {
            area: "Limpieza Pública",
            subarea: subareaEnvio || "Servicios a la Ciudad",
            tramite: servicioEnvio,
            ticket: ticketAleatorio,
            areaRealTicket: "Limpieza Pública",
            servicioRealTicket: servicioEnvio,
            origen: "Registro de Solicitud",
            detalle: `Solicitante: ${datosSolicitud.nombre || 'Vecino'} | Lugar: ${dirVisual}`
          };
          usuarioRealizoAccion = true;
          reiniciarTemporizadorInactividad();

          const ticketMensaje = 
            `🎉 ¡Tu solicitud ha sido registrada exitosamente!\n\n` +
            `📋 **N° de Ticket:** ${ticketAleatorio}\n` +
            `🔧 **Trámite:** ${servicioEnvio}\n` +
            `👤 **Solicitante:** ${datosSolicitud.nombre || 'Vecino'}\n` +
            `📍 **Lugar:** ${dirVisual}\n` +
            `🟢 **Estado:** Registrado en el sistema municipal\n\n` +
            `💡 *Guarda tu número de ticket (**${ticketAleatorio}**). Puedes consultar su estado en cualquier momento escribiendo "ticket".* 🏛️`;

          addBotMessageWithDelay(ticketMensaje, 500);

          programarEnChat(() => {
            const csatHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la atención de tu ticket #${ticketAleatorio}?`);
            addBotMessageWithDelay(csatHtml, 400);
          }, 1400);

          setTimeout(() => {
            enviandoFormulario = false;
            input.disabled = false;
            if (sendButton) sendButton.disabled = false;
          }, 2400);

          // 🔁 RESET
          datosSolicitud = {};
          esperandoTextoLibre = false;
          actualizarBotonAdjuntar(false);

          // ⬅️ REGRESAR AL MENÚ ANTERIOR (LIMPIEZA, NO ÁREAS)
          currentMenu = menuStack.length
            ? menuStack.pop()
            : window.chatMenus.menuLimpieza;

          // No enviar currentMenu automáticamente para no tapar la encuesta de satisfacción.
          // El menú se desplegará cuando el usuario califique, escriba un mensaje o solicite "volver".
          return;

      }

      return;
    }

    // ℹ️ Si no es formulario y no es número, igual intentar getLocalResponse (puede ser texto)
    // Si no hay coincidencia, se mostrará error más abajo

    const response = getLocalResponse(text);

    if (response === "TICKET_HANDLED") {
      return; // Consulta de ticket atendida
    }

    if (response) {
      // Si navegamos a limpiezaServicioBase, mostrar el nombre del servicio arriba
      if (currentMenu === window.chatMenus.limpiezaServicioBase && datosSolicitud.servicio) {
        addMessage("🔧 Servicio: " + datosSolicitud.servicio, "bot");
      }
      addBotMessageWithDelay(response, 500);

      if (currentMenu === window.chatMenus.rentasEstadoCuenta) {
        esperandoDNI = true;
        if (input) {
          input.setAttribute("inputmode", "numeric");
          input.setAttribute("pattern", "[0-9]*");
          input.setAttribute("type", "tel");
        }
        programarEnChat(() => {
          addBotMessageWithDelay("🔐 Ingresa tu DNI para consultar tu estado de cuenta:", 500);
        }, 550);
      }
    } else {
      addBotMessageWithDelay("Esa opción no la tengo aquí. 🤔 Mejor cuéntame con palabras qué necesitas, por ejemplo: *\"quiero saber cuánto debo\"*.", 500, []);
    }
  }

  function navigate(nextMenu) {
  menuStack.push(currentMenu);
  currentMenu = nextMenu;
  cerebro.notarTema(idDeMenu.get(currentMenu));

  if (menusTextoLibre.has(currentMenu)) {
    esperandoTextoLibre = true;
    actualizarBotonAdjuntar(true);
    datosSolicitud.paso = 0;

    // 👇 INICIAR FORMULARIO AUTOMÁTICAMENTE
    programarEnChat(() => {
      addMessage("📌 Ingresa tu nombre completo:", "bot");
      datosSolicitud.paso = 1;
    }, 300);
  }

  return currentMenu;
}

  function getLocalResponse(text) {
    const clean = (text || "").toLowerCase().trim();

    // Detección directa de número de ticket o consulta de estado
    if (esperandoTicket) {
      const esComandoMenu = [
        "limpieza", "limpieza publica", "limpieza pública", 
        "rentas", "registro civil", "fiscalizacion", "fiscalización", 
        "transporte", "menu", "menú", "inicio", "volver", "atras", "atrás", 
        "salir", "hola", "ayuda", "poda", "arbol", "árbol", "basura", "desmonte", "recicla",
        "0", "1", "2", "3", "4", "5", "6"
      ].includes(clean) || clean.includes(" ") || (clean.length > 15 && !clean.startsWith("mclr"));

      esperandoTicket = false;
      if (!esComandoMenu) {
        window.consultarEstadoTicket(clean);
        return "TICKET_HANDLED";
      }
    }

    // Si hay una encuesta de satisfacción activa en pantalla y el usuario escribe 1, 2, 3, 4 o 5
    if (typeof encuestaMostrada !== "undefined" && encuestaMostrada && !encuestaRespondida && /^[1-5]$/.test(clean)) {
      window.calificarAtencion(parseInt(clean));
      return "TICKET_HANDLED";
    }

    if (/^mclr-2026-\d+/i.test(clean) || /^mclr-\d+/i.test(clean)) {
      window.consultarEstadoTicket(clean);
      return "TICKET_HANDLED";
    }

    const esConsultaTicket = ["consultar ticket", "ticket", "tickets", "estado de ticket", "consultar estado", "ver ticket", "mi ticket", "buscar ticket", "seguimiento", "revisar ticket"].some(k => clean === k || clean.includes(k)) || (clean === "6" && currentMenu === window.chatMenus.menuAreas);
    if (esConsultaTicket) {
      window.consultarEstadoTicket("");
      return "TICKET_HANDLED";
    }

    if (text === "0") {
      currentMenu = menuStack.length
        ? menuStack.pop()
        : window.chatMenus.menuAreas;
      return currentMenu;
    }
    if (currentMenu === window.chatMenus.menuAreas) {
      const map = {
        "1": window.chatMenus.menuRentas,
        "2": window.chatMenus.menuRegistroCivil,
        "3": window.chatMenus.menuLimpieza,
        "4": window.chatMenus.menuFiscalizacion,
        "5": window.chatMenus.menuTransporte,
        "rentas": window.chatMenus.menuRentas,
        "registro civil": window.chatMenus.menuRegistroCivil,
        "limpieza": window.chatMenus.menuLimpieza,
        "limpieza publica": window.chatMenus.menuLimpieza,
        "fiscalizacion": window.chatMenus.menuFiscalizacion,
        "transporte": window.chatMenus.menuTransporte
      };
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.menuRentas || currentMenu === window.chatMenus.rentasServicios || currentMenu === window.chatMenus.rentasRequisitos) {
      const clean = text.toLowerCase().trim();
      if (clean === "1" && currentMenu === window.chatMenus.menuRentas) return navigate(window.chatMenus.rentasServicios);
      if (clean === "2" && currentMenu === window.chatMenus.menuRentas) return navigate(window.chatMenus.rentasRequisitos);
      if (clean === "servicios" || clean === "servicios rentas") return navigate(window.chatMenus.rentasServicios);
      if (clean === "requisitos" || clean === "requisitos rentas") return navigate(window.chatMenus.rentasRequisitos);
    }
	  
    if (currentMenu === window.chatMenus.rentasServicios) {
      const map = {
        "1": window.chatMenus.rentasEstadoCuenta,
        "2": window.chatMenus.rentasFormatos,
        "3": window.chatMenus.rentasBeneficios,
        "4": window.chatMenus.rentasVecinosPuntuales,
        "estado de cuenta": window.chatMenus.rentasEstadoCuenta,
        "formatos": window.chatMenus.rentasFormatos,
        "beneficios": window.chatMenus.rentasBeneficios,
        "vecinos puntuales": window.chatMenus.rentasVecinosPuntuales
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    // ===== SUBMENÚ REQUISITOS =====
    if (currentMenu === window.chatMenus.rentasRequisitos) {
      const map = {
        "1": window.chatMenus.rentasConstanciaNoDeuda,
        "2": window.chatMenus.rentasTransferenciaPagos,
        "3": window.chatMenus.rentasPrescripcion,
        "4": window.chatMenus.rentasInscribirPropiedad,
        "5": window.chatMenus.rentasRectificacionAutovaluo,
        "6": window.chatMenus.rentasIndependizacion,
        "constancia no adeudo": window.chatMenus.rentasConstanciaNoDeuda,
        "transferencia de pagos": window.chatMenus.rentasTransferenciaPagos,
        "prescripcion": window.chatMenus.rentasPrescripcion,
        "inscribir propiedad": window.chatMenus.rentasInscribirPropiedad,
        "rectificar autovaluo": window.chatMenus.rentasRectificacionAutovaluo,
        "independizacion": window.chatMenus.rentasIndependizacion
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.menuRegistroCivil) {
      const map = {
        "1": window.chatMenus.rcMatrimonioCivil,
        "2": window.chatMenus.rcSeparacionConvencional,
        "3": window.chatMenus.rcDivorcioUlterior,
        "4": window.chatMenus.rcDispensaEdictos,
        "5": window.chatMenus.rcExhibicionEdictos,
        "6": window.chatMenus.rcReprogramacion,
        "matrimonio civil": window.chatMenus.rcMatrimonioCivil,
        "matrimonio": window.chatMenus.rcMatrimonioCivil,
        "separacion convencional": window.chatMenus.rcSeparacionConvencional,
        "separacion": window.chatMenus.rcSeparacionConvencional,
        "divorcio ulterior": window.chatMenus.rcDivorcioUlterior,
        "divorcio": window.chatMenus.rcDivorcioUlterior,
        "dispensa edictos": window.chatMenus.rcDispensaEdictos,
        "dispensa": window.chatMenus.rcDispensaEdictos,
        "exhibicion edictos": window.chatMenus.rcExhibicionEdictos,
        "exhibicion": window.chatMenus.rcExhibicionEdictos,
        "reprogramacion": window.chatMenus.rcReprogramacion,
        "reprogramacion de boda": window.chatMenus.rcReprogramacion
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.menuLimpieza) {
      const map = {
        "1": window.chatMenus.limpiezaRecicla,
        "2": window.chatMenus.limpiezaDesmontes,
        "3": window.chatMenus.limpiezaVivero,
        "4": window.chatMenus.limpiezaCompost,
        "5": window.chatMenus.limpiezaOtrosServicios,
        "programa recicla": window.chatMenus.limpiezaRecicla,
        "recicla": window.chatMenus.limpiezaRecicla,
        "recojo de desmontes": window.chatMenus.limpiezaDesmontes,
        "desmonte": window.chatMenus.limpiezaDesmontes,
        "desmontes": window.chatMenus.limpiezaDesmontes,
        "vivero municipal": window.chatMenus.limpiezaVivero,
        "vivero": window.chatMenus.limpiezaVivero,
        "venta de compost": window.chatMenus.limpiezaCompost,
        "compost": window.chatMenus.limpiezaCompost,
        "otros servicios": window.chatMenus.limpiezaOtrosServicios,
        "otros servicios ambientales": window.chatMenus.limpiezaOtrosServicios
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.limpiezaRecicla) {
      const map = {
        "1": window.chatMenus.limpiezaReciclaReciclables,
        "2": window.chatMenus.limpiezaReciclaOrganicos,
        "3": window.chatMenus.limpiezaEcoparque,
        "residuos reciclables": window.chatMenus.limpiezaReciclaReciclables,
        "reciclables": window.chatMenus.limpiezaReciclaReciclables,
        "residuos organicos": window.chatMenus.limpiezaReciclaOrganicos,
        "organicos": window.chatMenus.limpiezaReciclaOrganicos,
        "ecoparque": window.chatMenus.limpiezaEcoparque,
        "ecoparque yachay mayu": window.chatMenus.limpiezaEcoparque,
        "conocer el ecoparque yachay mayu": window.chatMenus.limpiezaEcoparque
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.limpiezaReciclaInscripcion) {
      const map = {
        "1": window.chatMenus.limpiezaReciclaReciclables,
        "2": window.chatMenus.limpiezaReciclaOrganicos,
        "residuos reciclables": window.chatMenus.limpiezaReciclaReciclables,
        "residuos organicos": window.chatMenus.limpiezaReciclaOrganicos
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.limpiezaOtrosServicios) {
      const map = {
        "1": window.chatMenus.limpiezaCorteGrass,
        "2": window.chatMenus.limpiezaMantenimientoJardines,
        "3": window.chatMenus.limpiezaSiembraEspecies,
        "4": window.chatMenus.limpiezaPodaArboles,
        "5": window.chatMenus.limpiezaVentaTroncos,
        "6": window.chatMenus.limpiezaBaldeo,
        "7": window.chatMenus.limpiezaTechos,
        "corte de grass": window.chatMenus.limpiezaCorteGrass,
        "corte de cesped": window.chatMenus.limpiezaCorteGrass,
        "mantenimiento de jardines": window.chatMenus.limpiezaMantenimientoJardines,
        "jardines": window.chatMenus.limpiezaMantenimientoJardines,
        "siembra de especies herbaceas": window.chatMenus.limpiezaSiembraEspecies,
        "siembra de especies": window.chatMenus.limpiezaSiembraEspecies,
        "siembra": window.chatMenus.limpiezaSiembraEspecies,
        "poda de arboles en jardines frontales": window.chatMenus.limpiezaPodaArboles,
        "poda de arboles": window.chatMenus.limpiezaPodaArboles,
        "poda": window.chatMenus.limpiezaPodaArboles,
        "venta de troncos y ramas": window.chatMenus.limpiezaVentaTroncos,
        "venta de troncos": window.chatMenus.limpiezaVentaTroncos,
        "troncos": window.chatMenus.limpiezaVentaTroncos,
        "ramas": window.chatMenus.limpiezaVentaTroncos,
        "baldeo limpieza y desinfeccion": window.chatMenus.limpiezaBaldeo,
        "baldeo, limpieza y desinfección": window.chatMenus.limpiezaBaldeo,
        "baldeo": window.chatMenus.limpiezaBaldeo,
        "desinfeccion": window.chatMenus.limpiezaBaldeo,
        "limpieza de techos y eliminacion de trastos": window.chatMenus.limpiezaTechos,
        "limpieza de techos y eliminación de trastos": window.chatMenus.limpiezaTechos,
        "limpieza de techos": window.chatMenus.limpiezaTechos,
        "trastos": window.chatMenus.limpiezaTechos
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) {
        return navigate(map[clean] || map[text]);
      }
    }

    if (currentMenu === window.chatMenus.limpiezaDesmontes) return window.chatMenus.limpiezaDesmontes;
    if (currentMenu === window.chatMenus.limpiezaVivero) return window.chatMenus.limpiezaVivero;
    if (currentMenu === window.chatMenus.limpiezaCompost) return window.chatMenus.limpiezaCompost;
    if (currentMenu === window.chatMenus.limpiezaCorteGrass) return window.chatMenus.limpiezaCorteGrass;
    if (currentMenu === window.chatMenus.limpiezaMantenimientoJardines) return window.chatMenus.limpiezaMantenimientoJardines;
    if (currentMenu === window.chatMenus.limpiezaSiembraEspecies) return window.chatMenus.limpiezaSiembraEspecies;
    if (currentMenu === window.chatMenus.limpiezaPodaArboles) return window.chatMenus.limpiezaPodaArboles;
    if (currentMenu === window.chatMenus.limpiezaVentaTroncos) return window.chatMenus.limpiezaVentaTroncos;
    if (currentMenu === window.chatMenus.limpiezaBaldeo) return window.chatMenus.limpiezaBaldeo;
    if (currentMenu === window.chatMenus.limpiezaTechos) return window.chatMenus.limpiezaTechos;

    if (currentMenu === window.chatMenus.menuFiscalizacion) {
      const map = {
        "1": window.chatMenus.fiscalizacionA,
        "2": window.chatMenus.fiscalizacionC,
        "3": window.chatMenus.fiscalizacionB,
        "multa": window.chatMenus.fiscalizacionA,
        "fraccionamiento": window.chatMenus.fiscalizacionA,
        "pago y fraccionamiento de multas": window.chatMenus.fiscalizacionA,
        "reconsideracion": window.chatMenus.fiscalizacionC,
        "reconsideración": window.chatMenus.fiscalizacionC,
        "apelacion": window.chatMenus.fiscalizacionC,
        "apelación": window.chatMenus.fiscalizacionC,
        "recursos de reconsideracion / apelacion": window.chatMenus.fiscalizacionC,
        "prescripcion de sanciones": window.chatMenus.fiscalizacionB,
        "prescripción de sanciones": window.chatMenus.fiscalizacionB,
        "prescripcion multa": window.chatMenus.fiscalizacionB,
        "prescripción multa": window.chatMenus.fiscalizacionB,
        "prescripcion": window.chatMenus.fiscalizacionB,
        "prescripción": window.chatMenus.fiscalizacionB
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }

    if (currentMenu === window.chatMenus.menuTransporte) {
      const map = {
        "1": window.chatMenus.transporteA,
        "2": window.chatMenus.transporteB,
        "3": window.chatMenus.transporteC,
        "4": window.chatMenus.transporteD,
        "5": window.chatMenus.transporteE,
        "6": window.chatMenus.transporteF,
        "7": window.chatMenus.transporteG,
        "8": window.chatMenus.transporteH,
        "permiso de operacion": window.chatMenus.transporteA,
        "permiso taxi": window.chatMenus.transporteA,
        "renovacion permiso": window.chatMenus.transporteB,
        "renovación permiso": window.chatMenus.transporteB,
        "renovacion": window.chatMenus.transporteB,
        "renovar permiso": window.chatMenus.transporteB,
        "inclusion vehicular": window.chatMenus.transporteC,
        "inclusión vehicular": window.chatMenus.transporteC,
        "sustitucion vehicular": window.chatMenus.transporteC,
        "sustitución vehicular": window.chatMenus.transporteC,
        "baja vehicular": window.chatMenus.transporteD,
        "retiro vehicular": window.chatMenus.transporteD,
        "conductores": window.chatMenus.transporteE,
        "inclusion conductores": window.chatMenus.transporteE,
        "baja conductores": window.chatMenus.transporteF,
        "retiro conductores": window.chatMenus.transporteF,
        "credencial": window.chatMenus.transporteCredencial,
        "duplicado credencial": window.chatMenus.transporteCredencial,
        "renovacion credencial": window.chatMenus.transporteCredencial,
        "renovacion / duplicado credencial": window.chatMenus.transporteCredencial,
        "duplicado permiso": window.chatMenus.transporteH,
        "duplicado del permiso": window.chatMenus.transporteH,
        "reductores": window.chatMenus.transporteReductores,
        "reductores de velocidad": window.chatMenus.transporteReductores,
        "rompemuelles": window.chatMenus.transporteReductores,
        "caseta vigilancia": window.chatMenus.transporteG,
        "caseta de vigilancia": window.chatMenus.transporteG,
        "elementos seguridad": window.chatMenus.transporteG,
        "elementos de seguridad": window.chatMenus.transporteG,
        "pluma": window.chatMenus.transporteG
      };
      const clean = text.toLowerCase().trim();
      if (map[clean] || map[text]) return navigate(map[clean] || map[text]);
    }
    return null;
  }
// ================= GENERAR PDF =================
function generarPDF(data) {
if (!window.jspdf) {
  addMessage("❌ Error generando PDF. Intenta nuevamente.", "bot");
  return;
}
  if (!data) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const ahora = new Date();
  const fechaActual = ahora.toLocaleDateString("es-PE");
  const horaActual = ahora.toLocaleTimeString("es-PE");
// ================= SELLO =================
const logo = "goberna/goberna-isotipo.png";

doc.addImage(
  logo,
  "PNG",
  14,   // margen izquierdo
  15,   // altura desde arriba
  28,   // ancho
  28    // alto
);

  // ================= ENCABEZADO CENTRADO =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Municipalidad de Carmen de la Legua - Reynoso", 105, 20, { align: "center" });

  doc.setFontSize(12);
  doc.text("Gerencia de Administración Tributaria", 105, 27, { align: "center" });
  doc.text("Sub Gerencia de Registro, Recaudación y Ejecución Coactiva", 105, 34, { align: "center" });

  // ================= FECHA Y HORA DERECHA =================
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Fecha: ${fechaActual}`, 200, 20, { align: "right" });
  doc.text(`Hora: ${horaActual}`, 200, 26, { align: "right" });

  // ================= TÍTULO =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("ESTADO DE CUENTA", 105, 45, { align: "center" });

  // ================= DATOS CONTRIBUYENTE =================
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Código:", 14, 60);
  doc.text("DNI:", 14, 67);
  doc.text("Contribuyente:", 14, 74);

  doc.setFont("helvetica", "normal");
  doc.text(String(data.codigo || "-"), 43, 60);
  doc.text(String(data.dni || "-"), 43, 67);
  doc.text(String(data.nombre_contribuyente || "-"), 43, 74);

  // ================= MENSAJE =================
  doc.setFontSize(10);
  doc.text(
    "Estimado contribuyente, le hacemos presente la deuda que hasta el día de hoy mantiene con la Municipalidad Distrital por los conceptos y años detallados en el siguiente cuadro:",
    14,
    85,
    { maxWidth: 180 }
  );
// ================= SUBTÍTULO TIPO =================
doc.setFont("helvetica", "bold");
doc.setFontSize(12);
doc.text(String(data.tipo || ""), 60, 98); 

 // ================= TABLA PERSONALIZADA CON MÁRGENES =================
doc.autoTable({
  startY: 100,

  margin: { left: 20, right: 20 },

  head: [[
    "Periodo",
    "Insoluto",
    "Emisión",
    "Reajuste",
    "Interés",
    "Total",
    "Situación",
    "Con Benef."
  ]],

  body: [

    // Fila normal
    [
      data.periodo || "-",
      data.insoluto || "0.00",
      data.costo_emision || "0.00",
      data.reajuste || "0.00",
      data.interes || "0.00",
      data.total || "0.00",
      data.situacion || "-",
      data.monto_beneficio || "0.00"
    ],

    // Fila duplicada (SIN situacion)
    [
      "",
      data.insoluto || "0.00",
      data.costo_emision || "0.00",
      data.reajuste || "0.00",
      data.interes || "0.00",
      data.total || "0.00",
      "", // no duplicar situacion
      data.monto_beneficio || "0.00"
    ]
  ],

  theme: "plain",

  styles: {
    fontSize: 10,
    halign: "center"
  },

  headStyles: {
    fontStyle: "bold"
  },

  didParseCell: function (cell) {
    // Segunda fila en negrita excepto primera columna
    if (cell.row.index === 1 && cell.column.index !== 0) {
      cell.cell.styles.fontStyle = "bold";
    }
  },

  didDrawCell: function (cell) {
  const { doc } = cell;

  const tableWidth = doc.internal.pageSize.width - 40;
  const startX = 20;
  const endX = startX + tableWidth;

  // 🔹 Color gris oscuro elegante (no negro puro)
  doc.setDrawColor(60, 60, 60); 
  doc.setLineWidth(0.6); 

  // Encabezado con marco completo
  if (cell.section === "head" && cell.column.index === 0) {
    doc.line(startX, cell.cell.y, endX, cell.cell.y);
    doc.line(startX, cell.cell.y + cell.cell.height, endX, cell.cell.y + cell.cell.height);
    doc.line(startX, cell.cell.y, startX, cell.cell.y + cell.cell.height);
    doc.line(endX, cell.cell.y, endX, cell.cell.y + cell.cell.height);
  }

  // Cuerpo solo líneas horizontales
  if (cell.section === "body" && cell.column.index === 0) {
    doc.line(startX, cell.cell.y + cell.cell.height, endX, cell.cell.y + cell.cell.height);
  }
}
});

  // ================= BLOQUE FINAL ABAJO =================
  const pageHeight = doc.internal.pageSize.height;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("SR. CONTRIBUYENTE:", 14, pageHeight - 40);

  doc.setFont("helvetica", "normal");
  doc.text(
`• LA CANCELACIÓN DE LA DEUDA SE REALIZA ÚNICAMENTE EN LA CAJA DE LA MUNICIPALIDAD, UBICADA EN AV. PRIMERO DE MAYO 898.
• NUESTRO HORARIO DE ATENCIÓN ES DE LUNES A VIERNES DE 08:00 a.m A 05:00 p.m Y LOS SÁBADOS DE 08:00 a.m A 12:30 p.m
• SI USTED YA CANCELÓ LA DEUDA HAGA CASO OMISO A ESTA NOTIFICACIÓN`,
    14,
    pageHeight - 33,
    { maxWidth: 180 }
  );

  doc.save(`estado_cuenta_${data.dni}.pdf`);
}

  // ================= 🔊 SONIDO SUTIL & ACCIONES DE CABECERA =================
  let sonidoHabilitado = localStorage.getItem("ichmy_sonido") !== "false";

  function actualizarIconoSonido() {
    const btn = document.getElementById("chat-sound-btn");
    if (btn) {
      btn.innerText = sonidoHabilitado ? "🔔" : "🔕";
      btn.setAttribute("title", sonidoHabilitado ? "🔔 Sonido activado (clic para silenciar)" : "🔕 Sonido silenciado (clic para activar)");
    }
  }

  window.toggleSonidoChat = function () {
    sonidoHabilitado = !sonidoHabilitado;
    localStorage.setItem("ichmy_sonido", sonidoHabilitado ? "true" : "false");
    actualizarIconoSonido();
  };

  function reproducirSonidoMensaje() {
    if (!sonidoHabilitado) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      const now = ctx.currentTime;
      // Suave y elegante sonido bifónico tipo burbuja (540Hz a 840Hz)
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.08);

      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {}
  }

  // ================= 🏠 BOTÓN VOLVER AL INICIO (RESET A 0) =================
  window.irAlInicioChat = function () {
    generacionChat++;
    window.VozChat.terminar();
    usuarioRealizoAccion = true;
    reiniciarTemporizadorInactividad();

    // 1. Limpiar estados activos
    esperandoDNI = false;
    cargandoEstadoCuenta = false;
    esperandoNombre = false;
    esperandoTextoLibre = false;
    esperandoTicket = false;
    if (input) {
      input.value = "";
      input.removeAttribute("maxlength");
      input.style.height = "43px";
    }
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;

    // 2. Resetear pila de menús y contexto
    currentMenu = window.chatMenus.menuAreas;
    menuStack = [];
    resetearContextoAtencion("inicio");
    cerebro.reiniciar();
    preguntaAnteriorIA = "";
    encuestaOfrecida = false;

    // 3. Poner mensajes de verdad en 0 en la pantalla y en sessionStorage
    if (chatBox) {
      chatBox.innerHTML = "";
    }
    window.limpiarHistorialSesion();

    // 4. Mostrar bienvenida inicial limpia
    const initialContent = (window.menuConfigs && window.menuConfigs.menuAreas)
      ? window.menuConfigs.menuAreas
      : (window.chatMenus && window.chatMenus.menuAreas)
        ? window.chatMenus.menuAreas
        : "✔ ¡Hola! Soy Ichmy, tu asistente virtual municipal.";

    addBotMessageWithDelay(initialContent, 250);
  };

  // ================= PERSISTENCIA DE SESIÓN & WPCODE COMPLIANCE =================
  window.guardarHistorialSesion = function () {
    try {
      if (chatBox && chatBox.innerHTML.trim().length > 0) {
        sessionStorage.setItem("ichmy_chat_historial", chatBox.innerHTML);
        sessionStorage.setItem("ichmy_chat_iniciado", iniciado ? "true" : "false");
      }
    } catch (e) {}
  };

  window.limpiarHistorialSesion = function () {
    try {
      sessionStorage.removeItem("ichmy_chat_historial");
      sessionStorage.removeItem("ichmy_chat_iniciado");
    } catch (e) {}
  };

  window.restaurarHistorialSesion = function () {
    try {
      const historial = sessionStorage.getItem("ichmy_chat_historial");
      const estabaIniciado = sessionStorage.getItem("ichmy_chat_iniciado") === "true";

      if (historial && chatBox) {
        chatBox.innerHTML = historial;
        iniciado = estabaIniciado;
        setTimeout(() => {
          chatBox.scrollTop = chatBox.scrollHeight;
        }, 120);
      }
      // La página siempre empieza con el icono flotante: el chat solo lo abre el vecino
    } catch (e) {}
  };

  // Inicializar estado del icono de sonido, tema día/oscuro y restaurar sesión
  setTimeout(() => {
    if (window.aplicarTemaGuardado) window.aplicarTemaGuardado();
    actualizarIconoSonido();
    window.restaurarHistorialSesion();
  }, 100);

  // Cerrar menú de herramientas al hacer clic afuera
  document.addEventListener("click", function (e) {
    const wrapper = document.getElementById("chat-tools-wrapper");
    const dropdown = document.getElementById("chat-tools-dropdown");
    if (!dropdown || dropdown.classList.contains("tools-menu-hidden")) return;
    if (wrapper && !wrapper.contains(e.target)) {
      window.cerrarToolsMenu();
    }
  });

  // ================= ACCESIBILIDAD TECLADO WCAG 2.1 AA (BLUEPRINT MAESTRO) =================
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      const picker = document.getElementById("emoji-picker");
      if (picker && picker.classList.contains("open")) {
        picker.classList.remove("open");
        return;
      }
      const a11yPanel = document.getElementById("chat-a11y-panel");
      if (a11yPanel && !a11yPanel.classList.contains("a11y-hidden")) {
        a11yPanel.classList.add("a11y-hidden");
        return;
      }
      const dropdown = document.getElementById("chat-tools-dropdown");
      if (dropdown && !dropdown.classList.contains("tools-menu-hidden")) {
        window.cerrarToolsMenu();
        return;
      }
      const modalEmergencia = document.getElementById("chat-emergency-modal");
      if (modalEmergencia && modalEmergencia.style.display !== "none") {
        if (window.cerrarModalEmergencia) window.cerrarModalEmergencia();
        return;
      }
      // Escape reduce la ventana; cerrar (y borrar la conversación) solo con la ✕
      if (chatAbierto && chatWidget.classList.contains("chat-expandido")) {
        window.toggleTamanoChat();
      }
    }
  });

  if (input) {
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (window.sendMessage) window.sendMessage();
      }
    });
  }
});
