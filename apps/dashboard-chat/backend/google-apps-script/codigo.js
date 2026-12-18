/**
 * =========================================================================
 * 🏛️ MUNICIPALIDAD DISTRITAL DE CARMEN DE LA LEGUA - REYNOSO
 * 🤖 BACKEND GOOGLE APPS SCRIPT - CHATBOT MUNICIPAL "ICHMY"
 * =========================================================================
 */

/************ 1. CONFIGURACIÓN PRINCIPAL ************/
// ID de tu Google Sheets (se usa solo si el script es independiente)
const SHEET_ID = "1FDCFtmenNmhgeLyNngnD2kCUh1UcQh0OibnpPhaWpsg";

// Nombre de la pestaña de registro
const SHEET_NAME = "LimpiezaPublica";

// ID de la carpeta de Google Drive para las fotos
const FOLDER_ID = "1euYA2JoaC6L7rZfPFGafNRbok3q3Zk0e";

// Los 12 encabezados oficiales requeridos
const ENCABEZADOS = [
  "FECHA",
  "HORA",
  "ÁREA",
  "SUBÁREA",
  "SERVICIO",
  "NOMBRE",
  "DIRECCIÓN",
  "DESCRIPCIÓN",
  "CONTACTO",
  "FOTO",
  "ESTADO",
  "ID"
];

/************ 2. FUNCIÓN DIRECTA PARA CREAR ENCABEZADOS ************/
/**
 * 👉 SELECCIONA ESTA FUNCIÓN "forzarGenerarEncabezados" Y HAZ CLIC EN "▶ Ejecutar".
 * Escribirá los 12 encabezados inmediatamente en tu hoja activa actual.
 */
function forzarGenerarEncabezados() {
  const ss = obtenerSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  
  if (!sheet) {
    // Si la hoja actual se llama "Hoja 1" o similar, usarla y renombrarla
    const hojaActiva = ss.getActiveSheet();
    if (hojaActiva && hojaActiva.getLastRow() <= 1) {
      sheet = hojaActiva;
      try {
        sheet.setName(SHEET_NAME);
      } catch (e) {}
    } else {
      sheet = ss.insertSheet(SHEET_NAME);
    }
  }

  // Asegurar que existan al menos 12 columnas (A hasta L)
  const maxCols = sheet.getMaxColumns();
  if (maxCols < ENCABEZADOS.length) {
    sheet.insertColumnsAfter(maxCols, ENCABEZADOS.length - maxCols);
  }

  // Escribir los 12 encabezados en la Fila 1
  const headerRange = sheet.getRange(1, 1, 1, ENCABEZADOS.length);
  headerRange.setValues([ENCABEZADOS]);
  headerRange.setFontWeight("bold");
  headerRange.setFontSize(10);
  headerRange.setBackground("#0084ff");
  headerRange.setFontColor("#ffffff");
  headerRange.setHorizontalAlignment("center");
  headerRange.setVerticalAlignment("middle");

  try {
    sheet.setFrozenRows(1);
  } catch (e) {}

  Logger.log("=========================================================================");
  Logger.log("✅ Encabezados creados exitosamente en tu hoja actual!");
  Logger.log("📄 Documento: " + ss.getName());
  Logger.log("📑 Pestaña: " + sheet.getName());
  Logger.log("🔗 Enlace a tu hoja: " + ss.getUrl());
  Logger.log("📋 Encabezados: " + ENCABEZADOS.join(" | "));
  Logger.log("=========================================================================");
  return sheet;
}

/************ 3. AUTORIZACIÓN DE GOOGLE DRIVE ************/
/**
 * 🔑 PASO 1 PARA ACTIVAR PERMISOS:
 * Selecciona esta función "autorizarPermisosDrive" en la barra superior y haz clic en "▶ Ejecutar".
 * Esto forzará la ventana de autorización de Google para permitir crear archivos en Drive.
 */
function autorizarPermisosDrive() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  // Prueba real de creación de archivo para activar el permiso DriveApp.createFile
  const testFile = folder.createFile("test_permiso.txt", "prueba", "text/plain");
  testFile.setTrashed(true); // Se elimina inmediatamente
  Logger.log("✅ ¡PERMISOS DE GOOGLE DRIVE AUTORIZADOS CON ÉXITO! Carpeta conectada: " + folder.getName());
}

function inicializarSistema() {
  forzarGenerarEncabezados();
  autorizarPermisosDrive();
  Logger.log("🎉 ¡Sistema listo y permisos autorizados correctamente!");
}

