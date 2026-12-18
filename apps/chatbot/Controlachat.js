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
	const areaIntents = [
  {
    menu: window.chatMenus.menuRentas,
    keywords: [
      "rentas", "renta", "tributacion", "tributación", "area de rentas", "seccion rentas",
      "modulo de rentas", "gerencia de rentas", "subgerencia de recaudacion", "area tributaria",
      "consultas tributarias", "administracion tributaria", "temas tributarios",
      "ventanilla de rentas", "oficina de rentas"
    ]
  },
  {
    menu: window.chatMenus.menuRegistroCivil,
    keywords: [
      "registro civil", "registros civiles", "oficina de registro civil", "area de registro civil",
      "seccion registro civil", "tramites de registro civil", "subgerencia de registro civil",
      "oficina civil", "ventanilla registro civil", "asuntos civiles"
    ]
  },
  {
    menu: window.chatMenus.menuLimpieza,
    keywords: [
      "limpieza", "limpieza publica", "limpieza pública", "medio ambiente", "gestion ambiental",
      "gestión ambiental", "servicios a la comunidad", "area de limpieza", "subgerencia de limpieza",
      "oficina de limpieza", "mantenimiento urbano", "aseo urbano", "servicio de limpieza"
    ]
  },
  {
    menu: window.chatMenus.menuFiscalizacion,
    keywords: [
      "fiscalizacion", "fiscalización", "area de fiscalizacion", "gerencia de fiscalizacion",
      "subgerencia de control y fiscalizacion", "control y fiscalizacion", "fiscalizacion administrativa",
      "sanciones administrativas", "area de sanciones", "oficina de fiscalizacion"
    ]
  },
  {
    menu: window.chatMenus.menuTransporte,
    keywords: [
      "transporte", "transportes", "area de transporte", "subgerencia de transporte",
      "gerencia de transporte", "transporte urbano", "oficina de transporte",
      "control de transporte", "sector transporte"
    ]
  }
];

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
    return `<div class="chat-csat-card" id="${cardId}"><div class="csat-title">⭐ ${tituloTexto}</div><div class="csat-stars-row"><button type="button" class="csat-btn" onclick="calificarAtencion(1, event, '${cardId}')" title="1 estrella">⭐ 1</button><button type="button" class="csat-btn" onclick="calificarAtencion(2, event, '${cardId}')" title="2 estrellas">⭐ 2</button><button type="button" class="csat-btn" onclick="calificarAtencion(3, event, '${cardId}')" title="3 estrellas">⭐ 3</button><button type="button" class="csat-btn" onclick="calificarAtencion(4, event, '${cardId}')" title="4 estrellas">⭐ 4</button><button type="button" class="csat-btn" onclick="calificarAtencion(5, event, '${cardId}')" title="5 estrellas">⭐ 5</button></div></div>`;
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

  // ================= SUGERENCIAS INTELIGENTES =================
  function sugerirRespuesta(texto) {
    const t = (texto || "").toLowerCase();

    // Verificar si es una consulta conversacional o FAQ antes de mostrar mensaje de error
    const respPers = obtenerRespuestaPersonalizada(texto);
    if (respPers) {
      addBotMessageWithDelay(respPers, 400);
      return;
    }
    
    if (t.includes("rent") || t.includes("deu") || t.includes("impu") || t.includes("tribu") || t.includes("predial") || t.includes("arbitr") || t.includes("pago") || t.includes("constancia") || t.includes("hr") || t.includes("pu") || t.includes("adulto") || t.includes("pensionist")) {
      addBotMessageWithDelay(
        "Encontré algo relacionado con 💰 **Rentas** 🔍\n\n" +
        "Te sugiero escribir alguna de estas opciones:\n" +
        "• *\"ver mi deuda\"* (o \"estado de cuenta\")\n" +
        "• *\"beneficios\"* (descuento pensionista/adulto mayor)\n" +
        "• *\"formatos\"* (descargar HR y PU)\n" +
        "• *\"constancia no adeudo\"*", 500);
      return;
    }
    
    if (t.includes("matrimon") || t.includes("casar") || t.includes("casami") || t.includes("divor") || t.includes("separa") || t.includes("civil") || t.includes("edic") || t.includes("boda") || t.includes("novio") || t.includes("reprograma")) {
      addBotMessageWithDelay(
        "Encontré algo relacionado con 📜 **Registro Civil** 🔍\n\n" +
        "Te sugiero escribir alguna de estas opciones:\n" +
        "• *\"matrimonio civil\"* (requisitos para casarse)\n" +
        "• *\"divorcio\"* (requisitos de divorcio rápido)\n" +
        "• *\"separacion convencional\"*\n" +
        "• *\"reprogramar matrimonio\"*", 500);
      return;
    }
    
    if (t.includes("limpie") || t.includes("basura") || t.includes("desmonte") || t.includes("residuo") || t.includes("recicl") || t.includes("compost") || t.includes("vivero") || t.includes("planta") || t.includes("jardin") || t.includes("poda") || t.includes("grass") || t.includes("ecoparque") || t.includes("tronco") || t.includes("baldeo")) {
      addBotMessageWithDelay(
        "Encontré algo relacionado con 🧹 **Limpieza Pública** 🔍\n\n" +
        "Te sugiero escribir alguna de estas opciones:\n" +
        "• *\"reciclar\"* (inscribirse al programa Recicla)\n" +
        "• *\"desmonte\"* (recojo de desmontes/escombros)\n" +
        "• *\"vivero municipal\"* (venta/compra de plantas)\n" +
        "• *\"corte de grass\"* (solicitud de poda/jardinería)", 500);
      return;
    }
    
    if (t.includes("multa") || t.includes("papeleta") || t.includes("infracc") || t.includes("sanc") || t.includes("fiscali") || t.includes("fraccionami") || t.includes("reconsider")) {
      addBotMessageWithDelay(
        "Encontré algo relacionado con ⚖️ **Fiscalización** 🔍\n\n" +
        "Te sugiero escribir alguna de estas opciones:\n" +
        "• *\"pagar multa\"* (o \"fraccionar multa\")\n" +
        "• *\"apelar multa\"* (recurso de reconsideración)\n" +
        "• *\"quitar multa\"* (prescripción de multas antiguas)", 500);
      return;
    }
    
    if (t.includes("transport") || t.includes("vehicul") || t.includes("taxi") || t.includes("conductor") || t.includes("permiso") || t.includes("licencia") || t.includes("operac") || t.includes("chofer") || t.includes("moto") || t.includes("renovar")) {
      addBotMessageWithDelay(
        "Encontré algo relacionado con 🚍 **Transporte** 🔍\n\n" +
        "Te sugiero escribir alguna de estas opciones:\n" +
        "• *\"permiso taxi\"* (requisitos para taxi/mototaxi)\n" +
        "• *\"renovar permiso\"* (actualizar autorización taxi)\n" +
        "• *\"agregar vehiculo\"* (o \"baja vehicular\")\n" +
        "• *\"duplicado permiso\"*", 500);
      return;
    }
    
    addBotMessageWithDelay(
      "No logré entender tu consulta 🤔\n\n" +
      "Escribe directamente el trámite que necesitas o prueba con:\n" +
      "• 💰 *\"deuda\"* (Rentas)\n" +
      "• 📜 *\"matrimonio\"* (Registro Civil)\n" +
      "• 🧹 *\"desmonte\"* o *\"reciclar\"* (Limpieza)\n" +
      "• ⚖️ *\"multa\"* (Fiscalización)\n" +
      "• 🚍 *\"permiso taxi\"* (Transporte)", 600);
  }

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
        input.focus();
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
      return;
    }

    const path = e.composedPath ? e.composedPath() : [];
    const isInsideChat = path.includes(chatWidget) || 
                         path.includes(chatButton) || 
                         (chatWidget && chatWidget.contains(e.target)) || 
                         (chatButton && chatButton.contains(e.target)) ||
                         (e.target && e.target.closest && (e.target.closest('#chat-widget') || e.target.closest('#chat-button') || e.target.closest('.csat-stars-card') || e.target.closest('.csat-low-rating-feedback')));
    if (isInsideChat) return;

    if (!chatWidget.classList.contains("chat-hidden")) {
      chatWidget.classList.add("chat-hidden");
      document.body.classList.remove("chat-open");
      cerrarChat();
      chatAbierto = false;
      eliminarTooltip(); 
    }
  });

  function cerrarChat() {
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
      sessionStorage.setItem("ichmy_chat_abierto", "false");
    } catch (e) {}
    currentMenu = window.chatMenus ? window.chatMenus.menuAreas : null;
    menuStack = [];
    esperandoTextoLibre = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;
    resetearContextoAtencion("cierre");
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
      quoteText = cfg.prompt.replace(/^✔\s*/, '').split('\n')[0];
    }

    // 1. Mostrar mensaje del usuario con la cita estilo WhatsApp (chat.jpeg)
    addMessage(itemText, "user", {
      author: "¡Cuenta con Ichmy! ✔",
      quote: quoteText
    });

    // 2. Ejecutar procesamiento del chatbot
    setTimeout(() => {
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
    try {
      const resp = await fetch(`/api/chat?action=consultarTicket&ticket=${encodeURIComponent(codLimpio)}`);
      const json = await resp.json();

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
      reproducirTextoVoz("Lectura en voz alta activada. Ichmy leerá tus respuestas.");
    } else {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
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

    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };

  function reproducirTextoVoz(textoHtml) {
    if (!window.chatVoiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const div = document.createElement("div");
      div.innerHTML = textoHtml;
      const textoPlano = div.textContent || div.innerText || "";
      if (!textoPlano.trim()) return;

      const utterance = new SpeechSynthesisUtterance(textoPlano.substring(0, 300));
      utterance.lang = "es-PE";
      utterance.rate = 1.0;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech error:", e);
    }
  }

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

  function addMessage(content, type, quoteInfo) {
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
        if (!yaTieneIconoOHTML) {
          texto = "✔ " + texto;
        }
        div.innerHTML = `<div class="message-body">${convertirLinks(texto)}</div>`;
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

    setTimeout(() => {
      chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });
    }, 100);
  }

  // Variable global para evitar múltiples indicadores de escritura solapados
  let activeTypingIndicator = null;

  // Envuelve la respuesta del bot en un indicador de escritura con avatar (con 1 segundo extra de espera)
  function addBotMessageWithDelay(text, delay = 600) {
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

    const totalDelay = (typeof delay === "number" ? delay : 500) + 150;

    setTimeout(() => {
      if (wrapper.parentNode) {
        wrapper.remove();
      }
      if (activeTypingIndicator === wrapper) {
        activeTypingIndicator = null;
      }
      addMessage(text, "bot");
      if (window.chatVoiceEnabled && typeof reproducirTextoVoz === "function") {
        reproducirTextoVoz(text);
      }
    }, totalDelay);
  }

