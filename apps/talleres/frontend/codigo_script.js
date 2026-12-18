/**
 * ========================================================
 * BACKEND EN GOOGLE SHEETS PARA EL SISTEMA DE TALLERES
 * ========================================================
 *
 * PASOS PARA INSTALAR ESTO:
 * 1. Desde tu Google Sheet, ve al menú superior: Extensiones > Apps Script.
 * 2. Borra todo lo que salga en pantalla y PEGA todo este código completo.
 * 3. Preciona el botón "Guardar" (icono de disquete arriba).
 * 4. Presiona el botón "Implementar" (arriba a la derecha) > "Nueva Implementación".
 * 5. Selecciona el tipo de implementación: "Aplicación web" (Rueda dentada al costado izquierdo superior).
 * 6. En "Quién tiene acceso", pon SIEMPRE: "Cualquier persona".
 * 7. Dale a "Implementar" y Autoriza los permisos usando tu cuenta de Google.
 * 8. Cuando termine de cargar, ¡TE DARÁ UNA URL! Esa es la "Google URL" que debes copiar.
 */

const SHEET_NAME_CURSOS = "Cursos";
const SHEET_NAME_INSCRITOS = "Inscritos";

// Estos son tus 32 cursos por defecto con su motor horario
const DEFAULT_COURSES = [
  {
    id: "t1",
    name: "Baby Futbol",
    schedule: "Mar, Jue · 4 - 5 pm",
    ageLabel: "3 a 5 años",
    parsedTime: [{ days: [2, 4], start: 16.0, end: 17.0 }],
    minAge: 36,
    maxAge: 71,
    capacity: 15,
    enrolled: 0,
  },
  {
    id: "t2",
    name: "Futbol Masculino",
    schedule: "Lun, Mie, Vie · 3 - 4 pm",
    ageLabel: "6 a 8 años",
    parsedTime: [{ days: [1, 3, 5], start: 15.0, end: 16.0 }],
    minAge: 72,
    maxAge: 107,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t3",
    name: "Futbol Masculino",
    schedule: "Lun, Mie, Vie · 4 - 5 pm",
    ageLabel: "9 a 12 años",
    parsedTime: [{ days: [1, 3, 5], start: 16.0, end: 17.0 }],
    minAge: 108,
    maxAge: 155,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t4",
    name: "Futbol Masculino",
    schedule: "Lun, Mie, Vie · 5 - 6 pm",
    ageLabel: "13 años a más",
    parsedTime: [{ days: [1, 3, 5], start: 17.0, end: 18.0 }],
    minAge: 156,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t5",
    name: "Futbol Femenino",
    schedule: "Mar, Jue · 7 - 9 pm",
    ageLabel: "11 años a más",
    parsedTime: [{ days: [2, 4], start: 19.0, end: 21.0 }],
    minAge: 132,
    maxAge: 9999,
    capacity: 30,
    enrolled: 0,
  },
  {
    id: "t6",
    name: "Preparación de arqueros",
    schedule: "Mar, Jue · 4 - 5 pm",
    ageLabel: "7 a 10 años",
    parsedTime: [{ days: [2, 4], start: 16.0, end: 17.0 }],
    minAge: 84,
    maxAge: 131,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t7",
    name: "Preparación de arqueros",
    schedule: "Mar, Jue · 5 - 6 pm",
    ageLabel: "11 años a más",
    parsedTime: [{ days: [2, 4], start: 17.0, end: 18.0 }],
    minAge: 132,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t8",
    name: "VOLEY",
    schedule: "Mar, Jue, Sab · 3 - 4 pm",
    ageLabel: "5 a 7 años",
    parsedTime: [{ days: [2, 4, 6], start: 15.0, end: 16.0 }],
    minAge: 60,
    maxAge: 95,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t9",
    name: "VOLEY",
    schedule: "Mar, Jue, Sab · 4 - 5 pm",
    ageLabel: "8 a 12 años",
    parsedTime: [{ days: [2, 4, 6], start: 16.0, end: 17.0 }],
    minAge: 96,
    maxAge: 155,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t10",
    name: "VOLEY",
    schedule: "Mar, Jue, Sab · 5 - 6 pm",
    ageLabel: "13 años a más",
    parsedTime: [{ days: [2, 4, 6], start: 17.0, end: 18.0 }],
    minAge: 156,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t11",
    name: "Baile y Zumba",
    schedule: "Lun, Mie · 7 - 8 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [1, 3], start: 19.0, end: 20.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t12",
    name: "Fibra de vidrio, planchado y pintura automotriz",
    schedule: "Mar · 4 - 6 pm",
    ageLabel: "18 años a más",
    parsedTime: [{ days: [2], start: 16.0, end: 18.0 }],
    minAge: 216,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t13",
    name: "Carpintería",
    schedule: "Mar, Jue · 5 - 6 pm",
    ageLabel: "18 años a más",
    parsedTime: [{ days: [2, 4], start: 17.0, end: 18.0 }],
    minAge: 216,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t14",
    name: "Barmant",
    schedule: "Mie · 7 - 9 pm",
    ageLabel: "18 años a más",
    parsedTime: [{ days: [3], start: 19.0, end: 21.0 }],
    minAge: 216,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t15",
    name: "Diseño de uñas Acrilicas",
    schedule: "Vie · 4 - 6 pm",
    ageLabel: "15 años a más",
    parsedTime: [{ days: [5], start: 16.0, end: 18.0 }],
    minAge: 180,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t16",
    name: "Lashista",
    schedule: "Mar · 3 - 5 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [2], start: 15.0, end: 17.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t17",
    name: "Maquillaje",
    schedule: "Jue · 5 - 7 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [4], start: 17.0, end: 19.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t18",
    name: "Respostería y Candy Bar",
    schedule: "Mie · 3 - 5 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [3], start: 15.0, end: 17.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t19",
    name: "Trenza",
    schedule: "Sab · 4 - 6 pm",
    ageLabel: "13 años a más",
    parsedTime: [{ days: [6], start: 16.0, end: 18.0 }],
    minAge: 156,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t20",
    name: "Tejido",
    schedule: "Sab · 10 am - 12 pm",
    ageLabel: "16 años a más",
    parsedTime: [{ days: [6], start: 10.0, end: 12.0 }],
    minAge: 192,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t21",
    name: "Corte de Cabello",
    schedule: "Mie · 3 - 5 pm",
    ageLabel: "17 años a más",
    parsedTime: [{ days: [3], start: 15.0, end: 17.0 }],
    minAge: 204,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t22",
    name: "Manualidades",
    schedule: "Jue · 4 - 5 pm",
    ageLabel: "7 a 10 años",
    parsedTime: [{ days: [4], start: 16.0, end: 17.0 }],
    minAge: 84,
    maxAge: 131,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t23",
    name: "Coro infantil",
    schedule: "Mar · 3 - 5 pm",
    ageLabel: "8 años a más",
    parsedTime: [{ days: [2], start: 15.0, end: 17.0 }],
    minAge: 96,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t24",
    name: "Oratoria",
    schedule: "Vie · 4 - 5 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [5], start: 16.0, end: 17.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t25",
    name: "Baile Moderno",
    schedule: "Mar, Jue · 4 - 5 pm",
    ageLabel: "5 a 7 años",
    parsedTime: [{ days: [2, 4], start: 16.0, end: 17.0 }],
    minAge: 60,
    maxAge: 95,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t26",
    name: "Baile Moderno",
    schedule: "Mar, Jue · 5 - 6 pm",
    ageLabel: "8 a 12 años",
    parsedTime: [{ days: [2, 4], start: 17.0, end: 18.0 }],
    minAge: 96,
    maxAge: 155,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t27",
    name: "Baile Moderno",
    schedule: "Mar, Jue · 6 - 7 pm",
    ageLabel: "13 años a más",
    parsedTime: [{ days: [2, 4], start: 18.0, end: 19.0 }],
    minAge: 156,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t28",
    name: "MINI RESCATISTA",
    schedule: "Mie · 3 - 5 pm",
    ageLabel: "6 a 12 años",
    parsedTime: [{ days: [3], start: 15.0, end: 17.0 }],
    minAge: 72,
    maxAge: 155,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t29",
    name: "Reforzamiento escolar",
    schedule: "Mar, Mie, Jue · 4 - 5 pm",
    ageLabel: "2do, 3ro y 4to de primaria",
    parsedTime: [{ days: [2, 3, 4], start: 16.0, end: 17.0 }],
    minAge: 84,
    maxAge: 131,
    capacity: 30,
    enrolled: 0,
  },
  {
    id: "t30",
    name: "Reporteros kids",
    schedule: "Vie · 3 - 5 pm",
    ageLabel: "7 a 12 años",
    parsedTime: [{ days: [5], start: 15.0, end: 17.0 }],
    minAge: 84,
    maxAge: 155,
    capacity: 15,
    enrolled: 0,
  },
  {
    id: "t31",
    name: "Estimulacion temprana",
    schedule: "Lun, Mie · 3 - 4 pm",
    ageLabel: "25 - 32 meses",
    parsedTime: [{ days: [1, 3], start: 15.0, end: 16.0 }],
    minAge: 25,
    maxAge: 32,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t32",
    name: "Estimulacion temprana",
    schedule: "Lun, Mie · 4 - 5 pm",
    ageLabel: "19 - 24 meses",
    parsedTime: [{ days: [1, 3], start: 16.0, end: 17.0 }],
    minAge: 19,
    maxAge: 24,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t33",
    name: "Estimulacion temprana",
    schedule: "Lun, Mie · 5 - 6 pm",
    ageLabel: "6 - 12 meses",
    parsedTime: [{ days: [1, 3], start: 17.0, end: 18.0 }],
    minAge: 6,
    maxAge: 12,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t34",
    name: "Estimulacion temprana",
    schedule: "Lun, Mie · 6 - 7 pm",
    ageLabel: "13 - 18 meses",
    parsedTime: [{ days: [1, 3], start: 18.0, end: 19.0 }],
    minAge: 13,
    maxAge: 18,
    capacity: 20,
    enrolled: 0,
  },
  {
    id: "t35",
    name: "Frances Basico",
    schedule: "Lun, Mie · 5 - 7 pm",
    ageLabel: "14 años a más",
    parsedTime: [{ days: [1, 3], start: 17.0, end: 19.0 }],
    minAge: 168,
    maxAge: 9999,
    capacity: 20,
    enrolled: 0,
  },
];