/************ 4. UTILIDADES DE HOJA DE CÁLCULO ************/
function obtenerSpreadsheet() {
  // 1. PRIORIDAD: Usar la hoja activa abierta en este momento (Extensiones > Apps Script)
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) {
      return active;
    }
  } catch (e) {}

  // 2. Si es independiente, abrir por ID
  try {
    return SpreadsheetApp.openById(SHEET_ID);
  } catch (e) {
    throw new Error("❌ No se pudo abrir la hoja. Ábrela desde Extensiones > Apps Script.");
  }
}

function obtenerHoja() {
  const ss = obtenerSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    const todasHojas = ss.getSheets();
    for (let i = 0; i < todasHojas.length; i++) {
      const nombreNorm = todasHojas[i].getName().trim().toLowerCase().replace(/\s+/g, "").replace(/ú/g, "u");
      if (nombreNorm === "limpiezapublica") {
        sheet = todasHojas[i];
        break;
      }
    }
  }

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(ENCABEZADOS);
    const headerRange = sheet.getRange(1, 1, 1, ENCABEZADOS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#0084ff");
    headerRange.setFontColor("#ffffff");
    headerRange.setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/************ 5. GUARDAR FOTO EN GOOGLE DRIVE ************/
function guardarFotoEnDrive(fotoData, nombreVecino) {
  if (!fotoData || fotoData === "Sin foto" || typeof fotoData !== "string") {
    return "Sin foto";
  }

  if (fotoData.indexOf("data:image") === -1 && fotoData.indexOf(";base64,") === -1) {
    if (fotoData.startsWith("http://") || fotoData.startsWith("https://")) {
      return fotoData;
    }
    return fotoData.trim() ? fotoData : "Sin foto";
  }

  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);

    const partes = fotoData.split(",");
    const cabecera = partes[0];
    const rawBase64 = partes[1] || partes[0];

    let mimeType = "image/jpeg";
    const mimeMatch = cabecera.match(/data:([^;]+);/);
    if (mimeMatch) {
      mimeType = mimeMatch[1];
    }

    let extension = "jpg";
    if (mimeType.includes("png")) extension = "png";
    else if (mimeType.includes("webp")) extension = "webp";
    else if (mimeType.includes("gif")) extension = "gif";

    const ahora = new Date();
    const timestamp = Utilities.formatDate(ahora, Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
    const nombreLimpio = (nombreVecino || "vecino").replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, "_").substring(0, 30);
    const nombreArchivo = `FOTO_${timestamp}_${nombreLimpio}.${extension}`;

    const decoded = Utilities.base64Decode(rawBase64);
    const blob = Utilities.newBlob(decoded, mimeType, nombreArchivo);
    const file = folder.createFile(blob);

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (permErr) {}

    return file.getUrl();

  } catch (err) {
    Logger.log("Error al guardar foto en Drive: " + err.message);
    return "ERROR_FOTO: " + err.message;
  }
}