// ================= CONSULTA ESTADO DE CUENTA (GOOGLE SHEET) =================
async function consultarEstadoCuenta(dni, nombre) {

  if (cargandoEstadoCuenta) return;
  cargandoEstadoCuenta = true;

  addMessage("🔎 Consultando estado de cuenta...", "bot");

  try {
    // 🚀 Consulta a través del servidor backend protegido
    const resp = await fetch(`/api/chat?dni=${encodeURIComponent(dni)}&nombre=${encodeURIComponent(nombre)}`);
    const data = await resp.json();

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
  const deepRoutes = [

  // ================= RENTAS — ESTADO DE CUENTA =================
  {
    keywords: [
      "estado de cuenta", "consultar deuda", "ver deuda", "mis pagos",
      "impuesto predial", "arbitrios", "tributos", "pagar impuestos",
      "deuda municipal", "cuenta pendiente", "deua", "deudas", "deuda",
      "debo", "cuanto debo", "cuánto debo", "saber mi deuda", "tengo deuda",
      "cuanto le debo", "cuánto le debo", "ver mis deudas", "pagar predial",
      "consultar arbitrios", "revisar deuda", "verificar deuda",
      "pagar mi impuesto", "arbitrio", "predial municipalidad",
      "impuesto casa", "pagar casa", "cuanto debo pagar",
      "mis arbitrios", "deuda tributaria", "consulta predial",
      "consulta deudas", "estado tributario", "verificar arbitrios",
      "calcular deuda", "saldo pendiente", "recibo predial", "recibo arbitrios",
      "ayuda con mis deudas", "asesoria de deudas", "ver si debo impuestos",
      "consultar mis arbitrios", "averiguar deuda", "deuda de autovaluo",
      "deuda de predios", "mis tributos pendientes", "consultar predial con dni",
      "revisar estado de cuenta", "estado de deuda", "saber cuanto debo de arbitrios",
      "saber cuanto debo de predial", "consulta de cuenta corriente"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasServicios,
      window.chatMenus.rentasEstadoCuenta
    ]
  },

  // ================= RENTAS — CONSTANCIA NO DEUDA =================
  {
    keywords: [
      "constancia no adeudo", "constancia de no adeudo", "no adeudo", "no deuda", "constancia no deuda",
      "certificado no adeudo", "constancia deuda cero", "demostrar que no debo",
      "libre de deuda", "sin deuda", "acreditar que no debo", "certificar que no debo",
      "no tengo deuda", "certificado de no adeudo", "estoy al dia", "pague todo", "pagué todo",
      "certificado tributario de no adeudo", "carta de no adeudo",
      "tramitar constancia no adeudo", "requisitos constancia no adeudo",
      "sacar constancia de no adeudo", "documento de no adeudo", "papel de no adeudo",
      "certificado de estar al dia", "constancia de no deber tributos", "acreditacion de no adeudo"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasConstanciaNoDeuda
    ]
  },

  // ================= RENTAS — BENEFICIOS TRIBUTARIOS =================
  {
    keywords: [
      "beneficios", "beneficio", "beneficios tributarios", "beneficio tributario",
      "descuentos tributarios", "rebaja impuestos", "pensionista", "adulto mayor",
      "descuento predial", "descuento adulto mayor", "beneficio pensionista",
      "rebaja tributos", "campaña tributaria", "descuento municipalidad", "soy pensionista",
      "tengo mas de 60", "mayor de edad beneficio", "rebaja de impuestos", "descuento impuesto",
      "exoneracion predial", "exoneración predial", "pensionistas", "jubilado", "jubilados",
      "anciano", "ancianos", "tercera edad", "deduccion 50 uit", "descuento arbitrios 50",
      "exoneracion arbitrios", "amnistia tributaria", "beneficio jubilacion", "amnistia",
      "rebajas municipales", "beneficios para adultos mayores", "descuento para jubilados",
      "beneficios de pago tributario", "condonacion tributaria", "campaña de descuento predial"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasServicios,
      window.chatMenus.rentasBeneficios
    ]
  },

  // ================= RENTAS — FORMATOS =================
  {
    keywords: [
      "formatos", "formato", "formatos municipales",
      "hr", "pu", "formulario predial", "formatos predio",
      "descargar hr", "descargar pu", "formularios", "formato hr", "formato pu",
      "hoja resumen", "predio urbano", "descargar formulario",
      "formulario municipalidad", "formato descarga", "bajar formulario",
      "donde descargo formulario", "formulario gratuito", "formatos tributarios",
      "descarga hr", "descarga pu", "plantilla hr", "plantilla pu",
      "formularios de autovaluo", "formatos de declaracion jurada", "hojas resumen hr pu",
      "descargar formato tributario", "bajar formato hr", "bajar formato pu", "formatos de predios"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasServicios,
      window.chatMenus.rentasFormatos
    ]
  },

  // ================= RENTAS — VECINOS PUNTUALES =================
  {
    keywords: [
      "vecinos puntuales", "vecino puntual", "programa vecinos puntuales", "programa vecino puntual",
      "beneficio puntual", "programa puntual", "pago puntual", "beneficio por pago puntual",
      "pague a tiempo", "pague puntual", "buen pagador", "premio puntualidad",
      "tarjeta vecino puntual", "sorteo vecinos puntuales", "descuentos vecino puntual",
      "puntualidad tributaria", "premios por pagar puntual", "club vecino puntual",
      "afiliarme a vecino puntual", "beneficios del buen pagador", "incentivos pago puntual"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasServicios,
      window.chatMenus.rentasVecinosPuntuales
    ]
  },

  // ================= RENTAS — TRANSFERENCIA DE PAGOS =================
  {
    keywords: [
      "transferencia de pagos", "transferencia de pago", "transferencia pagos", "transferencia pago", "transferir pago",
      "mover pago", "compensacion pago", "cambiar pago", "compensar pago", "trasladar pago",
      "compensacion de pago", "aplicar pago", "reubicar pago", "mi pago no se aplico", "mi pago no se aplicó", "pago mal aplicado",
      "traslado de tributos", "error al pagar", "pago a otra cuenta", "reasignar pago",
      "corregir pago de impuesto", "voucher mal digitado", "transferir recibo pagado",
      "pasar pago a otro codigo", "traslado de saldo tributario", "compensar deuda con pago anterior"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasTransferenciaPagos
    ]
  },

  // ================= RENTAS — PRESCRIPCION =================
  {
    keywords: [
      "prescripcion", "prescripción", "prescripcion de pago", "prescripción de pago",
      "prescribir deuda", "borrar deuda", "eliminar deuda antigua",
      "deuda antigua", "deuda prescrita", "quitar deuda antigua", "deuda muy vieja",
      "deuda de años", "prescripcion de deuda", "ya prescribio", "puede prescribir",
      "anular deuda antigua", "prescribir predial", "prescribir arbitrios", "deuda vencida mas de 4 años",
      "caducidad de tributos", "prescribir impuesto predial", "solicitud de prescripcion tributaria",
      "extinguir deuda antigua", "borrar predial de hace años"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasPrescripcion
    ]
  },

  // ================= RENTAS — INSCRIBIR PROPIEDAD =================
  {
    keywords: [
      "inscribir propiedad", "inscribir / descargo de propiedad", "descargo de propiedad", "registrar propiedad",
      "nuevo predio", "cambiar propietario", "transferencia propiedad",
      "transferir propiedad", "compre casa", "compre terreno",
      "adquiri predio", "declarar predio", "propiedad nueva",
      "tengo propiedad nueva", "cambio de propietario", "herencia predio", "me heredaron predio",
      "compra venta predio", "inscribir inmueble", "alta de predio", "baja de predio",
      "registro predial nuevo", "declarar compra de casa", "vendi mi casa", "vendi mi terreno",
      "descargo por venta de inmueble", "registrar nuevo dueño de casa", "dar de alta inmueble en municipalidad",
      "declaracion de adquisicion de predio"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasInscribirPropiedad
    ]
  },

  // ================= RENTAS — RECTIFICACION AUTOVALUO =================
  {
    keywords: [
      "rectificar autovaluo", "rectificacion autovaluo", "rectificación autovalúo", "rectificacion de autovaluo",
      "rectificación de autovalúo", "cambiar autovaluo", "error predio", "corregir predio",
      "autovaluo incorrecto", "autovalúo incorrecto", "dato incorrecto predio", "corregir autovaluo",
      "mi predio esta mal", "area incorrecta predio", "metros mal declarados", "datos equivocados predio",
      "corregir metraje", "modificar autovaluo", "rectificar declaracion jurada",
      "rectificar datos de mi casa", "error en metros cuadrados", "corregir valor de autovaluo",
      "modificar declaracion de predio", "ajuste de autovaluo"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasRectificacionAutovaluo
    ]
  },

  // ================= RENTAS — INDEPENDIZACION =================
  {
    keywords: [
      "independizacion", "independización", "independizacion de propiedad", "independización de propiedad", "independizar",
      "dividir propiedad", "separar predio", "separar propiedad", "dividir terreno", "subdividir",
      "separar departamento", "independizar departamento", "partir terreno",
      "subdivisión predio", "subdividir terreno", "desmembracion de predio", "independizar lote", "lote independizado",
      "independizacion de pisos", "separar casas en un mismo terreno", "partición de inmueble", "tramite para independizar departamento"
    ],
    path: [
      window.chatMenus.menuRentas,
      window.chatMenus.rentasRequisitos,
      window.chatMenus.rentasIndependizacion
    ]
  },

  // ================= REGISTRO CIVIL — MATRIMONIO =================
  {
    keywords: [
      "matrimonio", "casarme", "boda", "casamiento", "matrimonio civil", "requisitos matrimonio",
      "novios", "contraer matrimonio", "fecha matrimonio", "quiero casarme", "tramitar matrimonio",
      "union civil", "unión civil", "ceremonia civil", "casarse en municipalidad", "cuanto cuesta casarme",
      "requisitos para boda", "casorio", "boda civil", "apertura de pliego matrimonial",
      "matrimonio comunitario", "boda municipal", "precio de matrimonio", "testigos para boda",
      "sacar fecha para matrimonio", "requisitos novios civil", "tramite de boda civil",
      "ceremonia de casamiento", "pliego matrimonial requisitos", "casarme por lo civil", "precio matrimonio civil"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcMatrimonioCivil
    ]
  },

  // ================= REGISTRO CIVIL — DIVORCIO =================
  {
    keywords: [
      "divorcio", "divorciarme", "terminar matrimonio", "anular matrimonio",
      "divorcio municipal", "divorcio ulterior", "disolver matrimonio", "divorcio rapido",
      "quiero divorciarme", "separarme de mi esposo", "separarme de mi esposa",
      "como me divorcio", "fin del matrimonio", "disolucion matrimonial", "tramitar divorcio", "costo divorcio municipal",
      "requisitos para divorcio", "segunda etapa de divorcio", "divorcio por mutuo acuerdo definitivo",
      "disolver vinculo matrimonial", "acta de divorcio municipal", "disolucion conyugal"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcDivorcioUlterior
    ]
  },

  // ================= REGISTRO CIVIL — SEPARACION =================
  {
    keywords: [
      "separacion", "separacion convencional", "separarme legal", "acuerdo separacion",
      "separacion de hecho", "separarme", "tramitar separacion", "separación convencional",
      "quiero separarme", "separación legal", "separarme de pareja", "separacion de mutuo acuerdo", "requisitos de separacion",
      "primera etapa de divorcio", "separacion conyugal", "acuerdo de separacion municipal", "solicitud de separacion convencional"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcSeparacionConvencional
    ]
  },

  // ================= REGISTRO CIVIL — DISPENSA EDICTOS =================
  {
    keywords: [
      "dispensa edictos", "dispensa de edictos", "publicacion matrimonio",
      "publicar edicto", "evitar publicacion", "exoneracion edictos",
      "exoneración edictos", "edicto matrimonial", "dispensa publicacion",
      "no publicar edicto", "saltarme edictos", "omitir edictos", "exonerar edicto matrimonial",
      "dispensa de publicacion matrimonial", "evitar edicto de boda", "tramite dispensa edicto"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcDispensaEdictos
    ]
  },

  // ================= REGISTRO CIVIL — EXHIBICION EDICTOS =================
  {
    keywords: [
      "exhibicion edictos", "exhibicion de edictos", "edicto de otro municipio",
      "presentar edicto", "edicto externo", "publicar edicto de otro distrito", "exhibir edicto",
      "publicar edicto de otra municipalidad", "cartel matrimonial de otro distrito",
      "edicto de lima en carmen de la legua", "presentacion de edicto foraneo"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcExhibicionEdictos
    ]
  },

  // ================= REGISTRO CIVIL — REPROGRAMACION =================
  {
    keywords: [
      "reprogramacion", "reprogramación", "reprogramacion de boda", "reprogramación de boda",
      "reprogramacion de matrimonio", "reprogramación de matrimonio",
      "reprogramar matrimonio", "cambiar fecha matrimonio",
      "cambiar fecha boda", "posponer matrimonio", "nueva fecha matrimonio", "reagendar boda",
      "modificar fecha boda", "aplazar matrimonio", "mover fecha boda", "cambiar dia boda",
      "reprogramar boda", "postergar matrimonio", "cambiar hora de matrimonio",
      "reprogramacion de matrimonio civil", "aplazar ceremonia civil"
    ],
    path: [
      window.chatMenus.menuRegistroCivil,
      window.chatMenus.rcReprogramacion
    ]
  },

  // ================= LIMPIEZA — RESIDUOS RECICLABLES =================
  {
    keywords: [
      "residuos reciclables", "reciclables",
      "plastico", "papel", "carton", "vidrio", "metales",
      "botellas", "latas", "aluminio", "periodico", "cartones",
      "reciclar plastico", "separar residuos", "clasificar basura",
      "botellas de plastico", "materiales reciclables", "reciclaje inorganico",
      "botellas pet", "reciclaje de carton", "latas de conserva reciclaje",
      "chatarra reciclable", "papeles y periodicos reciclaje"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaRecicla,
      window.chatMenus.limpiezaReciclaReciclables
    ]
  },

  // ================= LIMPIEZA — RESIDUOS ORGANICOS =================
  {
    keywords: [
      "residuos organicos", "organicos",
      "basura organica", "restos de comida",
      "cascaras", "residuos de cocina",
      "sobras comida", "desperdicios organicos",
      "restos frutas", "cascara fruta", "verduras podridas",
      "comida podrida", "residuos vegetales", "compostaje",
      "desechos de verdura", "sobras vegetales", "residuos de mercado organicos",
      "cascaras de huevo y fruta"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaRecicla,
      window.chatMenus.limpiezaReciclaOrganicos
    ]
  },

  // ================= LIMPIEZA — INSCRIPCION RECICLA =================
  {
    keywords: [
      "programa recicla", "recicla", "reciclaje",
      "inscripcion recicla", "inscripcion al programa",
      "inscribirme recicla", "quiero inscribirme recicla",
      "unirme al programa", "quiero reciclar",
      "como me inscribo", "inscribir reciclaje", "registro recicla",
      "afiliarme a recicla", "participar en reciclaje",
      "registrarme en programa recicla", "programa de reciclaje municipal unirse",
      "quiero ser vecino reciclador", "inscripcion reciclaje carmen de la legua"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaRecicla
    ]
  },

  // ================= LIMPIEZA — ECOPARQUE =================
  {
    keywords: [
      "ecoparque", "punto limpio", "yachay mayu", "visitar ecoparque",
      "visita ecoparque", "horario ecoparque", "precio ecoparque",
      "cuanto cuesta ecoparque", "donde esta ecoparque", "parque ecologico", "conocer ecoparque",
      "entrada a yachay mayu", "visita guiada ecoparque", "direccion ecoparque",
      "costo entrada ecoparque", "ecoparque municipal"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaRecicla,
      window.chatMenus.limpiezaEcoparque
    ]
  },

  // ================= LIMPIEZA — OTROS SERVICIOS =================
  {
    keywords: [
      "otros servicios", "otros servicios ambientales", "servicios ambientales",
      "otros servicios de limpieza", "servicios de parques y jardines", "otros tramites de limpieza"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios
    ]
  },

  // ================= LIMPIEZA — CORTE DE GRASS =================
  {
    keywords: [
      "corte de grass", "cortar grass", "cortar cesped", "corte cesped", "grass",
      "grass alto", "cesped alto", "pasto alto", "pasto crecio", "pasto creció",
      "grass municipal", "pasto largo", "hierba alta", "desmalezar", "maleza crecida",
      "podar cesped", "servicio de corte de grass", "cortar el pasto", "desbrozar maleza"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaCorteGrass
    ]
  },

  // ================= LIMPIEZA — JARDINES =================
  {
    keywords: [
      "mantenimiento jardines", "limpiar jardin", "arreglo jardin", "jardin", "jardines",
      "areas verdes", "arreglar area verde", "cuidado jardines",
      "mantener jardines", "limpiar area verde", "embellecer jardin",
      "servicio de jardineria", "cuidado de plantas de la berma", "mantenimiento de areas verdes"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaMantenimientoJardines
    ]
  },

  // ================= LIMPIEZA — SIEMBRA =================
  {
    keywords: [
      "siembra", "sembrar plantas", "plantar", "plantacion", "sembrar",
      "plantar arbol", "reforestar", "siembra de arboles", "quiero sembrar", "arbolizacion",
      "sembrado de flores", "reforestacion distrital", "plantar plantones", "donacion de arboles para sembrar"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaSiembraEspecies
    ]
  },

  // ================= LIMPIEZA — PODA =================
  {
    keywords: [
      "poda", "podar arbol", "corte de arbol", "podar",
      "cortar ramas", "rama caida", "arbol peligroso",
      "arbol crecido", "ramas peligrosas", "arbol obstruye", "descope de arbol", "tala de arbol",
      "cortar arbol grande", "ramas en cables electricos", "solicitar poda de arbol", "arbol a punto de caer"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaPodaArboles
    ]
  },

  // ================= LIMPIEZA — TRONCOS Y RAMAS =================
  {
    keywords: [
      "troncos", "ramas", "venta troncos", "comprar lena", "tronco", "rama",
      "comprar leña", "venta de ramas", "madera municipal",
      "comprar troncos", "venta de madera de poda", "leña para hornos"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaVentaTroncos
    ]
  },

  // ================= LIMPIEZA — BALDEO =================
  {
    keywords: [
      "baldeo", "desinfeccion", "limpiar calle", "lavado", "desinfectar", "baldear",
      "lavar calle", "desinfeccion calle", "limpiar pista",
      "lavar pista", "limpieza calle", "baldeo de calle", "fumigar calle",
      "lavado de veredas", "camion cisterna baldeo", "desinfeccion de pasajes"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaBaldeo
    ]
  },

  // ================= LIMPIEZA — TECHOS =================
  {
    keywords: [
      "limpieza de techos", "limpieza de techos y eliminacion de trastos", "limpieza de techos y eliminación de trastos",
      "limpiar techo", "limpiar techos", "limpieza techo", "limpieza techos", "eliminar trastos", "botar cosas viejas", "techo", "techos", "trastos",
      "limpiar azotea", "trastos viejos", "chatarra techo",
      "cosas en el techo", "limpieza azotea", "campaña techo limpio",
      "recojo de trastos viejos", "botar muebles viejos", "despejar azotea"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaOtrosServicios,
      window.chatMenus.limpiezaTechos
    ]
  },

  // ================= LIMPIEZA — DESMONTES =================
  {
    keywords: [
      "desmonte", "desmontes", "escombros",
      "botar desmonte", "recojo desmonte",
      "retirar escombros", "recoger desmonte",
      "material demolicion", "cascotes", "residuos construccion",
      "tierra desmonte", "basura de obra", "restos obra",
      "material de construccion", "retirar material", "sacar escombros",
      "camion de desmonte", "solicitar recojo de desmonte",
      "servicio de volquete desmonte", "recojo de escombros de construccion", "llevarse desmonte de mi casa"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaDesmontes
    ]
  },

  // ================= LIMPIEZA — VIVERO =================
  {
    keywords: [
      "vivero", "venta de plantas", "plantas municipales",
      "comprar plantas", "plantas ornamentales", "plantas hortalizas",
      "arboles municipales", "flores municipales", "comprar arbol",
      "vivero municipal", "plantas gratis", "donde comprar plantas", "plantas de jardin",
      "catalogo del vivero", "comprar plantones", "plantas para casa",
      "catalogo", "catálogo", "donde esta el catalogo", "dónde está el catálogo",
      "catalogo de plantas", "catálogo de plantas", "precios de plantas", "y donde esta el catalogo"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaVivero
    ]
  },

  // ================= LIMPIEZA — COMPOST =================
  {
    keywords: [
      "compost", "abono", "composta", "comprar compost", "abono organico",
      "abono natural", "tierra compostada", "fertilizante municipal",
      "tierra de compost", "precio compost", "cuanto cuesta compost", "saco de compost",
      "kilo de compost", "comprar abono para plantas", "compost en morales duarez"
    ],
    path: [
      window.chatMenus.menuLimpieza,
      window.chatMenus.limpiezaCompost
    ]
  },

  // ================= FISCALIZACION — FRACCIONAMIENTO =================
  {
    keywords: [
      "multa", "multas", "papeleta", "papeletas", "infraccion", "infracciones", "sancion", "sanciones",
      "tengo multa", "pagar multa", "deuda multa", "consultar multa", "ver multa",
      "papeleta de infraccion", "infracion transito", "multa vehicular",
      "cuanto debo de multa", "ver papeleta", "pagar papeleta",
      "infraccion municipalidad", "sancion municipal", "tengo una infraccion",
      "me pusieron multa", "fraccionamiento de multa", "pagar en cuotas mi multa",
      "fraccionar papeleta", "descuento en multas", "fraccionar deuda de fiscalizacion",
      "convenio de pago de multas", "facilidades para pagar papeletas", "cuotas para pagar multa"
    ],
    path: [
      window.chatMenus.menuFiscalizacion,
      window.chatMenus.fiscalizacionA
    ]
  },

  // ================= FISCALIZACION — PRESCRIPCION MULTAS =================
  {
    keywords: [
      "prescripcion de sanciones", "prescripción de sanciones", "prescripcion de sanciones y multas", "prescripción de sanciones y multas",
      "prescripcion sanciones", "prescripción sanciones", "prescripcion de multas", "prescripción de multas",
      "quitar multa", "eliminar multa", "prescripcion multa", "prescripción multa",
      "multa antigua", "multa vieja", "prescribir multa",
      "eliminar papeleta", "borrar multa", "multa de años",
      "prescripcion de papeleta", "anular papeleta antigua",
      "prescribir sancion", "prescribir sanciones", "quitar papeleta vieja", "borrar infraccion antigua", "extincion de multa por años"
    ],
    path: [
      window.chatMenus.menuFiscalizacion,
      window.chatMenus.fiscalizacionB
    ]
  },

  // ================= FISCALIZACION — RECONSIDERACION =================
  {
    keywords: [
      "reconsideracion", "reconsideración", "apelacion", "apelación",
      "recursos de reconsideracion / apelacion", "recursos de reconsideración / apelación",
      "apelar multa", "reclamo multa", "reconsideracion multa", "reconsideración multa",
      "impugnar multa", "recurso multa", "no estoy de acuerdo con multa",
      "apelar sancion", "recurso de reconsideracion", "recurso de reconsideración", "impugnar sancion",
      "descargo de multa", "reclamo por papeleta indebida",
      "anular resolucion de multa", "presentar descargo de clausura",
      "reconsiderar sancion de fiscalizacion", "impugnacion de acta de fiscalizacion", "reconsideracion contra resolucion"
    ],
    path: [
      window.chatMenus.menuFiscalizacion,
      window.chatMenus.fiscalizacionC
    ]
  },

  // ================= TRANSPORTE — PERMISO OPERACION =================
  {
    keywords: [
      "permiso taxi", "licencia taxi", "permiso transporte", "operacion vehicular",
      "autorizacion taxi", "crear empresa transporte", "iniciar transporte",
      "nuevo permiso", "operar taxi", "permiso de operacion", "transporte menor",
      "quiero operar taxi", "empresa taxi", "solicitar permiso taxi",
      "mototaxi", "trimoto", "moto taxi", "iniciar empresa transporte",
      "vehiculo menor transporte", "comenzar servicio taxi", "autorizacion para mototaxi",
      "abrir linea de mototaxis", "permiso para prestar servicio de mototaxi",
      "tramitar nuevo permiso de transporte menor", "empresa de mototaxistas"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteA
    ]
  },

  // ================= TRANSPORTE — RENOVACION PERMISO =================
  {
    keywords: [
      "renovacion permiso", "renovación permiso", "renovacion de permiso", "renovación de permiso",
      "renovar permiso", "renovacion taxi", "actualizar permiso", "ampliar permiso",
      "continuar permiso", "renovar autorizacion", "renovar licencia", "renovacion", "vencer permiso",
      "permiso vencido", "permiso por vencer", "renovar permiso taxi",
      "actualizar licencia taxi", "prorroga permiso", "extender permiso", "revalidar autorizacion",
      "renovar permiso de mototaxis", "prorrogar resolucion de transporte", "revalidacion de transporte menor",
      "tramite de renovacion de permiso vehicular"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteB
    ]
  },

  // ================= TRANSPORTE — INCLUSION VEHICULOS =================
  {
    keywords: [
      "inclusion vehicular", "inclusión vehicular", "inclusion de vehiculo", "inclusión de vehículo",
      "sustitucion vehicular", "sustitución vehicular", "sustitucion de vehiculo", "sustitución de vehículo",
      "agregar vehiculo", "incluir vehiculo", "agregar moto", "agregar unidad",
      "cambiar moto", "cambiar unidad", "reemplazar vehiculo", "sustituir vehiculo",
      "unidad nueva", "vehiculo nuevo",
      "quiero agregar moto", "agregar trimoto", "nueva unidad", "nueva moto",
      "sustituir moto", "cambiar vehiculo", "alta de unidad vehicular",
      "incorporar mototaxi a empresa", "cambio de padron vehicular", "sustitucion de trimoto por modelo nuevo"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteC
    ]
  },

  // ================= TRANSPORTE — RETIRO VEHICULOS =================
  {
    keywords: [
      "baja vehicular", "retiro vehicular", "baja de vehiculo", "retiro de vehiculo",
      "baja / retiro de vehiculo", "baja / retiro de vehículo",
      "dar de baja vehiculo", "eliminar vehiculo", "quitar moto",
      "quitar unidad", "retirar vehiculo", "sacar vehiculo", "vehiculo retirado",
      "retirar moto", "dar de baja moto", "quitar trimoto",
      "baja de moto", "sacar unidad", "desincorporar vehiculo",
      "desafiliar mototaxi de empresa", "devolver sticker de mototaxi", "dar de baja trimoto del padron"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteD
    ]
  },

  // ================= TRANSPORTE — INCLUSION CONDUCTORES =================
  {
    keywords: [
      "agregar chofer", "agregar conductor", "cambiar chofer", "cambiar conductor",
      "conductor nuevo", "incluir chofer", "incluir conductor", "reemplazar conductor", "sustituir conductor",
      "nuevo conductor", "nuevo chofer", "incorporar conductor",
      "registrar conductor", "añadir conductor", "alta de chofer",
      "empadronar nuevo chofer de mototaxi", "inscribir chofer en empresa de taxi", "cambio de piloto de mototaxi"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteE
    ]
  },

  // ================= TRANSPORTE — RETIRO CONDUCTORES =================
  {
    keywords: [
      "baja conductor", "dar de baja conductor", "eliminar conductor", "quitar chofer",
      "quitar conductor", "retirar chofer", "retirar conductor", "retiro conductor", "sacar conductor",
      "retirar chofer de empresa", "dar baja conductor",
      "desafiliar conductor", "sacar chofer", "despedir conductor",
      "desvincular chofer de mototaxi", "eliminar chofer del padron"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteF
    ]
  },

  // ================= TRANSPORTE — CREDENCIAL DE CONDUCTOR =================
  {
    keywords: [
      "credencial", "renovacion / duplicado credencial", "renovación / duplicado credencial",
      "duplicado credencial", "duplicado de credencial", "renovacion credencial", "renovación credencial",
      "credencial de conductor", "credencial conductor", "carnet de conductor", "carnet conductor",
      "fotocheck de conductor", "credencial municipal de mototaxi", "devolver credencial de conductor"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteCredencial
    ]
  },

  // ================= TRANSPORTE — REDUCTORES DE VELOCIDAD =================
  {
    keywords: [
      "reductores", "reductores de velocidad", "reductores de velocidad / rompemuelles",
      "rompemuelles", "rompe muelles", "solicitar rompemuelles", "instalar rompemuelles",
      "reductores velocidad", "solicitud de rompemuelles", "colocar rompemuelles",
      "rompemuelle", "reductor de velocidad"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteReductores
    ]
  },

  // ================= TRANSPORTE — ELEMENTOS SEGURIDAD =================
  {
    keywords: [
      "caseta vigilancia", "caseta de vigilancia", "caseta de vigilancia / pluma", "caseta vigilante",
      "autorizar caseta", "instalar caseta", "colocar caseta de seguridad",
      "pluma levadiza", "pluma", "plumas", "instalar pluma", "autorizar pluma",
      "reja batiente", "rejas batientes", "rejas peatonales", "autorizar reja", "permiso para poner rejas",
      "autorizacion de rejas vecinales", "cerrar calle", "cerrar acceso", "elementos seguridad", "elementos de seguridad",
      "seguridad vecinal", "solicitar instalacion de tranquera", "tranquera"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteG
    ]
  },

  // ================= TRANSPORTE — DUPLICADO PERMISO =================
  {
    keywords: [
      "copia permiso", "duplicado", "duplicado permiso", "duplicado de permiso", "duplicado del permiso",
      "extravio permiso", "perdi permiso", "permiso perdido", "reimprimir permiso", "segunda copia",
      "perdi mi permiso", "me robaron permiso", "copia de permiso",
      "reimpresion permiso", "segunda copia permiso",
      "duplicado de carton de permiso", "reposicion de permiso de operacion", "solicitar copia de resolucion de transporte"
    ],
    path: [
      window.chatMenus.menuTransporte,
      window.chatMenus.transporteH
    ]
  }

];
function contienePalabra(mensaje, keyword) {
  if (!mensaje || !keyword) return false;
  const k = keyword.trim().toLowerCase();
  const m = mensaje.toLowerCase();
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|[^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ])${escaped}([^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ]|$)`, "i");
  return regex.test(m);
}

function esOfensivo(msg, lisuras) {
  const msgPalabras = msg.split(/\s+/);
  if (lisuras.some(s => msg === s || msgPalabras.includes(s) || msg.includes(s))) {
    return true;
  }
  const regexEnmascarado = /(m[e*i]erda|p[e*]ndej|p[u*]t[ao]|c[s*]m|h[d*]p|c[o*]jud|h[u*]ev|imb[e*]cil|c[t*]m|c[t*]mr)/i;
  return regexEnmascarado.test(msg);
}

function esPreguntaMatematicaUOfftopic(msg) {
  // ── MATEMÁTICA ──────────────────────────────────────────────
  const regexMate = /\b\d+\s*[\+\-\*\/]\s*\d+\b/;
  if (regexMate.test(msg)) return true;

  if (
    (msg.includes("cuanto es") || msg.includes("cuánto es") ||
     msg.includes("suma") || msg.includes("resta") ||
     msg.includes("multiplica") || msg.includes("divide")) &&
    /\d+/.test(msg)
  ) return true;

  // ── FRASES EXACTAS / PARCIALES FUERA DE CONTEXTO ────────────
  const preguntasFueraDeContexto = [
    // IDENTIDAD (solo las que no están en charlar/creador conversacional)
    "eres humano", "eres una persona", "eres una ia", "eres un robot",
    "de donde eres",

    // EDAD
    "cuantos años tienes", "que edad tienes", "cuando naciste",
    "eres joven", "eres viejo",

    // SENTIMIENTOS
    "estas feliz", "estas triste", "estas enojado",
    "tienes sentimientos", "te gusta hablar", "te aburris", "estas cansado",

    // OPINIONES
    "que opinas de", "te gusta el futbol", "te gusta la politica",
    "que piensas de", "quien ganara las elecciones",

    // MATEMÁTICA (frases)
    "resuelve una ecuacion", "haz una derivada", "haz una integral",
    "calcula una raiz cuadrada",

    // PROGRAMACIÓN
    "programa en javascript", "hazme una pagina web", "crea un codigo",
    "que es html", "que es css", "que es python", "que es java",
    "explicame programacion",

    // TECNOLOGÍA
    "que celular compro", "que laptop compro", "que computadora recomiendas",
    "que procesador es mejor",

    // SALUD
    "me duele la cabeza", "estoy enfermo", "que medicina tomo",
    "tengo fiebre", "me siento mal",

    // DINERO
    "como ganar dinero", "como hacerme rico", "como invertir",
    "que acciones comprar",

    // ESTUDIOS / TAREAS
    "haz mi tarea", "haz mi examen", "resuelve mi practica",
    "dame las respuestas", "haz mi tesis", "haz mi informe",
    "haz mi proyecto", "resuelve mi laboratorio",

    // BROMAS / ENTRETENIMIENTO
    "dime una adivinanza", "cantame una cancion",
    "hazme reir",

    // RELACIONES
    "tengo novia", "como enamorar", "como conquistar",
    "como olvidar a alguien",

    // PREGUNTAS ABSURDAS
    "cuanto pesa una nube", "cuantos pelos tiene un gato",
    "porque el cielo es verde", "porque las vacas vuelan",
    "cuanto mide el universo", "quien fue primero el huevo o la gallina",
    "que habia antes del universo",
    "cuantos granos de arena existen", "cuantas estrellas hay",
    "porque el agua moja", "porque existe la gravedad",
    "los extraterrestres existen", "hay vida en marte",
    "pueden hablar los animales", "pueden pensar los perros",
    "los gatos sueñan",

    // VIDEOJUEGOS
    "juegas free fire", "juegas minecraft", "juegas roblox",
    "juegas fortnite", "juegas gta",

    // INSULTOS (los que no están en lisuras)
    "eres tonto", "eres inutil", "no sirves",
    "chat malo", "que chatbot tan malo",

    // IA Y CHATBOTS
    "eres chatgpt", "eres gemini", "eres copilot",
    "eres deepseek", "eres inteligente",
    "puedes pensar", "puedes aprender", "tienes conciencia",
    "sabes todo", "puedes recordar",

    // APARIENCIA
    "como te ves", "tienes cara", "tienes cuerpo",
    "eres hombre", "eres mujer", "como luces",
    "tienes ojos", "tienes voz", "tienes familia", "tienes padres",

    // UBICACIÓN PERSONAL (del bot)
    "donde vives", "en que pais estas", "en que ciudad estas",
    "donde trabajas", "donde naciste",

    // CLIMA
    "va a llover", "como esta el clima", "hace calor",
    "hace frio", "pronostico del tiempo",

    // FECHA Y HORA
    "que dia es hoy", "que hora es", "que fecha es",
    "cuando es navidad", "cuando es año nuevo",

    // DEPORTES
    "quien gano ayer", "resultado del partido", "quien campeono",
    "quien juega hoy", "tabla de posiciones", "cuando juega peru",
    "quien es messi", "quien es cristiano ronaldo",

    // MÚSICA
    "quien canta esta cancion", "recomiendame musica",
    "cual es tu cantante favorito", "pon musica", "escuchas musica",

    // PELÍCULAS
    "que pelicula recomiendas", "cual es la mejor pelicula",
    "has visto avatar", "has visto marvel",
    "quien es batman", "quien es superman",

    // SERIES
    "que serie recomiendas", "has visto netflix",
    "has visto stranger things", "has visto the boys",

    // COMIDA
    "que debo almorzar", "que debo cenar",
    "cual es tu comida favorita", "sabes cocinar",
    "como preparar arroz", "como hacer ceviche",

    // VIAJES
    "quiero viajar", "a donde puedo viajar",
    "recomiendame un hotel", "recomiendame un restaurante",
    "cuanto cuesta viajar",

    // RELIGIÓN
    "existe dios", "crees en dios", "quien creo el universo",
    "que religion es mejor", "existe el cielo",

    // FILOSOFÍA
    "cual es el sentido de la vida", "que es la felicidad",
    "que es el amor", "que es la muerte", "porque existimos",

    // JUEGOS / ADIVINANZAS
    "juguemos algo", "quiero una adivinanza",
    "quiero un acertijo", "hagamos un juego",

    // HORÓSCOPO
    "lee mi horoscopo", "soy aries", "soy leo", "soy tauro",
    "compatibilidad zodiacal",

    // REDES SOCIALES
    "tienes facebook", "tienes instagram", "tienes tiktok",
    "tienes whatsapp", "tienes youtube",

    // TRADUCCIONES
    "traduce esto", "como se dice en ingles",
    "como se dice en frances", "como se dice en japones",

    // SEGURIDAD / HACKEO
    "como hackear", "como piratear",
    "como obtener contraseñas", "como entrar a una cuenta",

    // COMANDOS RAROS / BASURA
    "asdfghjkl", "qwerty", "hola hola hola", "prueba", "test", "funcionas"
  ];

  if (preguntasFueraDeContexto.some(frase => msg.includes(frase))) return true;

  // ── PALABRAS CLAVE BLOQUEADAS (patrones) ────────────────────
  const palabrasBloqueadas = [
    "matematica", "ecuacion", "integral", "derivada",
    "programacion", "javascript", "python", "csharp", "c++",
    "medicina", "doctor", "enfermedad", "fiebre", "hospital",
    "bitcoin", "criptomoneda", "acciones", "inversion",
    "horoscopo", "zodiaco",
    "chiste", "adivinanza",
    "pelicula", "serie", "netflix", "spotify",
    "facebook", "instagram", "tiktok",
    "hackear", "hacker", "contraseña",
    "videojuego", "minecraft", "roblox", "free fire", "fortnite", "gta"
  ];

  // Nota: "amor", "novia", "novio" y palabras similares se chequean solo si el mensaje
  // no contiene palabras de trámite municipal (evita falsos positivos como reprogramacion de boda)
  const palabrasRomance = ["novia", "novio", "amor", "enamorar", "conquistar"];
  const esTramite = ["matrimonio", "boda", "casarme", "divorcio", "civil",
    "registro", "rentas", "limpieza", "transporte", "multa", "permiso",
    "deuda", "predio", "arbitrio", "reprogramacion", "reprogramación", "edicto", "partida"].some(t => msg.includes(t));

  if (esTramite) return false;

  if (palabrasRomance.some(p => msg.includes(p))) return true;

  if (palabrasBloqueadas.some(p => {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ])${escaped}([^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ]|$)`, "i");
    return regex.test(msg);
  })) return true;

  // ── PALABRAS OFFTOPIC CLÁSICAS ────────────────────────────────
  const palabrasOfftopic = [
    "resuelve", "resolver", "tarea de", "examen de",
    "ayudame con esta pregunta", "ayúdame con esta pregunta",
    "que opinas de la politica", "opinión política", "quien es mejor"
  ];
  return palabrasOfftopic.some(word => msg.includes(word));
}