function setupDatabase() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();

  // ---> TAB DE INSCRITOS
  let inscritosSheet = sheet.getSheetByName(SHEET_NAME_INSCRITOS);
  if (!inscritosSheet) {
    inscritosSheet = sheet.insertSheet(SHEET_NAME_INSCRITOS);
    inscritosSheet.appendRow([
      "Timestamp",
      "Tipo Formulario",
      "IDs Talleres",
      "Nombres de los Cursos",
      "Estado de Pago",
      "DNI Titular/Apoderado",
      "Nombres Titular",
      "Apellidos Titular",
      "Género Titular",
      "Email",
      "Fecha Nac. Titular",
      "Dirección Titular",
      "Seguro Titular",
      "DNI Niño",
      "Nombres Niño",
      "Apellidos Niño",
      "Género Niño",
      "Fecha Nac. Niño",
      "Seguro Niño",
      "Nacionalidad Total",
    ]);
    inscritosSheet
      .getRange("A1:T1")
      .setFontWeight("bold")
      .setBackground("#d2e3fc");
  }

  // ---> TAB DE CURSOS (Base de datos de cupos)
  let cursosSheet = sheet.getSheetByName(SHEET_NAME_CURSOS);
  if (!cursosSheet) {
    cursosSheet = sheet.insertSheet(SHEET_NAME_CURSOS);
    // Escribimos los encabezados
    cursosSheet.appendRow([
      "ID",
      "Name",
      "Schedule",
      "AgeLabel",
      "Capacity",
      "Enrolled",
      "Configuration",
    ]);
    cursosSheet
      .getRange("A1:G1")
      .setFontWeight("bold")
      .setBackground("#d2e3fc");

    // Y rellenamos los 32 cursos por defecto
    DEFAULT_COURSES.forEach((c) => {
      cursosSheet.appendRow([
        c.id,
        c.name,
        c.schedule,
        c.ageLabel,
        c.capacity,
        c.enrolled,
        JSON.stringify(c),
      ]);
    });
  }
}