/************ 6. TEST GET Y LECTURA DE DATOS (SINCRONIZACIÓN CON DASHBOARD & CONSULTA DE TICKETS) ************/
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};

    // ----------------- ACCIÓN A: CONSULTAR ESTADO DE TICKET -----------------
    if (params.action === 'consultarTicket') {
      const ticketBuscado = (params.ticket || '').toString().trim().toUpperCase();
      if (!ticketBuscado) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: false,
          mensaje: "Debe ingresar un número de ticket (ej: MCLR-2026-0042 o 42)"
        })).setMimeType(ContentService.MimeType.JSON);
      }

      const sheet = obtenerHoja();
      const data = sheet.getDataRange().getValues();
      if (data.length <= 1) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          encontrado: false,
          mensaje: "No hay reportes registrados aún"
        })).setMimeType(ContentService.MimeType.JSON);
      }

      const headers = data[0].map(h => h.toString().trim().toUpperCase());
      const idxId = headers.indexOf('ID');
      const idxFecha = headers.indexOf('FECHA');
      const idxHora = headers.indexOf('HORA');
      const idxArea = headers.indexOf('ÁREA') !== -1 ? headers.indexOf('ÁREA') : headers.indexOf('AREA');
      const idxSubarea = headers.indexOf('SUBÁREA') !== -1 ? headers.indexOf('SUBÁREA') : headers.indexOf('SUBAREA');
      const idxServicio = headers.indexOf('SERVICIO');
      const idxDireccion = headers.indexOf('DIRECCIÓN') !== -1 ? headers.indexOf('DIRECCIÓN') : headers.indexOf('DIRECCION');
      const idxDescripcion = headers.indexOf('DESCRIPCIÓN') !== -1 ? headers.indexOf('DESCRIPCIÓN') : headers.indexOf('DESCRIPCION');
      const idxEstado = headers.indexOf('ESTADO');
      const idxFoto = headers.indexOf('FOTO');

      let registroEncontrado = null;
      // Búsqueda ultrarrápida en reversa para encontrar primero los tickets más recientes
      for (let i = data.length - 1; i >= 1; i--) {
        const row = data[i];
        const rowId = (idxId !== -1 && row[idxId]) ? row[idxId].toString().trim() : i.toString();
        const formattedTicket = (rowId.startsWith("MCLR-") || isNaN(parseInt(rowId)))
          ? rowId
          : "MCLR-2026-" + Utilities.formatString("%04d", parseInt(rowId) || i);

        if (rowId.toUpperCase() === ticketBuscado || formattedTicket.toUpperCase() === ticketBuscado || ticketBuscado.endsWith(rowId.toUpperCase())) {
          const timezone = Session.getScriptTimeZone() || "America/Lima";
          let fStr = "";
          if (idxFecha !== -1 && row[idxFecha]) {
            if (row[idxFecha] instanceof Date) {
              fStr = Utilities.formatDate(row[idxFecha], timezone, "yyyy-MM-dd");
            } else {
              fStr = row[idxFecha].toString().split('T')[0];
            }
          }
          let hStr = "12:00:00";
          if (idxHora !== -1 && row[idxHora]) {
            if (row[idxHora] instanceof Date) {
              hStr = Utilities.formatDate(row[idxHora], timezone, "HH:mm:ss");
            } else {
              hStr = row[idxHora].toString().replace(/1899-12-31T?/g, "").trim();
            }
          }

          let areaVal = (idxArea !== -1 && row[idxArea]) ? row[idxArea].toString().trim() : "Limpieza Pública";
          if (!areaVal || areaVal === "Atención Ciudadana" || areaVal === "General") {
            areaVal = "Limpieza Pública";
          }
          const subareaVal = (idxSubarea !== -1 && row[idxSubarea]) ? row[idxSubarea].toString().trim() : "Consulta y Seguimiento de Ticket";
          const servVal = (idxServicio !== -1 && row[idxServicio]) ? row[idxServicio].toString().trim() : "Servicio Municipal";

          registroEncontrado = {
            id: rowId,
            ticket: formattedTicket,
            fecha: fStr,
            hora: hStr,
            area: areaVal,
            subarea: subareaVal,
            servicio: servVal,
            direccion: idxDireccion !== -1 ? row[idxDireccion] : "",
            descripcion: idxDescripcion !== -1 ? row[idxDescripcion] : "",
            estado: idxEstado !== -1 ? row[idxEstado] : "PENDIENTE",
            foto: idxFoto !== -1 ? row[idxFoto] : "Sin foto"
          };
          break;
        }
      }

      if (registroEncontrado) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          encontrado: true,
          ticket: registroEncontrado
        })).setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          encontrado: false,
          mensaje: "Ticket no encontrado en el sistema municipal"
        })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // ----------------- ACCIÓN B: OBTENER MÉTRICAS DE ENCUESTAS (CSAT) -----------------
    if (params.action === 'metricasEncuestas') {
      const ss = obtenerSpreadsheet();
      const sheetEncuestas = ss.getSheetByName("Encuestas");
      if (!sheetEncuestas || sheetEncuestas.getLastRow() <= 1) {
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          total: 0,
          promedio: 5.0,
          distribucion: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        })).setMimeType(ContentService.MimeType.JSON);
      }

      const rows = sheetEncuestas.getDataRange().getValues();
      let suma = 0;
      let count = 0;
      const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

      for (let i = 1; i < rows.length; i++) {
        const est = parseInt(rows[i][2]);
        if (est >= 1 && est <= 5) {
          dist[est] = (dist[est] || 0) + 1;
          suma += est;
          count++;
        }
      }

      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        total: count,
        promedio: count > 0 ? (suma / count).toFixed(2) : 5.0,
        distribucion: dist
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // ----------------- ACCIÓN NORMAL: LECTURA GENERAL DASHBOARD -----------------
    const sheet = obtenerHoja();
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return ContentService
        .createTextOutput(JSON.stringify({
          ok: true,
          mensaje: "Web App Activo - No hay registros aún",
          sheet: SHEET_NAME,
          folderId: FOLDER_ID,
          total: 0,
          datos: []
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = data[0].map(function(h) { return h.toString().trim().toUpperCase(); });
    const idxFecha = headers.indexOf('FECHA');
    const idxHora = headers.indexOf('HORA');
    const idxArea = headers.indexOf('ÁREA') !== -1 ? headers.indexOf('ÁREA') : headers.indexOf('AREA');
    const idxSubarea = headers.indexOf('SUBÁREA') !== -1 ? headers.indexOf('SUBÁREA') : headers.indexOf('SUBAREA');
    const idxServicio = headers.indexOf('SERVICIO');
    const idxNombre = headers.indexOf('NOMBRE');
    const idxDireccion = headers.indexOf('DIRECCIÓN') !== -1 ? headers.indexOf('DIRECCIÓN') : headers.indexOf('DIRECCION');
    const idxDescripcion = headers.indexOf('DESCRIPCIÓN') !== -1 ? headers.indexOf('DESCRIPCIÓN') : headers.indexOf('DESCRIPCION');
    const idxContacto = headers.indexOf('CONTACTO');
    const idxFoto = headers.indexOf('FOTO');
    const idxEstado = headers.indexOf('ESTADO');
    const idxId = headers.indexOf('ID');

    const lista = [];
    const timezone = Session.getScriptTimeZone() || "America/Lima";

    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (!r || r.length === 0 || (!r[0] && !r[idxServicio] && !r[idxNombre])) continue;
      
      let f = "";
      if (idxFecha !== -1 && r[idxFecha]) {
        if (r[idxFecha] instanceof Date) {
          f = Utilities.formatDate(r[idxFecha], timezone, "yyyy-MM-dd");
        } else {
          f = r[idxFecha].toString().split('T')[0];
        }
      } else {
        f = Utilities.formatDate(new Date(), timezone, "yyyy-MM-dd");
      }

      let h = "12:00:00";
      if (idxHora !== -1 && r[idxHora]) {
        if (r[idxHora] instanceof Date) {
          h = Utilities.formatDate(r[idxHora], timezone, "HH:mm:ss");
        } else {
          h = r[idxHora].toString();
        }
      }

      const idVal = (idxId !== -1 && r[idxId]) ? r[idxId].toString() : i.toString();
      const formattedTicket = (idVal.startsWith("MCLR-") || isNaN(parseInt(idVal)))
        ? idVal
        : "MCLR-2026-" + Utilities.formatString("%04d", parseInt(idVal) || i);

      lista.push({
        id: idVal,
        ticket: formattedTicket,
        fecha: f ? (f + 'T' + h) : new Date().toISOString(),
        area: idxArea !== -1 && r[idxArea] ? r[idxArea].toString() : 'Limpieza Pública',
        subarea: idxSubarea !== -1 && r[idxSubarea] ? r[idxSubarea].toString() : 'Solicitud de Servicio',
        tipo_servicio: idxServicio !== -1 && r[idxServicio] ? r[idxServicio].toString() : 'Atención Ambiental',
        nombre: idxNombre !== -1 && r[idxNombre] ? r[idxNombre].toString() : 'Vecino',
        direccion: idxDireccion !== -1 && r[idxDireccion] ? r[idxDireccion].toString() : 'Carmen de la Legua Reynoso',
        detalle: idxDescripcion !== -1 && r[idxDescripcion] ? r[idxDescripcion].toString() : 'Sin observaciones',
        contacto: idxContacto !== -1 && r[idxContacto] ? r[idxContacto].toString() : '',
        foto: idxFoto !== -1 && r[idxFoto] ? r[idxFoto].toString() : 'Sin foto',
        estado: idxEstado !== -1 && r[idxEstado] ? r[idxEstado].toString() : 'PENDIENTE'
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        mensaje: "Sincronización exitosa con Google Sheets",
        sheet: SHEET_NAME,
        total: lista.length,
        datos: lista
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: err.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/************ 7. RECEPCIÓN DE SOLICITUDES & ENCUESTAS (doPost) ************/
function doPost(e) {
  try {
    let data = {};

    if (e && e.parameter && Object.keys(e.parameter).length > 0) {
      data = e.parameter;
    } else if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        data = e.parameter || {};
      }
    } else {
      throw new Error("No llegaron parámetros POST");
    }

    const ss = obtenerSpreadsheet();
    const ahora = new Date();
    const timezone = Session.getScriptTimeZone() || "America/Lima";
    const fecha = Utilities.formatDate(ahora, timezone, "yyyy-MM-dd");
    const hora = Utilities.formatDate(ahora, timezone, "HH:mm:ss");

    // ---------------- CASO 1: GUARDAR ENCUESTA CSAT ----------------
    if (data.action === "guardarEncuesta" || data.tipo === "encuesta") {
      let sheetEncuestas = ss.getSheetByName("Encuestas");
      const encabezadosEncuestas = ["ID", "FECHA", "HORA", "ESTRELLAS", "ÁREA", "SUBÁREA", "TRÁMITE", "TICKET", "ESTADO_TICKET", "TIEMPO_ESPERA", "COMENTARIOS"];
      if (!sheetEncuestas) {
        sheetEncuestas = ss.insertSheet("Encuestas");
        sheetEncuestas.appendRow(encabezadosEncuestas);
        const hRange = sheetEncuestas.getRange(1, 1, 1, encabezadosEncuestas.length);
        hRange.setFontWeight("bold");
        hRange.setBackground("#0084ff");
        hRange.setFontColor("#ffffff");
        hRange.setHorizontalAlignment("center");
        sheetEncuestas.setFrozenRows(1);
      } else {
        // Garantizar que la cabecera contenga las columnas requeridas
        const firstCell = sheetEncuestas.getRange(1, 1).getValue();
        if (firstCell !== "ID" || sheetEncuestas.getLastColumn() < 11) {
          sheetEncuestas.getRange(1, 1, 1, encabezadosEncuestas.length).setValues([encabezadosEncuestas]);
          const hRange = sheetEncuestas.getRange(1, 1, 1, encabezadosEncuestas.length);
          hRange.setFontWeight("bold");
          hRange.setBackground("#0084ff");
          hRange.setFontColor("#ffffff");
          hRange.setHorizontalAlignment("center");
          sheetEncuestas.setFrozenRows(1);
        }
      }

      const lastRowEnc = Math.max(1, sheetEncuestas.getLastRow());
      const encId = "ENC-" + Utilities.formatString("%04d", lastRowEnc);

      sheetEncuestas.appendRow([
        encId,
        fecha,
        hora,
        parseInt(data.estrellas || data.calificacion) || 5,
        data.area || "Servicio Municipal",
        data.subarea || "General",
        data.tramite || data.servicio || "Atención General",
        data.ticket ? data.ticket.toString() : "-",
        data.estadoTicket || data.estado_ticket || "-",
        data.tiempoEspera || data.tiempo_espera || "-",
        data.comentarios || data.comentario || ""
      ]);

      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        id: encId,
        mensaje: "Encuesta de satisfacción registrada con éxito"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // ---------------- CASO 2: TELEMETRÍA (CLICKS Y PREGUNTAS) ----------------
    if (data.action === "registrarTelemetria" || data.tipo === "telemetria") {
      let sheetTelemetria = ss.getSheetByName("Telemetria");
      if (!sheetTelemetria) {
        sheetTelemetria = ss.insertSheet("Telemetria");
        sheetTelemetria.appendRow(["ID", "FECHA", "HORA", "TIPO_EVENTO", "ÁREA", "SUBÁREA", "TRÁMITE", "DETALLE"]);
        const hRange = sheetTelemetria.getRange(1, 1, 1, 8);
        hRange.setFontWeight("bold");
        hRange.setBackground("#0084ff");
        hRange.setFontColor("#ffffff");
        hRange.setHorizontalAlignment("center");
        sheetTelemetria.setFrozenRows(1);
      } else {
        // Garantizar que la cabecera contenga ID y separación de columnas
        const firstCell = sheetTelemetria.getRange(1, 1).getValue();
        if (firstCell !== "ID") {
          sheetTelemetria.getRange(1, 1, 1, 8).setValues([["ID", "FECHA", "HORA", "TIPO_EVENTO", "ÁREA", "SUBÁREA", "TRÁMITE", "DETALLE"]]);
          const hRange = sheetTelemetria.getRange(1, 1, 1, 8);
          hRange.setFontWeight("bold");
          hRange.setBackground("#0084ff");
          hRange.setFontColor("#ffffff");
          hRange.setHorizontalAlignment("center");
          sheetTelemetria.setFrozenRows(1);
        }
      }

      const lastRowTel = Math.max(1, sheetTelemetria.getLastRow());
      const telId = "TEL-" + Utilities.formatString("%04d", lastRowTel);

      sheetTelemetria.appendRow([
        telId,
        fecha,
        hora,
        data.tipoEvento || "Evento",
        data.area || "General",
        data.subarea || "General",
        data.tramite || "General",
        data.detalle || data.texto || ""
      ]);

      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        id: telId,
        mensaje: "Telemetría registrada con éxito"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // ---------------- CASO 3: REPORTE DE LIMPIEZA / ATENCIÓN CIUDADANA ----------------
    const sheet = obtenerHoja();

    // Guardar foto en Drive si se adjuntó
    const urlFoto = guardarFotoEnDrive(data.foto, data.nombre);

    // Formatear dirección municipal + coordenadas GPS
    let direccionCompleta = data.direccion ? data.direccion.trim() : "";
    if (data.mapsUrl || data.ubicacionMaps || data.gps) {
      const gpsLink = data.mapsUrl || data.ubicacionMaps || data.gps;
      if (!direccionCompleta.includes("maps.google.com") && !direccionCompleta.includes("GPS:")) {
        direccionCompleta = direccionCompleta ? `${direccionCompleta} | GPS: ${gpsLink}` : `GPS: ${gpsLink}`;
      }
    }
    if (direccionCompleta && !direccionCompleta.toLowerCase().includes("carmen de la legua")) {
      direccionCompleta += ", Carmen de la Legua Reynoso, Callao, Perú";
    }

    // Calcular ID correlativo y Código Oficial de Ticket
    const lastRow = sheet.getLastRow();
    // Guardar el ticket aleatorio o ID correlativo en la columna ID
    const idFinal = data.ticket || data.id || (lastRow >= 1 ? lastRow : 1);
    const ticketCode = data.ticket ? data.ticket.toString() : ("MCLR-2026-" + Utilities.formatString("%04d", lastRow >= 1 ? lastRow : 1));

    // Inserción en Google Sheets con las 12 columnas:
    // [FECHA, HORA, ÁREA, SUBÁREA, SERVICIO, NOMBRE, DIRECCIÓN, DESCRIPCIÓN, CONTACTO, FOTO, ESTADO, ID]
    sheet.appendRow([
      fecha,
      hora,
      data.area || "Limpieza Pública",
      data.subarea || "Solicitud de Servicio",
      data.servicio || "Otros Servicios",
      data.nombre || "Vecino",
      direccionCompleta,
      data.descripcion || "",
      data.contacto || "",
      urlFoto,
      "PENDIENTE",
      idFinal
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        id: idFinal,
        ticket: ticketCode,
        servicio: data.servicio,
        foto: urlFoto,
        direccion: direccionCompleta,
        mensaje: "Solicitud registrada correctamente"
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    Logger.log("ERROR doPost: " + err.message);
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: err.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/************ 8. PRUEBA MANUAL DE LOS 7 SERVICIOS ************/
function pruebaManualOtrosServicios() {
  const servicios = [
    "Corte de grass",
    "Mantenimiento de jardines",
    "Siembra de especies herbáceas",
    "Poda de árboles en jardines frontales",
    "Venta de troncos y ramas",
    "Baldeo, limpieza y desinfección",
    "Limpieza de techos y eliminación de trastos"
  ];

  const sheet = obtenerHoja();
  const ahora = new Date();
  const timezone = Session.getScriptTimeZone() || "America/Lima";
  const fecha = Utilities.formatDate(ahora, timezone, "yyyy-MM-dd");

  servicios.forEach((serv, idx) => {
    const hora = Utilities.formatDate(new Date(ahora.getTime() + idx * 5000), timezone, "HH:mm:ss");
    const lastRow = sheet.getLastRow();
    const id = lastRow >= 1 ? lastRow : 1;

    sheet.appendRow([
      fecha,
      hora,
      "Limpieza Pública",
      "Solicitud de Servicio",
      serv,
      "Vecino Prueba " + (idx + 1),
      "Jr. San Juan 150, Carmen de la Legua Reynoso, Callao, Perú",
      "Solicitud de prueba: " + serv,
      "98765432" + idx,
      "Sin foto",
      "PENDIENTE",
      id
    ]);
  });

  Logger.log("✅ 7 Servicios de prueba registrados exitosamente en la hoja LimpiezaPublica.");
}