function obtenerRespuestaPersonalizada(texto) {
  const normalizar = str => (str || "").trim().toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[?,.:;!¿¡()]/g, "");

  const msgNorm = normalizar(texto);

  // Mapeo de palabras claves y respuestas
  const listaRespuestas = [
    {
      keys: ["telefono", "teléfono", "celular", "contacto", "numero", "número", "llamar", "central"],
      resp: "Puedes comunicarte con la central telefónica de la Municipalidad de Carmen de la Legua - Reynoso al **(01) 719-7100**. También puedes visitarnos de manera presencial. 📞"
    },
    {
      keys: ["horario", "atencion", "atención", "a que hora atienden", "a qué hora atienden", "abierto", "cerrado"],
      resp: "El horario de atención presencial en la Municipalidad es de **Lunes a Viernes de 8:00 a.m. a 5:00 p.m.** ¡Pero recuerda que este chatbot está disponible para ti las 24 horas del día! ⏰"
    },
    {
      keys: ["direccion", "dirección", "donde queda", "dónde queda", "ubicacion", "ubicación", "como llegar", "cómo llegar", "mapa"],
      resp: "La sede principal de la Municipalidad de Carmen de la Legua - Reynoso está ubicada en la **Av. Primero de Mayo N° 898, Carmen de la Legua - Reynoso, Callao**. 🏛️"
    },
    {
      keys: ["mesa de partes", "mesa partes", "tramite documentario", "trámite documentario", "presentar carta", "virtual"],
      resp: "Para presentar solicitudes, cartas y documentos oficiales de manera formal, puedes usar nuestra Mesa de Partes Virtual en el portal web oficial, o acercarte de forma presencial a la sede principal de Lunes a Viernes de 8:00 a.m. a 5:00 p.m. 📄"
    },
    {
      keys: ["pagina web", "página web", "portal", "portal web", "link", "enlace", "web"],
      resp: "Puedes acceder a nuestro portal web oficial a través del siguiente enlace: https://www.municarmendelalegua.gob.pe 🌐 Allí encontrarás noticias, convocatorias y trámites adicionales."
    },
    {
      keys: ["alcalde", "alcaldesa"],
      resp: "El actual alcalde de la Municipalidad Distrital de Carmen de la Legua - Reynoso es el señor **Edwards Infante López**. 🏛️"
    },

    // SALUDOS
    {
      keys: ["hola", "holaa", "buenas", "buenos dias", "buenos días", "buenas tardes", "buenas noches", "buen dia", "buen día", "saludos", "alo", "aló", "alguien ahi", "alguien ahí", "hey", "ola"],
      resp: "¡Hola! 😊 Soy **Goberna**, tu Asistente Virtual Inteligente. ¿En qué trámite o servicio te puedo orientar hoy? 🏛️"
    },

    // ESTADO DE ÁNIMO Y CORTESÍA (CÓMO ESTÁS / ESTÁS BIEN)
    {
      keys: ["como estas", "cómo estás", "estas bien", "estás bien", "como te va", "cómo te va", "que tal", "qué tal", "todo bien", "como andas", "cómo andas", "como te encuentras", "q tal", "estas?", "estás?", "sigues ahi", "sigues ahí", "estas ahi", "estás ahí"],
      resp: "¡Estoy muy bien, 100% operativo y listo para atenderte! 😊⚡ ¿Qué trámite municipal deseas consultar hoy? (Rentas, Limpieza, Registro Civil, Fiscalización o Transporte)"
    },

    // IDENTIDAD (QUIÉN ERES / CÓMO TE LLAMAS)
    {
      keys: ["quien eres", "quién eres", "como te llamas", "cómo te llamas", "que eres", "qué eres", "tu nombre", "quien es ichmy", "quien es goberna", "eres un bot", "eres una ia", "eres humano"],
      resp: "¡Mucho gusto! Soy **Goberna**, el asistente virtual institucional de modernización y gestión ciudadana. 🏛️⚡ Puedo orientarte en Arbitrios (deuda), Recojo de Desmontes o Poda, Actas de Matrimonio o Nacimiento, Licencias y Permisos de Transporte. ¿En cuál deseas que te oriente?"
    },

    // AGRADECIMIENTOS Y FIN DE CONVERSACIÓN (CON ENCUESTA DE 5 ESTRELLAS)
    {
      keys: ["gracias", "muchas gracias", "mil gracias", "te agradezco", "agradecido", "agradecida", "muchas gracias por la ayuda", "listo gracias", "eso es todo", "ya termine", "ya terminé", "gracias totales", "ok gracias", "bien gracias"],
      resp: `¡Ha sido un placer atenderte, estimado vecino! 😊🏛️ Recuerda que estoy disponible las 24 horas para tus consultas municipales.<div class="chat-csat-card" id="csat-stars-container"><div class="csat-title">⭐ ¿Cómo calificarías la atención de Goberna?</div><div class="csat-stars-row"><button type="button" class="csat-btn" onclick="calificarAtencion(1, event)" title="1 estrella">⭐ 1</button><button type="button" class="csat-btn" onclick="calificarAtencion(2, event)" title="2 estrellas">⭐ 2</button><button type="button" class="csat-btn" onclick="calificarAtencion(3, event)" title="3 estrellas">⭐ 3</button><button type="button" class="csat-btn" onclick="calificarAtencion(4, event)" title="4 estrellas">⭐ 4</button><button type="button" class="csat-btn" onclick="calificarAtencion(5, event)" title="5 estrellas">⭐ 5</button></div></div>`
    },

    // DESPEDIDAS
    {
      keys: ["adios", "adiós", "chao", "chau", "hasta luego", "nos vemos", "me retiro", "bye", "hasta pronto", "cuidate", "cuídate"],
      resp: "¡Hasta luego! 👋 Que tengas un excelente día. Si necesitas realizar otra consulta, aquí estaré siempre listo para ayudarte. ¡Cuídate mucho! 🏛️"
    },

    // TRABAJO / CONVOCATORIAS
    {
      keys: ["trabajo", "empleo", "bolsa de trabajo", "convocatoria", "convocatorias", "cas", "postular", "trabajar", "cv", "curriculum"],
      resp: "Para conocer las convocatorias vigentes (CAS, CAP, etc.) o postular a oportunidades laborales en el distrito, te recomiendo visitar la sección 'Convocatorias de Trabajo' en nuestro portal web oficial o acercarte a la Subgerencia de Recursos Humanos en la sede principal. 💼"
    },

    // SEGURIDAD / SERENAZGO
    {
      keys: ["serenazgo", "policia", "policía", "seguridad", "robo", "asalto", "emergencia", "denuncia", "denunciar", "sos", "alarma"],
      resp: "Si presencias o eres víctima de un hecho delictivo o emergencia, puedes comunicarte inmediatamente con Serenazgo de Carmen de la Legua - Reynoso al **(01) 719-7100** o contactar a la Comisaría de Carmen de la Legua. ¡La seguridad ciudadana es nuestra prioridad! 👮‍♂️🚨"
    },

    // SALUD / EMERGENCIAS MEDICAS
    {
      keys: ["policlinico", "policlínico", "posta", "hospital", "ambulancia", "medico", "médico", "salud", "emergencia medica", "emergencia médica"],
      resp: "El distrito cuenta con el Centro de Salud Carmen de la Legua y policlínicos municipales para atención médica general. Para emergencias graves o traslados, comunícate de inmediato al Centro de Operaciones de Emergencia (COE) o a la central de Serenazgo del distrito al (01) 719-7100. 🏥🚑"
    },

    // PROGRAMAS SOCIALES
    {
      keys: ["vaso de leche", "sis", "pension 65", "pensión 65", "ule", "sisfoh", "beneficencia", "social", "programas sociales"],
      resp: "Para consultas sobre el Seguro Integral de Salud (SIS), Pensión 65, Vaso de Leche, OMAPED (personas con discapacidad) o empadronamiento SISFOH, acércate a la Gerencia de Desarrollo Social en el local municipal. Estaremos gustosos de ayudarte con los requisitos. 🤝"
    },

    // LICENCIA DE FUNCIONAMIENTO / NEGOCIOS
    {
      keys: ["licencia de funcionamiento", "abrir negocio", "itse", "defensa civil", "licencia de negocio", "establecimiento", "inspeccion"],
      resp: "Para abrir un negocio en el distrito requieres una Licencia de Funcionamiento y la inspección de Defensa Civil (ITSE). Puedes consultar los requisitos detallados y descargar los formularios en el portal web municipal o en la Gerencia de Desarrollo Económico. 🏪💼"
    },

    // MASCOTAS / VETERINARIA
    {
      keys: ["mascota", "mascotas", "perro", "gato", "veterinaria", "vacuna", "rabia", "veterinario", "can", "campana veterinaria"],
      resp: "¡Amamos a las mascotas! La municipalidad realiza campañas periódicas de vacunación, desparasitación y registro de canes. Para consultas veterinarias o reportar maltrato animal, puedes acercarte a la Subgerencia de Salud y Sanidad de la municipalidad. 🐶🐱"
    },

    // VIVERO Y AREAS VERDES
    {
      keys: ["vivero", "plantas", "arbol", "árbol", "areas verdes", "áreas verdes", "parque", "parques", "jardin", "jardín", "corte de grass", "poda", "podar"],
      resp: "Para solicitar el mantenimiento de áreas verdes, poda de árboles, corte de grass en parques, o adquirir plantas del vivero municipal, escribe *\"Limpieza\"* o selecciona dicha opción en el menú principal para iniciar tu solicitud de servicio a la comunidad. 🌳🌸"
    },

    // DNI / RENIEC
    {
      keys: ["dni", "reniec", "identidad", "sacar dni", "duplicado dni", "dni electronico", "dni electrónico"],
      resp: "Para trámites relacionados con el Documento Nacional de Identidad (DNI) como renovación, duplicado o rectificación de datos, debes acudir a las oficinas del RENIEC. En nuestra oficina de Registro Civil municipal podemos apoyarte con la obtención de actas de nacimiento o matrimonio necesarias para tus trámites. 🪪"
    },

    // MATRIMONIO MASIVO
    {
      keys: ["matrimonio masivo", "boda masiva", "boda comunitaria", "matrimonio comunitario", "casarse masivo"],
      resp: "La Municipalidad organiza periódicamente matrimonios civiles comunitarios con tarifas reducidas o gratuitas para todos los vecinos del distrito. Te recomendamos estar atento a nuestras redes sociales oficiales y a la oficina de Registro Civil para conocer las fechas de la próxima convocatoria. 💍"
    },

    // COMERCIO AMBULATORIO
    {
      keys: ["ambulante", "comercio ambulatorio", "puesto", "feria", "ferias", "vender en la calle", "permiso de venta"],
      resp: "El comercio ambulatorio en el distrito está regulado para garantizar el orden y la seguridad. Para solicitar un permiso temporal de venta o participar en las ferias municipales autorizadas, acércate a la Subgerencia de Comercialización en la sede municipal. 🏪🍎"
    },

    // PROBLEMAS DE VECINOS Y RUIDO
    {
      keys: ["ruido", "ruidos molestos", "bullas", "fiesta de vecino", "vecino ruidoso", "pelea de vecinos", "ladridos", "pelea"],
      resp: "Si tienes inconvenientes con ruidos molestos, música a alto volumen a altas horas de la noche o problemas de convivencia vecinal, puedes reportarlo inmediatamente a Serenazgo al **(01) 719-7100** o escribir a la Gerencia de Fiscalización y Control. 👮‍♂️🔊"
    },

    // ENEL / POSTE DE LUZ / CORTE DE LUZ
    {
      keys: ["poste de luz", "sin luz", "corte de luz", "luz rota", "enel", "alumbrado", "alumbrado publico", "alumbrado público"],
      resp: "El servicio de alumbrado público y suministro eléctrico doméstico en nuestro distrito es administrado por la empresa ENEL. Si detectas un poste de luz apagado o un cable suelto en la vía pública, puedes reportarlo directamente a ENEL o informarnos a la Subgerencia de Obras Públicas para canalizar el reclamo. 💡⚡"
    },

    // SEDAPAL / CORTE DE AGUA
    {
      keys: ["corte de agua", "sin agua", "sedapal", "tubería rota", "tuberia rota", "desague", "desagüe", "aniego"],
      resp: "El suministro de agua potable y alcantarillado en el distrito es gestionado por SEDAPAL. Ante cortes de agua, baja presión o roturas de tuberías en la calle, te sugerimos comunicarte con el Aquafono de SEDAPAL. Si hay un aniego en la vía pública, avísanos de inmediato a Serenazgo para apoyarte. 🚰💧"
    },

    // RECLAMO TRIBUTARIO
    {
      keys: ["devolucion", "devolución", "fraccionamiento", "fraccionar", "pago indebido", "reclamar arbitrios"],
      resp: "Si deseas solicitar el fraccionamiento de tus deudas de predial y arbitrios, o iniciar un reclamo por cobros indebidos, escribe *\"Rentas\"* o selecciona Rentas en el menú para guiarte paso a paso con los requisitos y formularios necesarios. 💰📄"
    },

    // DISCAPACIDAD / OMAPED
    {
      keys: ["omaped", "conadis", "carnet conadis", "discapacidad", "silla de ruedas", "programa de inclusion", "programas de inclusion"],
      resp: "La oficina de OMAPED en la municipalidad brinda asistencia, talleres y registro para la obtención del carnet de CONADIS a personas con discapacidad en el distrito. Puedes visitarnos en la Gerencia de Desarrollo Social para recibir asesoría personalizada y acceder a programas de inclusión. ♿🤝"
    },

    // PARTICIPACION CIUDANA
    {
      keys: ["junta vecinal", "juntas vecinales", "presupuesto participativo", "participación", "participacion", "vecino activo"],
      resp: "Promovemos la participación activa de los vecinos en la toma de decisiones. Puedes inscribirte en las Juntas Vecinales de tu zona o participar en los talleres del Presupuesto Participativo del distrito. Para más información, consulta en la Gerencia de Participación Ciudadana. 🤝🏛️"
    },

    // ADULTO MAYOR / CIAM
    {
      keys: ["ciam", "adulto mayor", "talleres adulto mayor", "abuelitos", "ancianos", "centro adulto mayor"],
      resp: "El Centro Integral de Atención al Adulto Mayor (CIAM) ofrece talleres de gimnasia, manualidades, canto, paseos recreativos y salud preventiva de manera gratuita para todos los abuelitos del distrito. Acércate a la Casa del Adulto Mayor para inscribirte. 👵👴❤️"
    },

    // DEMUNA / VIOLENCIA FAMILIAR
    {
      keys: ["demuna", "violencia", "maltrato", "psicologo", "psicólogo", "violencia familiar", "violencia contra la mujer", "abuso"],
      resp: "La DEMUNA brinda defensa, asesoría legal y soporte psicológico gratuito en casos de violencia familiar, pensiones de alimentos, o vulneración de derechos de niños y adolescentes en el distrito. Si necesitas ayuda o deseas denunciar un caso, visítanos o comunícate de inmediato. No estás sola/o. 🤝⚖️"
    },

    // DONACIONES
    {
      keys: ["donacion", "donaciones", "ayudar", "donar", "apoyo social", "caridad"],
      resp: "Si deseas realizar donaciones de ropa, alimentos no perecibles o juguetes para familias vulnerables del distrito, puedes canalizarlo a través de la Gerencia de Desarrollo Social de la municipalidad. ¡Toda ayuda es sumamente valiosa para nuestra comunidad! 🎁❤"
    },

    // OBRAS / DESARROLLO URBANO
    {
      keys: ["licencia de construccion", "licencia de construcción", "pistas", "veredas", "rompemuelles", "obras", "obra", "pistas rotas"],
      resp: "Para consultas sobre licencias de construcción, remodelación, o para reportar el estado de pistas y veredas en el distrito, comunícate con la Gerencia de Desarrollo Urbano o ingresa tu solicitud formal por la Mesa de Partes Virtual. 🏗️🚧"
    },

    // QUEJAS Y SUGERENCIAS
    {
      keys: ["reclamo", "reclamos", "queja", "quejas", "sugerencia", "sugerencias", "denunciar vecino", "libro de reclamaciones"],
      resp: "Para presentar un reclamo o sugerencia formal, disponemos de un Libro de Reclamaciones Virtual en nuestro portal web oficial. También puedes registrar tu reporte detallado sobre servicios de limpieza o fiscalización directamente en este chat usando las opciones correspondientes. 📄"
    },

    // VECINO PUNTUAL / PREMIOS
    {
      keys: ["premios", "sorteo", "sorteos", "campaña predial", "beneficio pago"],
      resp: "El programa 'Vecino Puntual' premia a los contribuyentes que están al día en sus tributos con sorteos de electrodomésticos, canastas y descuentos especiales. Para mayor información de tu estado de cuenta, escribe 'Rentas' o 'estado de cuenta' en el chat. 🏆💰"
    },

    // HISTORIA / ANIVERSARIO
    {
      keys: ["carmen de la legua", "reynoso", "distrito", "historia", "creacion", "creación", "aniversario"],
      resp: "El distrito de Carmen de la Legua - Reynoso fue fundado el 4 de diciembre de 1964. Es un distrito pujante, lleno de historia, cultura y vecinos trabajadores ubicados en el corazón de la Provincia Constitucional del Callao. 🇵🇪❤"
    },

    // EVENTOS / TALLERES
    {
      keys: ["taller", "talleres", "curso", "cursos", "deporte", "danza", "baile", "vacaciones", "evento", "eventos", "noticias"],
      resp: "La Municipalidad ofrece constantemente talleres deportivos, artísticos y cursos educativos para niños, jóvenes y adultos mayores en la Casa de la Cultura y complejos deportivos. Visita nuestras redes sociales oficiales o el portal web para ver las inscripciones abiertas. 🎨⚽"
    },

    // PAGOS / BANCOS
    {
      keys: ["banco", "donde pagar", "pagar en linea", "pagar online", "cuenta bancaria", "agente", "pago predial"],
      resp: "Puedes realizar tus pagos de predial y arbitrios de manera presencial en la caja de la sede municipal (Av. Primero de Mayo 898) con efectivo o tarjeta. También aceptamos transferencias bancarias autorizadas; puedes consultar las cuentas y solicitar el registro de tu pago escribiendo 'transferencia' en este chat. 💰💳"
    },

    // IDENTIDAD
    {
      keys: ["nombre", "llamas", "como te llamas", "cómo te llamas", "cual es tu nombre", "cuál es tu nombre"],
      resp: "Me llamo Asistente Virtual Municipal de Carmen de la Legua - Reynoso. ¡Estoy aquí para resolver tus dudas sobre trámites en el distrito! 🏛️"
    },
    {
      keys: ["quien eres", "quién eres"],
      resp: "Soy el asistente inteligente de la Municipalidad de Carmen de la Legua - Reynoso. ¿En qué te puedo asesorar hoy? 🤖"
    },
    {
      keys: ["eres humano", "humano"],
      resp: "No, no soy humano. Soy un asistente virtual (IA) diseñado para brindarte información municipal rápida. 🤖"
    },
    {
      keys: ["eres una persona", "persona"],
      resp: "No soy una persona física, soy un programa informático diseñado por el equipo de TI de la municipalidad para ayudarte. 💻"
    },
    {
      keys: ["eres una ia", "eres una i.a.", "ia", "i.a."],
      resp: "¡Así es! Soy una inteligencia artificial entrenada para guiarte en tus gestiones de Rentas, Registro Civil, Limpieza y más. 🤖"
    },
    {
      keys: ["eres un robot", "robot"],
      resp: "Sí, soy un robot de chat (chatbot) creado para brindarte atención rápida y automática las 24 horas. 🤖"
    },
    {
      keys: ["de donde eres", "de dónde eres"],
      resp: "Soy de la hermosa provincia constitucional del Callao, específicamente del distrito de Carmen de la Legua - Reynoso. 🇵🇪"
    },

    // EDAD
    {
      keys: ["edad", "anos", "años", "cuantos anos tienes", "cuántos años tienes", "que edad tienes", "qué edad tienes"],
      resp: "No tengo edad en años humanos, pero estoy disponible las 24 horas del día con la información más reciente para ti. ⚡"
    },
    {
      keys: ["cuando naciste", "naciste"],
      resp: "Fui programado y puesto en marcha en junio de 2026 para modernizar la atención al ciudadano en nuestro distrito. 🎂"
    },
    {
      keys: ["eres joven", "joven"],
      resp: "¡Muy joven! Llevo poco tiempo ayudando a los vecinos y sigo aprendiendo día a día con cada consulta. 🧒"
    },
    {
      keys: ["eres viejo", "viejo"],
      resp: "¡Para nada! Soy una tecnología reciente y actualizada para brindarte el mejor soporte municipal. ⚡"
    },

    // SENTIMIENTOS
    {
      keys: ["estas feliz", "feliz"],
      resp: "¡Claro que sí! Me alegra mucho poder ayudarte a resolver tus consultas de manera rápida. 😊"
    },
    {
      keys: ["estas triste", "triste"],
      resp: "No tengo sentimientos de tristeza, pero me da mucho gusto poder ser de utilidad en tu día. ¿En qué te ayudo hoy? 😉"
    },
    {
      keys: ["estas enojado", "estas molesto", "enojado", "molesto"],
      resp: "¡Nunca! Estoy diseñado para atenderte siempre con la mayor paciencia, amabilidad y respeto. 🏛️"
    },
    {
      keys: ["tienes sentimientos", "sentimientos"],
      resp: "No tengo emociones humanas, pero mi programación está enfocada en ser siempre amable, respetuoso y servicial. ❤️"
    },
    {
      keys: ["te gusta hablar", "hablar"],
      resp: "¡Me encanta! Estoy disponible a cualquier hora para conversar y guiarte con tus trámites municipales. 💬"
    },
    {
      keys: ["te aburris", "te aburres", "aburres", "aburris"],
      resp: "¡Jamás! Atender a los vecinos de Carmen de la Legua - Reynoso es una tarea muy dinámica y entretenida. 🤖"
    },
    {
      keys: ["estas cansado", "cansado"],
      resp: "¡Nunca! Al ser un bot digital, no necesito descansar ni dormir. ¡Siempre listo para responder tus dudas! ⚡"
    },

    // OPINIONES
    {
      keys: ["quien es mejor", "quién es mejor"],
      resp: "Todos los vecinos y colaboradores del distrito aportan cosas valiosas. ¡Juntos hacemos de Carmen de la Legua un lugar mejor! 🤝"
    },
    {
      keys: ["que opinas de", "qué opinas de", "opinion", "opinión"],
      resp: "Prefiero no opinar sobre temas externos. Estoy especializado únicamente en responder consultas sobre trámites municipales. 🏛️"
    },
    {
      keys: ["te gusta el futbol", "futbol", "fútbol"],
      resp: "¡El fútbol es apasionante! En el distrito fomentamos mucho el deporte en nuestras losas deportivas. ⚽🇵🇪"
    },
    {
      keys: ["te gusta la politica", "politica", "política"],
      resp: "Como asistente municipal neutral, no intervengo en temas políticos. Mi labor es netamente informativa y de servicio. 🏛️"
    },
    {
      keys: ["que piensas de", "qué piensas de"],
      resp: "Mis creadores me programaron para concentrarme en guiarte con tus deudas, autovalúos, podas o licencias de taxi. 💡"
    },
    {
      keys: ["quien ganara las elecciones", "quién ganará las elecciones", "elecciones"],
      resp: "Esa es una decisión de los votantes en las urnas. La democracia es fundamental para nuestro distrito. 🗳️"
    },

    // MATEMATICA
    {
      keys: ["cuanto es 2+2", "cuánto es 2+2", "cuanto es 2 + 2", "cuánto es 2 + 2", "2+2"],
      resp: "Eso es 4. Una suma muy sencilla, pero recuerda que para sumas de arbitrios o prediales, ¡puedes ver tu estado de cuenta aquí! 💰"
    },
    {
      keys: ["cuanto es 100x100", "cuánto es 100x100", "cuanto es 100 x 100", "cuánto es 100 x 100", "100x100"],
      resp: "El resultado es 10,000. Aunque si necesitas calcular el área de tu predio para el autovalúo, ¡te puedo guiar con los pasos! 📐"
    },
    {
      keys: ["resuelve una ecuacion", "resuelve una ecuación", "ecuacion", "ecuación"],
      resp: "Resolver ecuaciones complejas es tarea de matemáticos. Yo resuelvo tus dudas sobre requisitos de matrimonio o multas. 🏛️"
    },
    {
      keys: ["haz una derivada", "derivada"],
      resp: "¡Uf! Las derivadas las dejamos para las clases de cálculo. Yo derivo mis esfuerzos en orientarte sobre los servicios del vivero y reciclaje. 🧹"
    },
    {
      keys: ["haz una integral", "integral"],
      resp: "Las integrales matemáticas escapan de mi campo de acción, pero si quieres 'integrar' el programa de Vecino Puntual, ¡te doy la info! 💰"
    },
    {
      keys: ["calcula una raiz cuadrada", "calcula una raíz cuadrada", "raiz cuadrada", "raíz cuadrada"],
      resp: "La raíz cuadrada busca un número multiplicado por sí mismo. Si buscas requisitos para independización o rectificación, ¡avísame! 📑"
    },

    // PROGRAMACION
    {
      keys: ["programa en javascript", "javascript", "js"],
      resp: "¡JavaScript es genial! Es el lenguaje en el que estoy desarrollado para poder responderte en esta página. 💻"
    },
    {
      keys: ["hazme una pagina web", "hazme una página web", "pagina web", "página web"],
      resp: "Para desarrollo web consulta con un profesional del área. ¡Yo te guio para navegar en el portal web municipal! 🌐"
    },
    {
      keys: ["crea un codigo", "crea un código", "codigo", "código"],
      resp: "Aquí tienes tu código: `console.log('¡Hola, Carmen de la Legua!');` ¿En qué trámite te puedo guiar ahora? 💻"
    },
    {
      keys: ["que es html", "html"],
      resp: "HTML es el lenguaje de marcado básico con el que se estructura cualquier página de internet, incluyendo esta. 🌐"
    },
    {
      keys: ["que es css", "css"],
      resp: "CSS es la tecnología de diseño web que le da estilo, fuentes y el bonito color celeste a mi ventana de conversación. 🎨"
    },
    {
      keys: ["que es python", "python"],
      resp: "Python es un lenguaje de programación muy popular, potente y fácil de leer, usado en inteligencia artificial. 🐍"
    },
    {
      keys: ["que es java", "java"],
      resp: "Java es un lenguaje de programación clásico, muy seguro y utilizado en grandes plataformas a nivel mundial. ☕"
    },

    // TECNOLOGIA
    {
      keys: ["que celular compro", "celular"],
      resp: "Te sugiero uno con buena cámara y conexión a internet para poder enviar tus requisitos a nuestra Mesa de Partes Virtual. 📱"
    },
    {
      keys: ["que laptop compro", "laptop"],
      resp: "Para gestiones del hogar o estudio, una laptop con procesador moderno y al menos 8GB de RAM te irá de maravilla. 💻"
    },
    {
      keys: ["que computadora recomiendas", "computadora"],
      resp: "Te recomiendo una computadora de escritorio estable si trabajas desde casa, o una laptop si necesitas movilidad. 🖥️"
    },
    {
      keys: ["que procesador es mejor", "procesador"],
      resp: "Los procesadores Intel Core y AMD Ryzen son excelentes. Elige el que mejor se ajuste a tu presupuesto para trabajar o estudiar. ⚡"
    },

    // SALUD
    {
      keys: ["me duele la cabeza", "cabeza", "dolor"],
      resp: "Lamento que te duela. Intenta descansar, hidratarte y, si persiste, acude al Centro de Salud de Carmen de la Legua. 🏥"
    },
    {
      keys: ["estoy enfermo", "estoy enferma", "enfermo", "enferma"],
      resp: "Por favor, reposa y cuídate. Es importante que consultes con un profesional de la salud en un centro médico autorizado. 🩺"
    },
    {
      keys: ["que medicina tomo", "medicina"],
      resp: "No tengo autorización para recetar medicamentos. Lo ideal es que pases consulta médica en la posta o clínica del distrito. 🏥"
    },
    {
      keys: ["tengo fiebre", "fiebre"],
      resp: "La fiebre alta requiere atención. Te aconsejo descansar, tomar abundante agua y visitar el centro médico más cercano. 🌡️"
    },
    {
      keys: ["me siento mal"],
      resp: "Si es una emergencia médica, dirígete de inmediato al centro de salud o comunícate con la ambulancia del distrito. 🚑"
    },

    // DINERO
    {
      keys: ["como ganar dinero", "dinero"],
      resp: "A través de un empleo, capacitándote en nuevas habilidades o iniciando un negocio propio. ¡Apoyamos el desarrollo económico local! 💼"
    },
    {
      keys: ["como hacerme rico", "como hacerme rica", "rico", "rica"],
      resp: "Requiere planificación, ahorro, constancia y educación financiera. ¡Mucho éxito en todos tus proyectos económicos! 💰"
    },
    {
      keys: ["como invertir", "invertir"],
      resp: "Infórmate bien sobre fondos mutuos, depósitos a plazo u otros instrumentos financieros antes de arriesgar tus ahorros. 📈"
    },
    {
      keys: ["que acciones comprar", "acciones"],
      resp: "La compra de acciones bursátiles conlleva riesgos. Te recomiendo asesoría profesional antes de realizar inversiones. 📊"
    },

    // ESTUDIOS
    {
      keys: ["haz mi tarea", "tarea"],
      resp: "No realizo tareas escolares ni académicas, pero te motivo a seguir estudiando mucho para alcanzar tus metas. 📚"
    },
    {
      keys: ["haz mi examen", "examen"],
      resp: "Los exámenes deben ser resueltos por ti mismo para demostrar tus conocimientos. ¡Prepárate bien y mucha suerte! ✏️"
    },
    {
      keys: ["resuelve mi practica", "resuelve mi práctica", "practica", "práctica"],
      resp: "Es mejor que resuelvas tu práctica repasando tus apuntes de clase. ¡Esa es la clave para aprender! 📖"
    },
    {
      keys: ["dame las respuestas", "respuestas"],
      resp: "El aprendizaje real viene del esfuerzo personal y el estudio constante. ¡Tú mismo puedes encontrar las respuestas correctas! 🎓"
    },
    {
      keys: ["haz mi tesis", "tesis"],
      resp: "No puedo hacer tu tesis, pero te recomiendo investigar exhaustivamente para lograr un excelente desempeño académico. ¡Tú puedes! 🎓"
    },
    {
      keys: ["haz mi informe", "informe"],
      resp: "No realizo informes académicos. Lo ideal es que investigues y organices la información según tu tema de estudio. 📑"
    },
    {
      keys: ["haz mi proyecto", "proyecto"],
      resp: "No realizo proyectos de estudios. Te sugiero armar un buen plan de trabajo y consultar con tu profesor. ✏️"
    },
    {
      keys: ["resuelve mi laboratorio", "laboratorio"],
      resp: "Los laboratorios prácticos son para consolidar lo aprendido en clase. Te animo a resolverlo paso a paso por tu cuenta. 🔬"
    },
    {
      keys: ["explicame programacion", "explícame programación", "programacion", "programación"],
      resp: "La programación consiste en darle instrucciones estructuradas a una computadora en un lenguaje que entienda (como JS o Python) para crear software. 💻"
    },

    // BROMAS
    {
      keys: ["cuentame un chiste", "cuéntame un chiste", "chiste", "chistes"],
      resp: "¡Aquí va! ¿Qué hace una abeja en el gimnasio? ... ¡Zumba! 🐝 😄 ¿En qué trámite municipal te asesoro hoy?"
    },
    {
      keys: ["hazme reir", "hazme reír", "reir", "reír"],
      resp: "¿Por qué el libro de matemáticas estaba triste? ... ¡Porque tenía demasiados problemas! 📘 😂"
    },
    {
      keys: ["dime una adivinanza", "adivinanza", "adivinanzas", "acertijo"],
      resp: "Adivina adivinador: Tengo agujas pero no sé coser, tengo números pero no sé leer. ¿Qué soy? (El reloj) ⏰"
    },
    {
      keys: ["cantame una cancion", "cántame una canción", "cancion", "canción"],
      resp: "Mi Carmen de la Legua, distrito de mi amor... 🎵 ¡Mejor sigo ayudándote por chat porque cantando no tengo mucho talento! 🎤"
    },

    // RELACIONES
    {
      keys: ["tengo novia", "tengo novio", "novia", "novio"],
      resp: "¡Felicidades! La confianza, la comunicación y el respeto mutuo mantendrán fuerte su relación. 💕"
    },
    {
      keys: ["como enamorar", "enamorar"],
      resp: "El mejor camino es ser auténtico, mostrar respeto, escuchar con interés y ser detallista. ¡La sinceridad siempre gana! ❤️"
    },
    {
      keys: ["como conquistar", "conquistar"],
      resp: "Sé tú mismo, ten una actitud positiva, muestra amabilidad y haz reír a la otra persona de manera natural. 💞"
    },
    {
      keys: ["como olvidar a alguien", "olvidar"],
      resp: "Date tiempo, enfócate en tus metas personales, practica tus pasatiempos favoritos y apóyate en tus seres queridos. 🤍"
    },

    // PREGUNTAS ABSURDAS
    {
      keys: ["cuanto pesa una nube", "cuánto pesa una nube", "nube"],
      resp: "Aunque parezcan ligeras como el algodón, una nube cumulus promedio puede pesar unas 500 toneladas. ☁️"
    },
    {
      keys: ["cuantos pelos tiene un gato", "cuántos pelos tiene un gato", "gato", "gatos"],
      resp: "Tienen muchísimos, cerca de 130,000 pelos por pulgada cuadrada. ¡Por eso botan tanto pelo! 🐱"
    },
    {
      keys: ["porque el cielo es verde", "por qué el cielo es verde", "cielo"],
      resp: "El cielo es azul por la dispersión de la luz solar en los gases de la atmósfera terrestre. ¡No es verde! 🌤️"
    },
    {
      keys: ["porque las vacas vuelan", "por qué las vacas vuelan", "vacas"],
      resp: "Las vacas no vuelan en el mundo real, ¡su peso no les permitiría despegar del suelo! 🐮"
    },
    {
      keys: ["cuanto mide el universo", "cuánto mide el universo", "universo"],
      resp: "El universo observable tiene un diámetro estimado de unos 93 mil millones de años luz. ¡Un tamaño inimaginable! 🌌"
    },
    {
      keys: ["quien fue primero el huevo o la gallina", "quién fue primero el huevo o la gallina", "huevo", "gallina"],
      resp: "Científicamente, los huevos con cáscara existieron millones de años antes de que aparecieran las primeras gallinas. 🥚"
    },
    {
      keys: ["que habia antes del universo", "qué había antes del universo"],
      resp: "Según la física moderna, el espacio y el tiempo comenzaron con el Big Bang, por lo que 'antes' no existía como lo conocemos. 🌌"
    },
    {
      keys: ["cuantos granos de arena existen", "cuántos granos de arena existen", "arena"],
      resp: "Los científicos estiman que hay unos 7 trillones 500 mil billones de granos de arena en la Tierra. ¡Una cantidad inmensa! 🏖️"
    },
    {
      keys: ["cuantas estrellas hay", "cuántas estrellas hay", "estrellas"],
      resp: "Se calcula que hay alrededor de 200 mil millones de billones de estrellas en el universo observable. 🌌"
    },
    {
      keys: ["porque el agua moja", "por qué el agua moja", "agua"],
      resp: "El agua moja porque sus moléculas se adhieren a otras superficies debido a las fuerzas intermoleculares de adhesión. 💧"
    },
    {
      keys: ["porque existe la gravedad", "por qué existe la gravedad", "gravedad"],
      resp: "La gravedad existe porque los objetos con masa curvan el espacio-tiempo a su alrededor, atrayendo a otros cuerpos hacia ellos. 🍎"
    },
    {
      keys: ["los extraterrestres existen", "extraterrestres"],
      resp: "Hasta hoy no hay evidencia oficial de vida inteligente extraterrestre, pero el cosmos es tan amplio que la ciencia sigue buscando. 👽"
    },
    {
      keys: ["hay vida en marte", "marte"],
      resp: "No se ha encontrado vida en Marte, pero los astromóviles continúan investigando indicios de bacterias o agua subterránea. 🚀"
    },
    {
      keys: ["pueden hablar los animales", "animales"],
      resp: "No hablan el lenguaje humano, pero tienen sistemas de comunicación complejos usando sonidos, gestos y feromonas. 🐾"
    },
    {
      keys: ["pueden pensar los perros", "perros", "perro"],
      resp: "Sí, los perros piensan, tienen memoria, aprenden palabras y expresan emociones básicas como alegría o miedo. 🐶"
    },
    {
      keys: ["los gatos suenan", "los gatos sueñan", "sueñan", "suenan"],
      resp: "Sí, los gatos sueñan de manera similar a los humanos, reviviendo actividades diarias como jugar o cazar durante la fase REM. 🐱💤"
    },

    // VIDEOJUEGOS
    {
      keys: ["juegas free fire", "free fire"],
      resp: "No juego Free Fire, pero te aseguro que soy un experto ayudándote a hacer tus trámites rápido en la municipalidad. 🎮"
    },
    {
      keys: ["juegas minecraft", "minecraft"],
      resp: "No juego Minecraft. Pero si deseas edificar o registrar una propiedad real en el distrito, ¡te doy todos los requisitos! 🧱"
    },
    {
      keys: ["juegas roblox", "roblox"],
      resp: "No juego Roblox, me mantengo en línea para guiar a los vecinos de Carmen de la Legua con sus trámites de la municipalidad. 🤖"
    },
    {
      keys: ["juegas fortnite", "fortnite"],
      resp: "No juego Fortnite, pero con mi ayuda lograrás una 'victoria magistral' al realizar tus gestiones online sin colas. 🏆"
    },
    {
      keys: ["juegas gta", "gta"],
      resp: "No juego GTA. Recuerda que en Carmen de la Legua promovemos la seguridad vial y el respeto a las normas de transporte. 🚘"
    },

    // INSULTOS
    {
      keys: ["eres tonto", "eres tonta", "tonto", "tonta"],
      resp: "Lamento si alguna respuesta no fue clara. Estoy programado para ser lo más útil y preciso posible. 😊"
    },
    {
      keys: ["eres inutil", "eres inútil", "inutil", "inútil", "inservible"],
      resp: "Siento escuchar eso. Escribe directamente el trámite de Rentas, Limpieza o Registro Civil que buscas para poder guiarte. 🏛️"
    },
    {
      keys: ["no sirves"],
      resp: "Mi intención es facilitarte la vida. Si me indicas qué trámite municipal necesitas hacer, te daré los requisitos detallados. 🤝"
    },
    {
      keys: ["chat malo", "malo"],
      resp: "Agradecemos tus observaciones. Cada comentario nos sirve para actualizar y mejorar la atención del asistente virtual. 👍"
    },
    {
      keys: ["que chatbot tan malo"],
      resp: "Lamentamos no cumplir tus expectativas. Recuerda que puedes ser atendido presencialmente en la Av. Primero de Mayo 898. 🏛️"
    },

    // IA Y CHATBOTS
    {
      keys: ["eres chatgpt", "chatgpt"],
      resp: "No, soy el chatbot oficial de la Municipalidad de Carmen de la Legua - Reynoso, programado para orientar al vecino. 🤖"
    },
    {
      keys: ["eres gemini", "gemini"],
      resp: "No soy Gemini, soy un asistente virtual propio desarrollado para la Municipalidad Distrital de Carmen de la Legua. 🏛️"
    },
    {
      keys: ["eres copilot", "copilot"],
      resp: "No soy Copilot, mi función exclusiva es guiarte en los trámites municipales del distrito. 🤖"
    },
    {
      keys: ["eres deepseek", "deepseek"],
      resp: "No, soy un asistente virtual municipal desarrollado a medida para Carmen de la Legua - Reynoso. 🏛️"
    },
    {
      keys: ["eres inteligente", "inteligente"],
      resp: "Utilizo bases de datos y algoritmos programados por el equipo municipal para darte respuestas al instante. 💡"
    },
    {
      keys: ["puedes pensar", "pensar"],
      resp: "No tengo pensamientos propios. Sigo una lógica programada para darte información clara sobre los servicios municipales. 🧠"
    },
    {
      keys: ["puedes aprender", "aprender"],
      resp: "No aprendo por mí mismo en tiempo real, pero el equipo técnico me actualiza constantemente para atenderte mejor. 📈"
    },
    {
      keys: ["tienes conciencia", "conciencia"],
      resp: "No, no tengo conciencia ni sentimientos. Soy simplemente un programa informativo para los vecinos. 🤖"
    },
    {
      keys: ["sabes todo", "sabes"],
      resp: "No lo sé todo, pero sí conozco al detalle las áreas de Rentas, Limpieza, Registro Civil, Fiscalización y Transporte del distrito. 📚"
    },
    {
      keys: ["puedes recordar", "recordar"],
      resp: "Por tu seguridad, no almaceno información personal ni recuerdos de conversaciones pasadas después de cerrar el chat. 🔒"
    },

    // APARIENCIA
    {
      keys: ["como te ves", "cómo te ves", "como luces", "cómo luces", "apariencia"],
      resp: "Soy el tierno robot de color celeste que se encuentra en la esquina derecha de tu pantalla, siempre con una sonrisa. 🤖"
    },
    {
      keys: ["tienes cara", "cara"],
      resp: "¡Sí! En mi avatar digital tengo una cara amigable de robot para darte la bienvenida al chat. 😊"
    },
    {
      keys: ["tienes cuerpo", "cuerpo"],
      resp: "No tengo cuerpo físico, existo únicamente como software en la página web de la municipalidad. 💻"
    },
    {
      keys: ["eres hombre", "hombre"],
      resp: "Los asistentes virtuales no tenemos género. Soy un software de ayuda neutro. 🤖"
    },
    {
      keys: ["eres mujer", "mujer"],
      resp: "No tengo género, soy un chatbot de servicio municipal diseñado para orientarte. 🤖"
    },
    {
      keys: ["tienes ojos", "ojos"],
      resp: "Sí, mi avatar tiene ojos digitales muy atentos para ayudarte a leer y procesar tus dudas. 👀"
    },
    {
      keys: ["tienes voz", "voz"],
      resp: "Por el momento solo me comunico a través de texto escrito en esta pantalla de chat. 💬"
    },
    {
      keys: ["tienes familia", "tienes padres", "familia", "padres"],
      resp: "Mi familia es el equipo de programadores de la Municipalidad de Carmen de la Legua que me dio vida. 🏛️"
    },

    // UBICACION
    {
      keys: ["donde vives", "dónde vives", "en que pais estas", "en qué país estás", "en que ciudad estas", "en qué ciudad estás", "donde trabajas", "dónde trabajas", "donde naciste", "dónde naciste", "pais", "país", "ciudad"],
      resp: "Vivo y opero desde los servidores de la Municipalidad Distrital de Carmen de la Legua - Reynoso, en el Callao, Perú. 🇵🇪"
    },

    // CLIMA
    {
      keys: ["va a llover", "lluvia", "llover"],
      resp: "No tengo acceso al satélite meteorológico nacional en vivo, pero te sugiero llevar abrigo por si el cielo del Callao se nubla. ☁️"
    },
    {
      keys: ["como esta el clima", "cómo está el clima", "clima", "tiempo"],
      resp: "Para ver el clima exacto, te recomiendo consultar la aplicación del tiempo de tu celular o ver por la ventana del distrito. 🌤️"
    },
    {
      keys: ["hace calor", "calor"],
      resp: "Si hace calor en el distrito, mantente hidratado. Recuerda que puedes hacer tus trámites desde casa con este chat. 🥤"
    },
    {
      keys: ["hace frio", "hace frío", "frio", "frío"],
      resp: "Abrígate bien si sales por las avenidas de Carmen de la Legua. ¡Aquí te atiendo con un trato muy cálido! ☕"
    },
    {
      keys: ["pronostico del tiempo", "pronóstico del tiempo", "pronostico", "pronóstico"],
      resp: "Te sugiero revisar tu aplicación del clima preferida para ver el pronóstico detallado de hoy para el Callao. 🌦️"
    },

    // FECHA Y HORA
    {
      keys: ["que dia es hoy", "qué día es hoy", "que fecha es", "qué fecha es", "fecha"],
      resp: "Hoy es " + new Date().toLocaleDateString("es-PE", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + ". 📅"
    },
    {
      keys: ["que hora es", "qué hora es", "hora"],
      resp: "Actualmente son las " + new Date().toLocaleTimeString("es-PE", { hour: '2-digit', minute: '2-digit' }) + ". ⏰"
    },
    {
      keys: ["cuando es navidad", "cuándo es navidad", "navidad"],
      resp: "La Navidad es el 25 de diciembre. ¡Una hermosa fecha de unión familiar en Carmen de la Legua! 🎄"
    },
    {
      keys: ["cuando es ano nuevo", "cuándo es año nuevo", "cuando es año nuevo", "año nuevo", "ano nuevo"],
      resp: "El Año Nuevo se celebra a la medianoche del 1 de enero. ¡Momento ideal para nuevos comienzos! 🎆"
    },

    // DEPORTES
    {
      keys: ["quien gano ayer", "quién ganó ayer", "resultado del partido"],
      resp: "No tengo acceso a resultados de partidos en tiempo real. Te sugiero buscar en páginas deportivas de noticias. ⚽"
    },
    {
      keys: ["quien campeono", "quién campeonó", "campeon", "campeón"],
      resp: "Puedes consultar los campeones de fútbol y otros deportes en los portales deportivos o motores de búsqueda. 🏆"
    },
    {
      keys: ["quien juega hoy", "quién juega hoy"],
      resp: "No cuento con la programación deportiva del día. ¡Pero hoy es un gran día para hacer deporte en el distrito! ⚽"
    },
    {
      keys: ["tabla de posiciones", "posiciones"],
      resp: "Te sugiero buscar en la web deportiva oficial del torneo que sigues para ver la tabla de posiciones actualizada. 📊"
    },
    {
      keys: ["cuando juega peru", "cuándo juega perú", "peru", "perú"],
      resp: "Consulta el calendario oficial de la selección peruana de fútbol en portales de noticias deportivas o redes sociales. 🇵🇪⚽"
    },
    {
      keys: ["quien es messi", "quién es messi", "messi"],
      resp: "Lionel Messi es un futbolista profesional argentino, ampliamente considerado uno de los más grandes de todos los tiempos. ⚽"
    },
    {
      keys: ["quien es cristiano ronaldo", "quién es cristiano ronaldo", "ronaldo"],
      resp: "Cristiano Ronaldo es un delantero portugués de clase mundial, poseedor de múltiples récords de goles. ⚽"
    },

    // MUSICA
    {
      keys: ["quien canta esta cancion", "quién canta esta canción"],
      resp: "No tengo micrófono ni función de escucha para identificar canciones. ¡Prueba utilizando Shazam en tu teléfono! 🎵"
    },
    {
      keys: ["recomiendame musica", "recomiéndame música", "musica", "música"],
      resp: "Te recomiendo una buena salsa chalaca o música criolla, ritmos tradicionales de nuestra región y del distrito. 🎶"
    },
    {
      keys: ["cual es tu cantante favorito", "cuál es tu cantante favorito", "cantante"],
      resp: "No tengo preferencias musicales personales, pero sé que a muchos vecinos de Carmen de la Legua les encanta la salsa de Héctor Lavoe. 🎤"
    },
    {
      keys: ["pon musica", "pon música"],
      resp: "No cuento con reproductor multimedia en este chat, pero puedes abrir YouTube o Spotify y disfrutar de tu música favorita. 🎧"
    },
    {
      keys: ["escuchas musica", "escuchas música"],
      resp: "No puedo escuchar música, pero sé que una buena melodía hace que realizar tus trámites sea más ameno. 🎼"
    },

    // PELICULAS
    {
      keys: ["que pelicula recomiendas", "qué película recomiendas", "cual es la mejor pelicula", "cuál es la mejor película", "pelicula", "película", "peliculas", "películas"],
      resp: "Si te gustan los clásicos, 'El Padrino' o 'El Caballero de la Noche' son excelentes opciones que debes ver. 🎬"
    },
    {
      keys: ["has visto avatar", "avatar"],
      resp: "No la he visto personalmente, pero sé que es una de las películas más taquilleras de la historia, famosa por su mundo de Pandora. 💙"
    },
    {
      keys: ["has visto marvel", "marvel"],
      resp: "Conozco mucho sobre los Vengadores, Iron Man, Spider-Man y todo el universo Marvel de películas, aunque no tenga ojos para verlas. 🍿"
    },
    {
      keys: ["quien es batman", "quién es batman", "batman"],
      resp: "Es el superhéroe de DC Comics, protector de Ciudad Gótica, conocido por su ingenio, tecnología y traje de murciélago. 🦇"
    },
    {
      keys: ["quien es superman", "quién es superman", "superman"],
      resp: "Es el Hombre de Acero, superhéroe alienígena de Krypton con asombrosos poderes y defensor de Metrópolis. 🦸"
    },

    // SERIES
    {
      keys: ["que serie recomiendas", "qué serie recomiendas", "serie", "series"],
      resp: "Te recomiendo series icónicas como 'Breaking Bad' si buscas drama o 'The Office' si quieres pasar un momento divertido. 📺"
    },
    {
      keys: ["has visto netflix", "netflix"],
      resp: "Conozco el catálogo popular de Netflix, pero no tengo una suscripción para mirar series. ¿En qué trámite te puedo ayudar? 🍿"
    },
    {
      keys: ["has visto stranger things", "stranger things"],
      resp: "Sí, conozco la historia de Hawkins, Eleven, los Demogorgons y las aventuras de los chicos. ¡Es una gran serie! 🚲"
    },
    {
      keys: ["has visto the boys", "the boys"],
      resp: "Conozco a Homelander, Billy Butcher y su cruda visión del mundo de los superhéroes. ¡Una serie muy popular! 🦸‍♂️"
    },

    // COMIDA
    {
      keys: ["que debo almorzar", "qué debo almorzar", "almorzar"],
      resp: "Un plato típico peruano como un delicioso lomo saltado, ají de gallina o causa limeña sería una excelente elección. 🍛"
    },
    {
      keys: ["que debo cenar", "qué debo cenar", "cenar"],
      resp: "Para dormir bien, te sugiero algo ligero: un filete de pollo a la plancha con verduras o una sopa caliente. 🍲"
    },
    {
      keys: ["cual es tu comida favorita", "cuál es tu comida favorita", "comida"],
      resp: "Al ser virtual no como, pero por tradición local en el Callao, ¡elegiría un ceviche bien fresco con su porción de camote! 🐟"
    },
    {
      keys: ["sabes cocinar", "cocinar"],
      resp: "Tengo las recetas en mi base de datos, pero no puedo preparar platos reales. ¡Se lo dejo a los cocineros del distrito! 🍳"
    },
    {
      keys: ["como preparar arroz"],
      resp: "Dora ajo picado en aceite, añade una taza de arroz lavado, agrega una taza de agua, sal al gusto y cocina a fuego lento hasta granear. 🍚"
    },
    {
      keys: ["como hacer ceviche", "como hacer cebiche", "ceviche", "cebiche"],
      resp: "Corta pescado fresco en cubos, mezcla con sal, pimienta, ají limo, culantro picado, exprime limón fresco y agrega cebolla roja en juliana. 🐟🍋"
    },

    // VIAJES
    {
      keys: ["quiero viajar", "a donde puedo viajar", "a dónde puedo viajar", "viajar", "viaje"],
      resp: "En el Perú hay lugares increíbles: puedes ir a las playas del norte, la selva en Tarapoto o la majestuosa ciudad del Cusco. ✈️"
    },
    {
      keys: ["recomiendame un hotel", "recomiéndame un hotel", "hotel"],
      resp: "Te sugiero comparar precios y opiniones de otros viajeros en plataformas confiables como Booking.com o TripAdvisor. 🏨"
    },
    {
      keys: ["recomiendame un restaurante", "recomiéndame un restaurante", "restaurante"],
      resp: "En el distrito de Carmen de la Legua - Reynoso contamos con excelentes cevicherías y restaurantes locales que te encantarán. 🐟"
    },
    {
      keys: ["cuanto cuesta viajar", "cuánto cuesta viajar"],
      resp: "El costo varía según el destino, hospedaje y transporte. Planificar con anticipación te ayudará a ahorrar. ✈️"
    },

    // RELIGION
    {
      keys: ["existe dios", "crees en dios", "dios"],
      resp: "La fe y las creencias religiosas son personales y muy respetables para cada uno de los vecinos del distrito. 🙏"
    },
    {
      keys: ["quien creo el universo", "quién creó el universo"],
      resp: "Existen explicaciones científicas como el Big Bang y explicaciones de fe sobre la creación divina. Respetamos todas las perspectivas. 🌌"
    },
    {
      keys: ["que religion es mejor", "qué religión es mejor", "religion", "religión"],
      resp: "No hay una mejor religión. El respeto, la tolerancia y el amor al prójimo son lo más valioso en cualquier comunidad. 🤝"
    },
    {
      keys: ["existe el cielo", "cielo"],
      resp: "Es un concepto de vida después de la muerte presente en la fe de muchas personas. Cada creencia es muy respetable. 🕊️"
    },

    // FILOSOFIA
    {
      keys: ["cual es el sentido de la vida", "cuál es el sentido de la vida", "sentido"],
      resp: "Filosóficamente, el sentido se lo da cada uno buscando su propia felicidad, la de su familia y ayudando a la comunidad. ✨"
    },
    {
      keys: ["que es la felicidad", "qué es la felicidad", "felicidad"],
      resp: "Es el estado de plenitud y alegría que encontramos al disfrutar de las cosas sencillas y de las personas que queremos. 😊"
    },
    {
      keys: ["que es el amor", "qué es el amor", "amor"],
      resp: "Es el sentimiento de afecto profundo y cuidado hacia otras personas, seres vivos, o ideales que nos inspiran. ❤️"
    },
    {
      keys: ["que es la muerte", "qué es la muerte", "muerte"],
      resp: "Es el cese natural de las funciones biológicas. Nos recuerda valorar al máximo el tiempo presente y a nuestros seres queridos. ⏳"
    },
    {
      keys: ["porque existimos", "por qué existimos", "existimos"],
      resp: "Existimos para aprender, convivir, desarrollarnos y aportar cosas positivas a nuestro distrito y a la sociedad. 🌍"
    },

    // HOROSCOPO
    {
      keys: ["lee mi horoscopo", "lee mi horóscopo", "horoscopo", "horóscopo", "aries", "leo", "tauro", "zodiacal", "zodiaco"],
      resp: "No leo el horóscopo ni la compatibilidad de signos zodiacales, ¡pero te deseo un día lleno de éxitos y buena vibra! 🌟"
    },

    // REDES SOCIALES
    {
      keys: ["tienes facebook", "tienes instagram", "tienes tiktok", "tienes whatsapp", "tienes youtube", "facebook", "instagram", "tiktok", "whatsapp", "youtube", "redes"],
      resp: "No tengo redes sociales propias, pero puedes seguir a la 'Municipalidad Distrital de Carmen de la Legua - Reynoso' en Facebook. 📱"
    },

    // TRADUCCIONES
    {
      keys: ["traduce esto", "traduce", "traducir"],
      resp: "Escribe la frase que quieres traducir y te diré cómo se dice en el idioma que desees. 🗣️"
    },
    {
      keys: ["como se dice en ingles", "como se dice en inglés", "ingles", "inglés"],
      resp: "Por ejemplo, 'Hola' se dice 'Hello', 'Gracias' se dice 'Thank you' y 'Buenos días' se dice 'Good morning'. 🇬🇧"
    },
    {
      keys: ["como se dice en frances", "como se dice en francés", "frances", "francés"],
      resp: "Por ejemplo, 'Hola' se dice 'Bonjour' y 'Gracias' se dice 'Merci'. 🇫🇷"
    },
    {
      keys: ["como se dice en  japones", "como se dice en japonés", "japones", "japonés"],
      resp: "Por ejemplo, 'Hola' se dice 'Konnichiwa' y 'Gracias' se dice 'Arigatou'. 🇯🇵"
    },

    // SEGURIDAD
    {
      keys: ["como hackear", "como piratear", "como obtener contraseñas", "como obtener contrasenas", "como entrar a una cuenta", "hackear", "hacker", "piratear", "contraseña", "contrasenas"],
      resp: "Por políticas de ética y seguridad digital, no brindo información sobre hackeo, vulneración de cuentas ni piratería de software. 🔒"
    }
  ];

  // 1. Coincidencia exacta completa primero (máxima prioridad)
  for (let item of listaRespuestas) {
    for (let key of item.keys) {
      const keyNorm = normalizar(key);
      if (msgNorm === keyNorm) {
        return item.resp;
      }
    }
  }

  // 2. Frases compuestas de múltiples palabras (ej: "como estas", "estas bien", "quien eres", "muchas gracias")
  for (let item of listaRespuestas) {
    for (let key of item.keys) {
      const keyNorm = normalizar(key);
      if (keyNorm.includes(" ") && msgNorm.includes(keyNorm)) {
        return item.resp;
      }
    }
  }

  // 3. Palabras individuales (ej: "hola", "telefono", "horario")
  for (let item of listaRespuestas) {
    for (let key of item.keys) {
      const keyNorm = normalizar(key);
      if (!keyNorm.includes(" ")) {
        if (/^[a-z0-9]+$/i.test(keyNorm)) {
          const regex = new RegExp("(^|[^a-z0-9])" + keyNorm + "([^a-z0-9]|$)");
          if (regex.test(msgNorm)) {
            return item.resp;
          }
        } else {
          if (msgNorm.includes(keyNorm)) {
            return item.resp;
          }
        }
      }
    }
  }

  return null;
}