// GET: Devuelve toda la lista de cursos a tu página web para que la lea instantaneamente.
function doGet(e) {
  try {
    const action = e.parameter.action; // <--- Leer si es para el Admin
    const sheet = SpreadsheetApp.getActiveSpreadsheet();
    const inscritosSheet = sheet.getSheetByName(SHEET_NAME_INSCRITOS);
    if (!inscritosSheet) return ContentService.createTextOutput("[]").setMimeType(ContentService.MimeType.JSON);

    const data = inscritosSheet.getDataRange().getValues();

    // --- SI ES PARA EL ADMIN, DEVOLVEMOS TODO ---
    if (action === "read") {
      data.shift(); // Quitar cabecera
      const result = data.map(row => ({
        fecha: Utilities.formatDate(new Date(row[0]), "GMT-5", "dd/MM/yyyy"),
        tipo: row[1],
        estado: row[2],
        nombre: row[3] || row[21],
        dni: row[5] || row[23],
        taller: row[28],
        monto: row[31] || 0 // Lee el monto al final de la fila
      }));
      return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
    }

    // --- TU LÓGICA ORIGINAL PARA LOS CUPOS ---
    let counts = {};
    for (let i = 1; i < data.length; i++) {
        let codigos = data[i][30];
        if (codigos && typeof codigos === "string") {
            let ids = codigos.split(",");
            ids.forEach(id => {
                let cleanId = id.trim();
                if(cleanId) counts[cleanId] = (counts[cleanId] || 0) + 1;
            });
        }
    }

    let summary = Object.keys(counts).map(k => ({id: k, enrolled: counts[k]}));
    return ContentService.createTextOutput(JSON.stringify(summary)).setMimeType(ContentService.MimeType.JSON);
    
  } catch (err) {
    return ContentService.createTextOutput("[]").setMimeType(ContentService.MimeType.JSON);
  }
}

// POST: Recibe los datos y cobro
function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const inscritosSheet = ss.getSheetByName(SHEET_NAME_INSCRITOS);

    const data = JSON.parse(e.postData.contents);
    const user = data.userData || {};
    const tipo = (data.tipo || "ADULTO").toUpperCase();
    const monto = data.monto || 0; // <--- CAPTURAR MONTO

    // Directamente usando los cursos formartados del frontend para evitar problemas si tu Excel no tiene la pestaña Cursos
    const cursosFinal = data.talleresDetalle || [];
    const talleres = data.talleres || [];
    const fecha = new Date();

    // =========================
    // ID Y DIRECCIÓN Y NACIONALIDADES
    // =========================
    const lastRow = inscritosSheet.getLastRow();
    const newId = lastRow > 1 ? inscritosSheet.getRange(lastRow, 30).getValue() + 1 : 1;
    let direccion = user.avenida === "Otros" ? user.avenidaOtros || "" : user.avenida || "";
    let nacAdulto = user.nacionalidadAdulto === "Otros" ? user.nacionalidadOtros || "" : user.nacionalidadAdulto || "";
    let nacNino = user.nacionalidadNino === "Otros" ? user.nacionalidadNinoOtros || "" : user.nacionalidadNino || "";
    let generoNinoF = user.generoNino === "Otros" ? user.generoNinoOtros || "" : user.generoNino || "";

    // =========================
    // APODERADO SOLO SI ES MENOR
    // =========================
    let apoderado = (tipo === "MENOR");

    const fila = [
      fecha,
      tipo,
      "PAGO VALIDADO",

      // 👤 ADULTO (Solo si es adulto)
      !apoderado ? (user.nombres || "") : "",
      !apoderado ? (user.apellidos || "") : "",
      !apoderado ? (user.dni || "") : "",
      !apoderado ? (user.genero || "") : "",
      !apoderado ? (user.fechaNacimiento || "") : "",
      !apoderado ? (user.correo || "") : "",
      !apoderado ? (user.seguroAdulto || "") : "",
      !apoderado ? nacAdulto : "",

      direccion,
      user.numeroDomicilio || "",
      user.pisoDomicilio || "",

      // 👤 APODERADO (SOLO MENOR)
      apoderado ? (user.nombres || "") : "",
      apoderado ? (user.apellidos || "") : "",
      apoderado ? (user.dni || "") : "",
      apoderado ? (user.genero || "") : "",
      apoderado ? (user.fechaNacimiento || "") : "",
      apoderado ? (user.correo || "") : "",
      apoderado ? nacAdulto : "",

      // 👶 NIÑO (SOLO MENOR)
      apoderado ? (user.nombresNino || "") : "",
      apoderado ? (user.apellidosNino || "") : "",
      apoderado ? (user.dniNino || "") : "",
      apoderado ? generoNinoF : "",
      apoderado ? (user.fechaNacimientoNino || "") : "",
      apoderado ? (user.seguroNino || "") : "",
      apoderado ? nacNino : "",

      // 🎯 CURSOS: Viene ya en formato excelente desde el front
      cursosFinal.join(" | "),

      // ID Numérico (Columna AD)
      newId,

      // COLUMNA OCULTA PARA IDS DE TALLERES (para calcular cupos) (Columna AE)
      talleres.join(","),
      
      monto // <--- GUARDAR MONTO AL FINAL (Columna AF)
    ];

    inscritosSheet.appendRow(fila);

    return ContentService.createTextOutput(
      JSON.stringify({ success: true })
    ).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, error: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