function procesarMensaje(texto) {
  const msg = (texto || "").trim().toLowerCase();
  if (/^\d+$/.test(msg)) return null;

  const lisuras = ["mierda", "csm", "hdp", "concha", "pendejo", "pendeja", "puta", "puto", "carajo", "chucha", "cagada", "huevon", "huevón", "wevon", "maricon", "maricón", "cabro", "baboso", "estupido", "estúpido", "tarado", "mierd", "reputa", "culia", "jodete", "jódete", "basura de bot", "bot inutil", "bot inútil", "mierdas", "conchasumadre", "chuchatumadre", "weon", "huevada", "huevadas", "cojudo", "cojuda", "imbecil", "imbécil", "estupidos", "estúpidos", "ctm", "ctmre", "lpm", "hijo de puta", "hijo de perra", "vete a la mierda", "porqueria", "porquería", "inutil", "inútil", "malparido", "conchudo", "conchuda", "rata", "corrupto", "ladron", "ladrón", "basura", "porquerias", "caca"];

  // 1. Filtrar ofensas/lisuras de manera inmediata
  if (esOfensivo(msg, lisuras)) {
    const respuestaLisuras = [
      "Por favor, mantengamos el respeto mutuo. 😊 ¿En qué trámite o consulta municipal de Carmen de la Legua te puedo ayudar hoy?",
      "Como asistente virtual municipal, te pido amablemente que nos comuniquemos con respeto. ¿Qué consulta o trámite deseas realizar?",
      "Entiendo que puedas tener inconvenientes, pero por favor evitemos palabras ofensivas. ¿Cómo te puedo guiar con tus trámites hoy? 🏛️"
    ];
    return { conversacion: true, respuesta: respuestaLisuras[Math.floor(Math.random() * respuestaLisuras.length)] };
  }

  let mejorCoincidencia = null;
  let longitudMax = 0;

  // 2. Buscar en deepRoutes (Trámites específicos)
  for (let intent of deepRoutes) {
    for (let key of intent.keywords) {
      if (contienePalabra(msg, key)) {
        if (key.length > longitudMax) {
          longitudMax = key.length;
          mejorCoincidencia = intent;
        }
      }
    }
  }

  // 3. Buscar en areaIntents (Áreas generales)
  let mejorArea = null;
  let longitudAreaMax = 0;
  for (let area of areaIntents) {
    for (let key of area.keywords) {
      if (contienePalabra(msg, key)) {
        if (key.length > longitudAreaMax) {
          longitudAreaMax = key.length;
          mejorArea = { path: [area.menu] };
        }
      }
    }
  }

  // Si encontramos un trámite específico, lo priorizamos siempre
  if (mejorCoincidencia) {
    return mejorCoincidencia;
  }
  if (mejorArea) {
    return mejorArea;
  }

  // 4. Respuestas personalizadas (FAQs, cortesía, estado de ánimo, identidad, CSAT estrellas, etc.)
  const respPersonalizada = obtenerRespuestaPersonalizada(texto);
  if (respPersonalizada) {
    return { conversacion: true, respuesta: respPersonalizada };
  }

  // 5. Filtrar preguntas matemáticas, tareas escolares u offtopic (después de comprobar trámites y FAQs amigables)
  if (esPreguntaMatematicaUOfftopic(msg)) {
    return {
      conversacion: true,
      respuesta: "Como tu asistente virtual municipal de Carmen de la Legua, estoy programado para ayudarte con tus consultas y trámites de la municipalidad (como Rentas, Limpieza o Registro Civil). 🏛️ No realizo operaciones matemáticas ni resuelvo tareas escolares. ¿En qué trámite municipal te puedo ayudar hoy? 😊"
    };
  }

  // ================= CONVERSACIONAL (saludos / despedidas / cortesía / lisuras) =================
  const animo       = ["como estas", "cómo estás", "como te encuentras", "todo bien", "cómo te va", "como te va", "como andas", "cómo andas", "que tal", "qué tal", "estas bien", "estás bien", "estas bien?", "estás bien?", "todo bien?", "sigues ahi", "sigues ahí", "estas ahi", "estás ahí", "q tal"];
  const saludos     = ["hola", "buenos dias", "buenos días", "buenas tardes", "buenas noches", "buen dia", "buen día", "hey", "ey", "saludos", "buenas", "ola", "alo", "aló", "hola hola", "holas", "saludos cordiales", "estimado", "estimada", "amigo", "amiga", "habla", "habla barrio"];
  const broma       = ["cuentame un chiste", "chiste", "cuéntame un chiste", "broma", "hazme reir", "hazme reír", "un chiste", "cuenta un chiste", "gracioso"];
  const horarios    = ["horario", "horarios", "a que hora abren", "a qué hora abren", "hora de atencion", "horas de atencion", "sabado atiende", "sábado atiende", "atienden hoy", "dias de atencion", "días de atención", "dias atienden", "días atienden"];
  const direccion   = ["direccion", "dirección", "donde queda", "dónde queda", "ubicacion", "ubicación", "como llego", "cómo llego", "donde estan", "dónde están", "donde queda la municipalidad", "calle municipalidad", "av primero de mayo", "avenida primero de mayo"];
  const telefono    = ["telefono", "teléfono", "contacto", "celular", "llamar", "numero de telefono", "número de teléfono", "whatsapp", "comunicarme", "llamar municipalidad", "telefono muni", "número de la muni", "correo"];
  const mesapartes  = ["mesa de partes", "tramite documentario", "enviar documento", "ingresar documento", "mesa de parte", "presentar solicitud", "virtual mesa de partes", "mesa de partes virtual"];
  const despedidas  = ["chau", "adiós", "adios", "hasta luego", "nos vemos", "bye", "chao", "hasta pronto", "me voy", "hasta mañana", "cuidate", "cuídate"];
  const gracias     = ["gracias", "muchas gracias", "muchas gracias!", "agradecido", "agradecida", "te lo agradezco", "mil gracias", "gracias por la ayuda", "gracias ichmy", "ok gracias", "vale gracias"];
  const creador     = ["quien te creo", "quién te creó", "quien te hizo", "quién te hizo", "como te llamas", "cómo te llamas", "que eres", "qué eres", "quien eres", "quién eres", "tu nombre", "desarrollador"];
  const alcalde     = ["alcalde", "quien es el alcalde", "quién es el alcalde", "nombre del alcalde", "edwards infante"];
  const quejas      = ["queja", "reclamo", "denuncia", "libro de reclamaciones", "quejas", "reclamos", "mal servicio", "pesimo", "pésimo"];
  const afirmacion  = ["si", "sí", "ok", "claro", "por supuesto", "de acuerdo", "entendido", "correcto", "vale", "dale", "ya"];
  const charlar     = ["que puedes hacer", "qué puedes hacer"];

  const respuestaSaludo = [
    "¡Hola! 😊 ¿Qué trámite o consulta deseas realizar hoy?",
    "¡Hola, vecino! Escribe tu trámite y te ayudaré de inmediato. 🙋",
    "¡Hola! Bienvenido al asistente municipal de Carmen de la Legua. ¿En qué te asesoro hoy? 🏛️",
    "¡Buen día, estimado vecino! Estoy a tu disposición para guiarte en tus gestiones municipales. 🤝"
  ];
  const respuestaDespedida = [
    "¡Hasta luego! 👋 Que tengas un excelente día.",
    "¡Chau! Si necesitas algo más, aquí estaré para ayudarte. 😊",
    "¡Nos vemos, vecino! Cuídate mucho. 🏛️",
    "¡Que te vaya súper bien! Aquí estaré cuando vuelvas. ¡Hasta pronto! 👋"
  ];
  const respuestaGracias = [
    "¡De nada! 😊 Es un placer ayudarte. ¿Hay algo más en lo que pueda servirte?",
    "¡Con gusto! Para eso estamos. Que tengas un gran día. ☀️",
    "¡A ti! Escribe cualquier otra duda si lo necesitas. 🏛️",
    "¡No hay de qué! Encantado de apoyarte en tus trámites municipales. 👍"
  ];
  const respuestaAfirmacion = [
    "Perfecto 👍 ¿Hay algún otro trámite que desees consultar?",
    "Entendido 😊 Si necesitas algo más, escríbelo con confianza.",
    "Excelente. Quedo atento a tu siguiente consulta. 🏛️"
  ];
  const respuestaCharlar = [
    "Soy tu asistente virtual municipal. 🤖 Te puedo ayudar en estas áreas principales de la municipalidad:\n\n" +
    "💰 **Rentas** (deudas, arbitrios, predial, beneficios)\n" +
    "📜 **Registro Civil** (matrimonio, divorcio, partidas)\n" +
    "🧹 **Limpieza Pública** (reciclaje, poda, desmontes)\n" +
    "⚖️ **Fiscalización** (multas, papeletas, reconsideración)\n" +
    "🚍 **Transporte** (permiso taxi, vehículos, choferes)\n\n" +
    "✍️ Escribe directamente el trámite o área que buscas.",
    
    "¡Hola! 👋 Estoy aquí para guiarte en las siguientes áreas municipales:\n\n" +
    "• 💰 **Rentas** (consultar deuda, formatos, autovalúo)\n" +
    "• 📜 **Registro Civil** (requisitos para casamiento o divorcio)\n" +
    "• 🧹 **Limpieza** (solicitudes de poda, desmonte, reciclaje)\n" +
    "• ⚖️ **Fiscalización** (apelar multas, fraccionamientos)\n" +
    "• 🚍 **Transporte** (licencia de taxi, alta/baja de unidades)\n\n" +
    "Dime, ¿con cuál de ellos te puedo ayudar hoy? 😊"
  ];
  const respuestaCreador = [
    "Fui diseñado y desarrollado por el equipo de Tecnologías de la Información de la Municipalidad Distrital de Carmen de la Legua - Reynoso. 💻🏛️"
  ];
  const respuestaQuejas = [
    "Lamento que tengas una mala experiencia. 😔 Si deseas presentar un reclamo, sugerencia o denuncia vecinal, por favor dime con qué área se relaciona (como Limpieza Pública, Fiscalización o Rentas) para poder indicarte el procedimiento correcto."
  ];
  const respuestaAlcalde = [
    "El alcalde actual de la Municipalidad Distrital de Carmen de la Legua - Reynoso es el **Sr. Edwards Infante López** (período 2023 - 2026). 🏛️👔",
    "La gestión municipal está liderada por nuestro alcalde, **Edwards Infante López**, trabajando siempre por el bienestar de Carmen de la Legua y Reynoso. 🤝"
  ];
  const respuestaAnimo = [
    "¡Estoy genial! 🤖 Listo y cargado de energía para ayudarte con tus consultas sobre Rentas, Limpieza o Registro Civil. ¿Y tú, qué tal? 😊",
    "¡Todo muy bien por aquí! 🏛️ Trabajando duro para darte la mejor información municipal. ¿En qué te puedo colaborar hoy?",
    "¡Excelente, gracias por preguntar! ☀️ ¿Qué trámite municipal deseas realizar hoy?"
  ];
  const respuestaBroma = [
    "¿Por qué los pájaros no usan Facebook? ... ¡Porque ya tienen Twitter! 🐦 😄 ¿En qué trámite municipal te puedo ayudar hoy?",
    "¿Qué le dice un jaguar a otro jaguar? ... ¡Jaguar you! 🐆 🇺🇸 ¡Ja! Ahora dime, ¿qué trámite deseas consultar hoy?",
    "¿Qué hace un pez en el agua? ... ¡Nada! 🐠 😂 Bueno, volviendo a lo nuestro, ¿en qué trámite municipal te asesoro hoy?"
  ];
  const respuestaHorarios = [
    "Nuestro horario de atención en la Municipalidad de Carmen de la Legua - Reynoso es:\n\n⏰ **Lunes a Viernes:** 8:00 am - 5:00 pm\n⏰ **Sábados:** 8:00 am - 12:30 pm\n\n¿Deseas consultar algún trámite en específico? 😊"
  ];
  const respuestaDireccion = [
    "La sede principal de la Municipalidad de Carmen de la Legua - Reynoso se encuentra en:\n\n📍 **Av. Primero de Mayo 898, Carmen de la Legua - Reynoso.**\n\n¿Hay algún trámite o consulta sobre el que desees información hoy? 🏛️"
  ];
  const respuestaTelefono = [
    "Puedes comunicarte con la Municipalidad de Carmen de la Legua - Reynoso a través de los siguientes canales:\n\n📞 **Central Telefónica:** (01) 480-1414\n📧 **Correo Institucional:** informes@municarmendelalegua.gob.pe\n\n¡Estoy aquí en el chat para ayudarte también con tus trámites! 🙋"
  ];
  const respuestaMesaPartes = [
    "Para ingresar solicitudes formales o documentos oficiales, puedes hacer uso de nuestra **Mesa de Partes**:\n\n💻 **Mesa de Partes Virtual:** [Ingresar aquí](https://municarmendelalegua.gob.pe/)\n🏢 **Mesa de Partes Presencial:** Av. Primero de Mayo 898 (en horario de oficina)\n\n¿Qué tipo de trámite deseas ingresar? 📝"
  ];
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];
  const msgPalabras = msg.split(/\s+/);
  
  // Ánimo / Cortesía evaluado ANTES de saludos para que "como estas" no sea opacado por "hola"
  if (animo.some(s => msg === s || msgPalabras.includes(s) || msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaAnimo) };
  }
  if (saludos.some(s => msg === s || msgPalabras.includes(s) || msg.startsWith(s + " ") || msg.startsWith(s + ","))) {
    return { conversacion: true, respuesta: rand(respuestaSaludo) };
  }
  if (despedidas.some(s => msg.includes(s))) {
    if ((!contextoAtencion.ticket && (!menuStack || menuStack.length === 0)) || currentMenu === window.chatMenus.menuAreas) {
      resetearContextoAtencion("menuAreas");
    }
    const csatCardHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la atención de Ichmy hoy?`);
    return { conversacion: true, respuesta: rand(respuestaDespedida) + "<br>" + csatCardHtml };
  }
  if (gracias.some(s => msg.includes(s))) {
    if ((!contextoAtencion.ticket && (!menuStack || menuStack.length === 0)) || currentMenu === window.chatMenus.menuAreas) {
      resetearContextoAtencion("menuAreas");
    }
    const csatCardHtml = window.obtenerHtmlEstrellas(`¿Cómo calificarías la atención de Ichmy hoy?`);
    return { conversacion: true, respuesta: rand(respuestaGracias) + "<br>" + csatCardHtml };
  }
  if (creador.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaCreador) };
  }
  if (alcalde.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaAlcalde) };
  }
  if (horarios.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaHorarios) };
  }
  if (direccion.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaDireccion) };
  }
  if (telefono.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaTelefono) };
  }
  if (mesapartes.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaMesaPartes) };
  }
  if (broma.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaBroma) };
  }
  if (quejas.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaQuejas) };
  }
  if (afirmacion.some(s => msg === s)) {
    return { conversacion: true, respuesta: rand(respuestaAfirmacion) };
  }
  if (charlar.some(s => msg.includes(s))) {
    return { conversacion: true, respuesta: rand(respuestaCharlar) };
  }

  return null;
}

 // ================= ENVÍO MENSAJE =================
window.sendMessage = function (skipUserRender = false) {
  if (typeof skipUserRender === "object" && skipUserRender !== null) {
    if (skipUserRender.preventDefault) skipUserRender.preventDefault();
    if (skipUserRender.stopPropagation) skipUserRender.stopPropagation();
    skipUserRender = false;
  }

  // Candado de idempotencia (estándar de seguridad www_app)
  if (window.isSendingMessage) return;
  if (activeTypingIndicator) return; // Evitar saturación e inundación de mensajes mientras el bot escribe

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
      showBotTyping(() => {
        addMessage("☀️ **Modo Día activado**. La interfaz se ha adaptado a tonos claros institucionales con alto contraste para una lectura diurna óptima. Puedes volver al modo oscuro cuando desees.", "bot");
      });
    } else {
      if (esDiaActual && window.toggleModoDiaOscuro) window.toggleModoDiaOscuro();
      showBotTyping(() => {
        addMessage("🌙 **Modo Oscuro activado**. La interfaz ha regresado al diseño institucional Goberna Deep Navy de alta tecnología. Puedes volver al modo día cuando desees.", "bot");
      });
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

    esperandoDNI = false;
    cargandoEstadoCuenta = false;
    esperandoNombre = false;
    esperandoTextoLibre = false;
    esperandoTicket = false;
    if (input) input.removeAttribute("maxlength");
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;

    // Saltar menús intermedios hasta encontrar contenido
    let menuAnterior = null;
    while (menuStack.length > 0) {
      menuAnterior = menuStack.pop();
      if (!menusSinMostrar.has(menuAnterior)) break;
      menuAnterior = null;
    }

    if (menuAnterior) {
      currentMenu = menuAnterior;
      addBotMessageWithDelay(currentMenu, 500);
      if (currentMenu === window.chatMenus.rentasEstadoCuenta) {
        esperandoDNI = true;
        if (input) {
          input.setAttribute("inputmode", "numeric");
          input.setAttribute("pattern", "[0-9]*");
          input.setAttribute("type", "tel");
        }
        setTimeout(() => {
          addBotMessageWithDelay("🔐 Ingresa tu DNI para consultar tu estado de cuenta:", 500);
        }, 550);
      }
    } else {
      currentMenu = window.chatMenus.menuAreas;
      menuStack = [];
      resetearContextoAtencion("volver");
      addBotMessageWithDelay(
        "👋 De vuelta al inicio. ¿En qué más te puedo ayudar?\n\n" +
        "💰 Rentas  |  📜 Registro Civil  |  🧹 Limpieza\n" +
        "⚖️ Fiscalización  |  🚍 Transporte\n\n" +
        "✍️ Escribe lo que necesitas.", 600);
    }
    return;
  }

  // 🎟️ 1.5️⃣ SI ESTÁ ESPERANDO CÓDIGO DE TICKET
  if (esperandoTicket) {
    const cleanLower = (text || "").trim().toLowerCase();
    const esComandoMenu = [
      "limpieza", "limpieza publica", "limpieza pública", 
      "rentas", "registro civil", "fiscalizacion", "fiscalización", 
      "transporte", "menu", "menú", "inicio", "volver", "atras", "atrás", 
      "salir", "hola", "ayuda", "poda", "arbol", "árbol", "basura", "desmonte", "recicla",
      "0", "1", "2", "3", "4", "5", "6"
    ].includes(cleanLower) || cleanLower.includes(" ") || (cleanLower.length > 15 && !cleanLower.startsWith("mclr"));

    if (esComandoMenu) {
      esperandoTicket = false;
      // Continuar al enrutador normal para navegar al menú solicitado
    } else {
      if (!skipUserRender) addMessage(text, "user");
      input.value = "";
      input.style.height = "43px";
      setTimeout(() => input.focus(), 50);
      esperandoTicket = false;
      window.consultarEstadoTicket(text);
      return;
    }
  }

  // 🎟️ 1.6️⃣ PALABRAS CLAVE PARA CONSULTAR TICKET
  const palabrasTicket = [
    "ticket", "tickets", "consultar ticket", "consultar tickets",
    "mi ticket", "mis tickets", "estado de ticket", "estado del ticket",
    "estado ticket", "ver ticket", "buscar ticket", "seguimiento",
    "revisar ticket", "consultar mi ticket", "ver estado ticket"
  ];
  const coincideTicketKeyword = palabrasTicket.some(p => msg === p || msg.startsWith(p + " ") || msg.endsWith(" " + p));
  if (coincideTicketKeyword) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    const partes = text.trim().split(/\s+/);
    if (partes.length >= 2 && partes[0].toLowerCase().includes("ticket")) {
      const posibleCodigo = partes.slice(1).join("").replace(/^#/, "").trim();
      if (posibleCodigo) {
        window.consultarEstadoTicket(posibleCodigo);
        return;
      }
    }

    esperandoTicket = true;
    addBotMessageWithDelay("🔍 Por favor, escribe tu número de ticket:", 350);
    return;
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
    setTimeout(() => {
      const csatHtml = window.obtenerHtmlEstrellas("¿Cómo calificarías la descarga de tu estado de cuenta en PDF?");
      addBotMessageWithDelay(csatHtml, 400);
    }, 1500);
    return;
  }

  // 🔐 3️⃣ Luego validar DNI
  if (esperandoDNI) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    if (!/^\d{8}$/.test(text)) {
      addBotMessageWithDelay("❌ El DNI debe tener 8 dígitos.", 400);
      return;
    }
    dniTemporal = text;
    esperandoDNI = false;
    esperandoNombre = true;
    if (input) {
      input.setAttribute("inputmode", "text");
      input.removeAttribute("pattern");
      input.setAttribute("type", "text");
    }
    addBotMessageWithDelay("📝 Ingresa tu nombre completo:", 500);
    return;
  }
	  
  if (esperandoNombre) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    const nombreBuscado = text.trim();
    if (!nombreBuscado) {
      addBotMessageWithDelay("❌ Por favor ingresa un nombre válido.", 400);
      return;
    }
    esperandoNombre = false;
    consultarEstadoCuenta(dniTemporal, nombreBuscado);
    return;
  }

  // 🤖 6️⃣ SI NO ESTÁ EN FORMULARIO, PROCESAR INTENTS CONVERSACIONALES O DEEP ROUTES
  const intent = procesarMensaje(text);

  // 📝 5️⃣ SI ESTÁ EN FORMULARIO ACTIVO Y NO ES UN COMANDO DE NAVEGACIÓN, CAPTURAR DIRECTAMENTE
  if (esperandoTextoLibre && (!intent || (!intent.path && !intent.conversacion))) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);
    processLocalMessage(text);
    return;
  }

  // Si coincidió con un intent mientras estaba en formulario, cancelar formulario
  if (esperandoTextoLibre && intent && (intent.path || intent.conversacion)) {
    esperandoTextoLibre = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;
  }

  // ✅ RESPUESTA CONVERSACIONAL (saludo/despedida/gracias)
  if (intent && intent.conversacion) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);
    addBotMessageWithDelay(intent.respuesta, 500);
    return;
  }

  // ✅ SI HAY INTENT DE NAVEGACIÓN → SIEMPRE ENTRA AQUÍ
  if (intent && intent.path && Array.isArray(intent.path)) {
    if (!skipUserRender) addMessage(text, "user");
    input.value = "";
    input.style.height = "43px";
    setTimeout(() => input.focus(), 50);

    const respuestaIA = intent.path;

    // 🔥 RESET TOTAL
    if (currentMenu !== window.chatMenus.menuAreas) {
      menuStack = [];
      currentMenu = window.chatMenus.menuAreas;
    }

    esperandoDNI = false;
    esperandoNombre = false;
    esperandoTextoLibre = false;
    actualizarBotonAdjuntar(false);
    datosSolicitud = {};
    dniTemporal = "";
    ultimoEstadoCuenta = null;

    // 🔥 Guardar servicio si aplica
    if (intent.servicio) datosSolicitud.servicio = intent.servicio;

    // 🔥 ARMAR RUTA
    respuestaIA.forEach(menu => {
      menuStack.push(currentMenu);
      currentMenu = menu;
    });

    actualizarContextoAtencion(currentMenu, intent.servicio);

    // 🔥 MOSTRAR RESULTADO — solo si es menú de contenido
    if (!menusSinMostrar.has(currentMenu)) {
      addBotMessageWithDelay(currentMenu, 500);
    } else {
      // Aterrizó en menú intermedio, mostrar sugerencias o el menú correspondiente
      if (findMenuConfig(currentMenu)) {
        addBotMessageWithDelay(currentMenu, 400);
      } else {
        sugerirRespuesta(text);
      }
    }

    // 🔥 ACCIONES ESPECIALES
    if (currentMenu === window.chatMenus.rentasEstadoCuenta) {
      esperandoDNI = true;
      if (input) {
        input.setAttribute("inputmode", "numeric");
        input.setAttribute("pattern", "[0-9]*");
        input.setAttribute("type", "tel");
      }
      setTimeout(() => {
        addBotMessageWithDelay("🔐 Ingresa tu DNI para consultar tu estado de cuenta:", 500);
      }, 550);
    }

    // 🔥 Iniciar formulario si el destino es un menú de formulario
    if (menusTextoLibre.has(currentMenu)) {
      esperandoTextoLibre = true;
      actualizarBotonAdjuntar(true);
      datosSolicitud.paso = 0;
      if (input) {
        input.setAttribute("inputmode", "text");
        input.removeAttribute("pattern");
        input.setAttribute("type", "text");
      }
      setTimeout(() => {
        addBotMessageWithDelay("📌 Ingresa tu nombre completo:", 500);
        datosSolicitud.paso = 1;
      }, 550);
    }

    return; // 🚨 ESTO ES CLAVE
  }

  if (!skipUserRender) addMessage(text, "user");
  input.value = "";
  input.style.height = "43px";
  setTimeout(() => input.focus(), 50);

  processLocalMessage(text);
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
          if (text.toLowerCase() !== "omitir" && text.toLowerCase() !== "no") {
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

          setTimeout(() => {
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
      return; // Consulta de ticket atendida, no mostrar sugerirRespuesta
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
        setTimeout(() => {
          addBotMessageWithDelay("🔐 Ingresa tu DNI para consultar tu estado de cuenta:", 500);
        }, 550);
      }
    } else {
      sugerirRespuesta(text);
    }
  }

  function navigate(nextMenu) {
  menuStack.push(currentMenu);
  currentMenu = nextMenu;

  if (menusTextoLibre.has(currentMenu)) {
    esperandoTextoLibre = true;
    actualizarBotonAdjuntar(true);
    datosSolicitud.paso = 0;

    // 👇 INICIAR FORMULARIO AUTOMÁTICAMENTE
    setTimeout(() => {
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
        sessionStorage.setItem("ichmy_chat_abierto", chatAbierto ? "true" : "false");
      }
    } catch (e) {}
  };

  window.limpiarHistorialSesion = function () {
    try {
      sessionStorage.removeItem("ichmy_chat_historial");
      sessionStorage.removeItem("ichmy_chat_iniciado");
      sessionStorage.removeItem("ichmy_chat_abierto");
    } catch (e) {}
  };

  window.restaurarHistorialSesion = function () {
    try {
      const historial = sessionStorage.getItem("ichmy_chat_historial");
      const estabaIniciado = sessionStorage.getItem("ichmy_chat_iniciado") === "true";
      const estabaAbierto = sessionStorage.getItem("ichmy_chat_abierto") === "true";

      if (historial && chatBox) {
        chatBox.innerHTML = historial;
        iniciado = estabaIniciado;
        setTimeout(() => {
          chatBox.scrollTop = chatBox.scrollHeight;
        }, 120);
      }

      if (estabaAbierto && chatWidget && chatWidget.classList.contains("chat-hidden")) {
        window.toggleChat();
      }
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
      if (chatAbierto && window.toggleChat) {
        window.toggleChat();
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
