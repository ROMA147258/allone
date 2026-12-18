// ================= MENÚS PRINCIPALES =================
const menuAreas = `🏛️ MENÚ PRINCIPAL — ¿En qué te puedo ayudar hoy?

💰 Rentas
📜 Registro Civil
🧹 Limpieza Pública
⚖️ Fiscalización
🚍 Transporte

👉 Escribe el área o la palabra clave de lo que necesitas`;

// ================= RENTAS =================
const menuRentas = `💰 RENTAS MUNICIPALES

¿Qué necesitas consultar?`;

// ===== SUBMENÚ SERVICIOS =====
const rentasServicios = `🛠️ SERVICIOS - RENTAS

¿Qué necesitas?
🔍 Estado de cuenta
📂 Formatos Municipales
🎯 Beneficios Tributarios
🏅 Programa Vecinos Puntuales

↩️ Escribe "volver" para regresar`;

// ===== SUBMENÚ REQUISITOS =====
const rentasRequisitos = `📋 REQUISITOS - RENTAS

¿Qué trámite necesitas?
📑 Constancia de no adeudo
🔁 Transferencia de pago
📜 Prescripción de pago
🏠 Inscribir / descargo de propiedad
✏️ Rectificación de autovalúo
🏢 Independización de propiedad

↩️ Escribe "volver" para regresar`;

const rentasEstadoCuenta = `🔍 **ESTADO DE CUENTA - TRIBUTOS MUNICIPALES**

Para consultar tu deuda de Impuesto Predial y Arbitrios Municipales:
• Ten a la mano tu número de **DNI**.
• Tu información se consultará de forma segura en el sistema municipal.

🔐 Por favor, ingresa tu número de **DNI** (8 dígitos):`;

const rentasConstanciaNoDeuda = `📑 **CONSTANCIA DE NO ADEUDO**

Certificado oficial que acredita que te encuentras al día en tus pagos de Impuesto Predial y Arbitrios Municipales.

📋 **Requisitos:**
1. Solicitud dirigida a la Subgerencia de Recaudación y Fiscalización Tributaria.
2. Exhibir DNI del titular o representante legal.
3. Carta poder con firma legalizada (si actúa en representación).
4. No registrar deudas pendientes al momento de la solicitud.
5. Recibo de pago por derecho de trámite de constancia.

📄 Descargar Formulario:
https://municarmendelalegua.gob.pe/wp-content/uploads/2026/04/fo-constancia-de-no-adeudo.pdf

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasInscribirPropiedad = `🏠 **INSCRIPCIÓN O DESCARGO DE PROPIEDAD (PREDIAL)**

Para registrar una nueva propiedad o dar de baja un inmueble transferido en el distrito:

📋 **Requisitos:**
1. Formulario gratuito de Hoja Resumen (HR) y Predio Urbano (PU).
2. Copia de DNI del propietario o de los nuevos propietarios.
3. Copia de la Escritura Pública, Copia Literal (SUNARP) o Contrato de Compra-Venta legalizado.
4. Carta poder legalizada si el trámite lo realiza un tercero.

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasInscripcionRegistro = `📝 **REGISTRO DE CONTRIBUYENTES**

1. Formulario de Hoja Resumen (HR) y Predio Urbano (PU).
2. Copia de DNI del titular.
3. Documento legal que acredite la titularidad o posesión del predio.

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasRectificacionAutovaluo = `✏️ **RECTIFICACIÓN DE DECLARACIÓN JURADA / AUTOVALÚO**

Trámite para corregir datos erróneos de tu predio (área de terreno, área construida, datos del titular, etc.).

📋 **Requisitos:**
1. Formulario gratuito de Hoja Resumen (HR) y Predio Urbano (PU) con los datos corregidos.
2. Exhibir DNI del titular o representante legal.
3. En caso de representación: carta poder con firma legalizada (persona natural) o vigencia de poder (persona jurídica).
4. Documentación técnica sustentatoria (Planos, Declaratoria de Fábrica o Memoria Descriptiva) si la rectificación es por área o construcción.

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasBeneficios = `🎯 **BENEFICIOS Y DESCUENTOS TRIBUTARIOS**

Descubre los beneficios tributarios a los que puedes acceder en Carmen de la Legua:

👴 **Pensionistas:**
✔ Deducción de 50 UIT de la base imponible del Impuesto Predial.
✔ 50% de descuento en el pago de Arbitrios Municipales.
📄 Formulario: https://municarmendelalegua.gob.pe/wp-content/uploads/2023/05/fo-pensionista.pdf

🧓 **Adulto Mayor (No Pensionista):**
✔ Mayor de 60 años.
✔ Ingresos brutos menores a 1 UIT.
✔ Única propiedad a su nombre.
📄 Formulario: https://municarmendelalegua.gob.pe/wp-content/uploads/2023/05/fo-adulto-mayor.pdf

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasTransferenciaPagos = `🔁 **TRANSFERENCIA Y COMPENSACIÓN DE PAGOS**

Trámite para trasladar o compensar pagos efectuados erróneamente a otro código o período tributario.

📋 **Requisitos:**
1. Formato de solicitud de transferencia o compensación debidamente llenado.
2. Copia de DNI del titular.
3. Original o copia del comprobante de pago a transferir/compensar.
4. Carta poder legalizada en caso de representación.

📄 Formulario:
https://municarmendelalegua.gob.pe/wp-content/uploads/2026/04/Fo-transferencia-compensacion.pdf

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasFormatos = `📂 **FORMATOS MUNICIPALES - DESCARGA OFICIAL**

Descarga aquí los formularios tributarios gratuitos oficiales:

📄 **Hoja Resumen (HR):**
https://municarmendelalegua.gob.pe/wp-content/uploads/2023/05/fo-HR.pdf

📄 **Predio Urbano (PU):**
https://municarmendelalegua.gob.pe/wp-content/uploads/2023/05/fo-PU.pdf

📌 *Presenta estos formularios llenados y firmados en Mesa de Partes junto con tu DNI.*

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasVecinosPuntuales = `🏅 **PROGRAMA VECINOS PUNTUALES**

¡Premiamos tu puntualidad en el pago de tus tributos municipales!

🎁 **Beneficios Exclusivos:**
✔ Descuentos en comercios afiliados del distrito.
✔ Sorteos anuales de electrodomésticos y premios para contribuyentes al día.
✔ Atención preferencial en trámites municipales.

🌐 Más información:
https://municarmendelalegua.gob.pe/vecino-puntual/

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasPrescripcion = `📜 **PRESCRIPCIÓN DE DEUDA TRIBUTARIA**

Extinción de la acción de cobro para deudas tributarias que cumplan el plazo establecido por el Código Tributario.

📋 **Requisitos:**
1. Solicitud de prescripción dirigida al Alcalde o Gerente de Rentas.
2. Copia de DNI del solicitante o representante legal.
3. Detalle de los períodos y tributos cuya prescripción se solicita.
4. No haber suscrito fraccionamiento ni realizado actos interruptorios del plazo prescrito.

📄 Formulario:
https://municarmendelalegua.gob.pe/wp-content/uploads/2026/04/fo-prescripcion-de-pagos.pdf

↩️ Escribe "volver" para regresar al menú anterior`;

const rentasIndependizacion = `🏢 **INDEPENDIZACIÓN DE PROPIEDAD INMOBILIARIA**

💰 **Derecho de trámite:** S/ 30.00 (por cada unidad inmobiliaria).

📋 **Requisitos:**
1. Solicitud dirigida a la Subgerencia de Fiscalización Tributaria.
2. Carta poder simple en caso de actuar como representante.
3. Plano de arquitectura en formato digital DWG (Autocad - opcional).
4. Plano de independización en formato digital DWG (Autocad - opcional).
5. Memoria descriptiva y Reglamento Interno de Independización.
6. Copia simple del Certificado de Numeración (opcional).
7. Copia simple del Certificado de Conformidad de Obra y Declaratoria de Edificación.
8. Copia literal de las unidades independizadas (SUNARP).
9. Comprobante de pago por el derecho correspondiente.

↩️ Escribe "volver" para regresar al menú anterior`;
// ================= LIMPIEZA PÚBLICA =================
const menuLimpieza = `🧹 LIMPIEZA PÚBLICA

¿Qué servicio necesitas?
♻️ Programa Recicla
🚛 Recojo de Desmontes
🌿 Vivero Municipal — Venta de Plantas
🌱 Venta de Compost
🌳 Otros Servicios (grass, poda, jardines...)

↩️ Escribe "volver" para regresar al menú principal`;

// ---------- PROGRAMA RECICLA ----------
const limpiezaRecicla = `♻️ PROGRAMA RECICLA

¿Qué servicio deseas consultar o solicitar?
🔵 Residuos Reciclables
🟢 Residuos Orgánicos
🌳 Conocer el Ecoparque Yachay Mayu

↩️ Escribe "volver" para regresar`;

const limpiezaReciclaInscripcion = `♻️ INSCRIPCIÓN – PROGRAMA RECICLA

¿Qué tipo de residuos deseas disponer?

🔵 Residuos reciclables
(plástico, papel, cartón, vidrio y metales)

🟢 Residuos orgánicos
(restos de frutas, cáscaras, residuos de cocina y poda)

↩️ Escribe "volver" para regresar`;

const limpiezaReciclaReciclables = `🔵 **PROGRAMA RECICLA — RESIDUOS RECICLABLES**

♻️ **Residuos aceptados:**
Plásticos (botellas PET, envases), papeles, cartón limpio y seco, latas de aluminio, envases de vidrio y metales.

🗺️ **Conoce tu sector y rutas de recolección:**
https://www.google.com/maps/d/u/0/edit?mid=1stDhbGqNhyYklBhpvRBW0oQInb83mWA&ll=-12.03967686880379%2C-77.09231251755101&z=19

↩️ Escribe "volver" para regresar`;

const limpiezaReciclaOrganicos = `🟢 **PROGRAMA RECICLA — RESIDUOS ORGÁNICOS**

🌱 **Residuos aceptados:**
Restos de frutas, verduras, cáscaras, restos de café/té, cáscaras de huevo y residuos de cocina o podas para compostaje municipal.

↩️ Escribe "volver" para regresar`;

// ---------- ECOPARQUE ----------
const limpiezaEcoparque = `🌳 VISITA AL ECOPARQUE YACHAY MAYU

Horario: 09:00 a.m. a 3:00 p.m.

💰 PRECIOS:
- Estudiantes: S/ 2.00  
- Público general: S/ 5.00  
- Mayores de 65 años y menores de 3 años: Gratis  
- Personas con discapacidad: Gratis  
  (acompañante paga entrada correspondiente)

↩️ Escribe "volver" para regresar`;

// ---------- DESMONTES ----------
const limpiezaDesmontes = `🚛 **RECOJO DE DESMONTES Y ESCOMBROS**

🏗️ **Servicio municipal:**
Recolección y disposición final de desmonte de construcción menor, tierra, ladrillos y restos de obra frente a tu predio.

↩️ Escribe "volver" para regresar`;

// ---------- VIVERO ----------
const limpiezaVivero = `🌿 VENTA DE PLANTAS – VIVERO MUNICIPAL

📋 Catálogo de Especies y Precios Disponibles:

🌸 1. Plantas Ornamentales (S/ 2.00 - S/ 5.00):
   • Geranios, Cucardas, Rosas, Claveles, Margaritas y Durantas.

🌿 2. Hierbas Aromáticas y Hortalizas (S/ 1.50 - S/ 3.00):
   • Romero, Menta, Hierba Luisa, Albahaca, Orégano y Tomillo.

🌳 3. Especies Arbóreas y Forestales (S/ 5.00 - S/ 15.00):
   • Ficus, Tecomas, Molles costeños, Meijo y Palmeras abanico.

📍 Punto de Venta:
Av. Morales Duárez cdra. 15 (Ecoparque Yachay Mayu / Ex estación de bomberos).

⏰ Horario de Atención:
• Lunes a Viernes: 8:00 a.m. a 4:30 p.m.
• Sábados: 8:00 a.m. a 1:00 p.m.

↩️ Escribe "volver" para regresar`;

// ---------- COMPOST ----------
const limpiezaCompost = `🌱♻️ VENTA DE COMPOST MUNICIPAL

✔ Venta exclusivamente por kilos  
💰 Precio: S/ 1.00 por kilogramo  

📍 Lugar de venta:
Ex estación de bomberos, cuadra 15 Morales Duarez

↩️ Escribe "volver" para regresar`;

// ---------- OTROS SERVICIOS ----------
const limpiezaOtrosServicios = `🌳 OTROS SERVICIOS

¿Qué servicio necesitas?
✂️ Corte de grass
🌿 Mantenimiento de jardines
🌱 Siembra de especies herbáceas
🌲 Poda de árboles en jardines frontales
🪵 Venta de troncos y ramas
🚿 Baldeo, limpieza y desinfección
🏠 Limpieza de techos y eliminación de trastos

↩️ Escribe "volver" para regresar`;

// 1. Corte de grass
const limpiezaCorteGrass = `✂️ **CORTE DE GRASS**

🌱 **Descripción:**
Servicio municipal de segado y corte de césped/grass en bermas y áreas públicas o frontales.

↩️ Escribe "volver" para regresar`;

// 2. Mantenimiento de jardines
const limpiezaMantenimientoJardines = `🌿 **MANTENIMIENTO DE JARDINES**

🌱 **Descripción:**
Arreglo integral, deshierbe, perfilado, remoción de tierra y cuidado de áreas verdes y jardines exteriores.

↩️ Escribe "volver" para regresar`;

// 3. Siembra de especies herbáceas
const limpiezaSiembraEspecies = `🌱 **SIEMBRA DE ESPECIES HERBÁCEAS**

🌿 **Descripción:**
Plantación y colocación de especies herbáceas y plantas ornamentales en bermas, jardines y espacios exteriores.

↩️ Escribe "volver" para regresar`;

// 4. Poda de árboles en jardines frontales
const limpiezaPodaArboles = `🌲 **PODA DE ÁRBOLES EN JARDINES FRONTALES**

✂️ **Descripción:**
Poda preventiva, formativa y retiro de ramas que interfieren con cables, veredas o fachadas de predios.

↩️ Escribe "volver" para regresar`;

// 5. Venta de troncos y ramas
const limpiezaVentaTroncos = `🪵 **VENTA DE TRONCOS Y RAMAS**

🌳 **Descripción:**
Venta de material leñoso, trozas y ramas obtenidas del mantenimiento y podas de áreas verdes municipales.

↩️ Escribe "volver" para regresar`;

// 6. Baldeo, limpieza y desinfección
const limpiezaBaldeo = `🚿 **BALDEO, LIMPIEZA Y DESINFECCIÓN**

🧼 **Descripción:**
Lavado a presión con agua tratada, baldeo y desinfección de veredas, pasajes y vías públicas con cisterna municipal.

↩️ Escribe "volver" para regresar`;

// 7. Limpieza de techos y eliminación de trastos
const limpiezaTechos = `🏠 **LIMPIEZA DE TECHOS Y ELIMINACIÓN DE TRASTOS**

📦 **Descripción:**
Campaña y recojo programado de objetos en desuso, maderas, muebles viejos y cachivaches acumulados en azoteas y techos.

↩️ Escribe "volver" para regresar`;

// ================= FISCALIZACIÓN =================
const menuFiscalizacion = `⚖️ FISCALIZACIÓN – PROCEDIMIENTOS ADMINISTRATIVOS

¿Qué necesitas?
💳 Fraccionamiento de deudas / multas
🗑️ Prescripción de multas
📝 Recurso de reconsideración

↩️ Escribe "volver" para regresar al menú principal`;

const fiscalizacionA = `⚖️ FRACCIONAMIENTO DE DEUDAS

REQUISITOS:
1. Solicitud suscrita por el solicitante.  
2. Poder vigente si actúa representante.  
3. Exhibir DNI.

CONDICIONES:
- Cancelar primera cuota.  
- No registrar cuotas vencidas impagas en 12 meses.  
- No registrar fraccionamientos perdidos en 12 meses.

↩️ Escribe 0 para volver al menú anterior`;

const fiscalizacionB = `⚖️ PRESCRIPCIÓN DE SANCIONES Y MULTAS ADMINISTRATIVAS

📋 REQUISITOS:
1. Solicitud suscrita dirigida a la Subgerencia de Fiscalización y Control con carácter de Declaración Jurada.
2. Indicar el número de notificación, resolución de sanción o papeleta de infracción cuya prescripción se solicita.
3. Copia simple de poder vigente o carta poder si actúa a través de representante legal.
4. Exhibir DNI o carné de extranjería del solicitante o representante.

📝 CONDICIONES:
- Que hayan transcurrido los plazos de ley (conforme al TUO de la Ley Nº 27444) sin interrupciones ni actos procesales válidos.

↩️ Escribe 0 para volver al menú anterior`;

const fiscalizacionC = `⚖️ RECURSO DE RECONSIDERACIÓN CONTRA RESOLUCIÓN SANCIONADORA

📋 REQUISITOS:
1. Escrito fundamentado dirigido a la autoridad que emitió la resolución sancionadora indicando:
- Nombres completos del recurrente y documento de identidad (DNI/CE).
- Domicilio real y domicilio procesal.
- Firma o huella digital del interesado o representante.
- Número de resolución sancionadora materia de impugnación.
- Nueva prueba instrumental que sustente la reconsideración.
2. Documento que acredite la representación (carta poder simple o poder notarial) si actúa apoderado.
3. Si es por denegatoria ficta, precisar el número de expediente original.

📝 NOTAS:
- Debe presentarse dentro del plazo de ley (15 días hábiles contados desde la notificación).
- La nueva prueba es requisito esencial de procedibilidad.

↩️ Escribe 0 para volver al menú anterior`;

// ================= TRANSPORTE =================
const menuTransporte = `🚍 TRANSPORTE – PROCEDIMIENTOS ADMINISTRATIVOS

¿Qué trámite necesitas?
🆕 Permiso de Operación
🔄 Renovación del Permiso
🚗 Inclusión / Sustitución de Vehículos
❌ Retiro / Baja de Vehículos
👤 Inclusión / Sustitución de Conductores
🚫 Retiro / Baja de Conductores
🔒 Autorización de Elementos de Seguridad
📋 Duplicado del Permiso de Operación

↩️ Escribe "volver" para regresar al menú principal`;

// ---------- A) PERMISO DE OPERACIÓN ----------
const transporteA = `🚍 A) PERMISO DE OPERACIÓN  
Para personas jurídicas que prestan servicio de transporte público especial de pasajeros y carga en vehículos menores.

💰 DERECHO DE TRAMITACIÓN: S/ 127.40

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada consignando:
- Razón social y domicilio legal  
- Nº de RUC  
- Nombre completo, Nº de DNI y firma del representante legal con mandato vigente  
- Zona en la que solicita prestar servicio  
- Número y fecha del recibo de pago por derecho de trámite  

2. Ficha RUC de la persona jurídica solicitante.  
3. Copia literal de constitución de la personería jurídica (antigüedad no mayor a 30 días).  
4. Vigencia de poder del representante legal (antigüedad no mayor a 30 días).  
5. Propuesta de zonas de trabajo y/o paraderos.  
6. Relación máxima de 15 vehículos menores indicando placa y propietario.  
7. Copia legalizada de carta de afiliación (si el vehículo es de terceros).  
8. Copia legalizada de Tarjetas de Identificación Vehicular.  
9. Copia legalizada de Certificados de Inspección Técnica Vehicular.  
10. Copia legalizada de SOAT, CAT y/o similar vigente por cada vehículo.  
11. Relación de conductores con copia simple de DNI y licencia.  
12. Copia simple de Licencia de Funcionamiento del local.  
13. Récord de infracciones de los vehículos.  
14. Constancia de no adeudo por papeletas de infracción al transporte.

📝 NOTA:
El otorgamiento del permiso está sujeto al Plan Regulador Vehicular Distrital vigente.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- B) RENOVACIÓN ----------
const transporteB = `🚍 B) RENOVACIÓN DEL PERMISO DE OPERACIÓN  
Para transporte público especial de pasajeros y carga en vehículos menores.

💰 DERECHO DE TRAMITACIÓN: S/ 88.60

📄 REQUISITOS:

1. Solicitud de renovación con carácter de Declaración Jurada presentada dentro de los 60 días antes del vencimiento:
- Razón social y domicilio legal  
- Nº de RUC  
- Nombre completo, Nº de DNI y firma del representante legal  
- Nº de Resolución vigente  
- Número y fecha del recibo de pago  

2. Copia literal vigente de partida registral (SUNARP, máximo 30 días).  
3. Certificado de vigencia de poder (SUNARP, máximo 15 días).  
4. Copia de tarjetas de propiedad de cada vehículo.  
5. Copia de carta de afiliación (si el vehículo es de terceros).  
6. Copia de SOAT o CAT vigente.  
7. Copia de licencia de conducir (categoría B IIC).  
8. Nº de DNI de conductores sin antecedentes penales.  
9. Constatación de vehículos.  
10. Certificado de antecedentes penales de cada conductor.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- C) INCLUSIÓN / SUSTITUCIÓN DE VEHÍCULOS ----------
const transporteC = `🚍 C) INCLUSIÓN Y/O SUSTITUCIÓN DE VEHÍCULOS MENORES

💰 DERECHO DE TRAMITACIÓN: S/ 63.00

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada indicando:
- Relación de vehículos a incluir y/o sustituir  
- Número y fecha del recibo de pago  

2. En caso de representación:
- Persona natural: copia simple de carta poder  
- Persona jurídica: copia simple de vigencia de poder notarial (*)  

3. Copia simple de tarjeta de propiedad y certificado de SOAT por vehículo.

📝 NOTA:
(*) Para personas jurídicas, la vigencia de poder puede ser sustituida por declaración jurada conforme al TUO de la Ley Nº 27444.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- D) RETIRO / BAJA DE VEHÍCULOS ----------
const transporteD = `🚍 D) RETIRO O BAJA DE VEHÍCULOS MENORES

💰 DERECHO DE TRAMITACIÓN: S/ 44.00

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada indicando:
- Relación de vehículos a retirar o dar de baja  
- Número y fecha del recibo de pago  

2. En caso de representación:
- Persona natural: copia simple de carta poder  
- Persona jurídica: copia simple de vigencia de poder notarial (*)  

3. Declaración Jurada del propietario del vehículo.

📝 NOTAS:
- La vigencia de poder puede ser sustituida por declaración jurada.  
- Los vehículos dados de baja deben devolver el sticker vehicular.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- E) INCLUSIÓN / SUSTITUCIÓN DE CONDUCTORES ----------
const transporteE = `🚍 E) INCLUSIÓN Y/O SUSTITUCIÓN DE CONDUCTORES

💰 DERECHO DE TRAMITACIÓN: S/ 49.00

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada indicando:
- Relación de conductores a incluir y/o sustituir  
- Número y fecha del recibo de pago  

2. En caso de representación:
- Persona natural: copia simple de carta poder  
- Persona jurídica: copia simple de vigencia de poder notarial (*)  

3. Récord emitido por el MTC de cada conductor.  
4. Certificado de antecedentes penales de cada conductor.

📝 NOTA:
(*) La vigencia de poder puede ser sustituida por declaración jurada.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- F) RETIRO / BAJA DE CONDUCTORES ----------
const transporteF = `🚍 F) RETIRO O BAJA DE CONDUCTORES

💰 DERECHO DE TRAMITACIÓN: S/ 44.40

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada indicando:
- Relación de conductores a retirar  
- Número y fecha del recibo de pago  

2. En caso de representación:
- Persona natural: copia simple de carta poder  
- Persona jurídica: copia simple de vigencia de poder notarial (*)  

📝 NOTAS:
- La vigencia de poder puede ser sustituida por declaración jurada.  
- El conductor dado de baja debe devolver la credencial municipal.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- G) ELEMENTOS DE SEGURIDAD ----------
const transporteG = `🚍 G) AUTORIZACIÓN PARA INSTALACIÓN DE ELEMENTOS DE SEGURIDAD  
(Rejas batientes, plumas levadizas y casetas de vigilancia)

💰 DERECHOS DE TRAMITACIÓN:
- Autorización: S/ 77.20  
- Inspección ocular (por cada elemento): S/ 49.20  

📄 REQUISITOS:

1. Solicitud dirigida al Alcalde indicando número y fecha del recibo de pago.  
2. Padrón de firmas con conformidad del 80 % de propietarios del área.  
3. Memoria descriptiva con planos y especificaciones técnicas.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- SERVICIOS EN EXCLUSIVIDAD ----------
const transporteH = `🚍 SERVICIOS PRESTADOS EN EXCLUSIVIDAD  
A) DUPLICADO DEL PERMISO DE OPERACIÓN

💰 DERECHO DE TRAMITACIÓN: S/ 30.20

📄 REQUISITO:
1. Solicitud con carácter de Declaración Jurada indicando:
- Número y fecha del recibo de pago por derecho de trámite.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- CREDENCIAL DE CONDUCTOR ----------
const transporteCredencial = `🚍 CREDENCIAL DEL CONDUCTOR (RENOVACIÓN / DUPLICADO)
Para conductores de servicio de transporte público especial en vehículos menores.

💰 DERECHO DE TRAMITACIÓN: S/ 25.50

📄 REQUISITOS:

1. Solicitud con carácter de Declaración Jurada indicando datos del conductor y empresa autorizada.
2. Copia simple del DNI y Licencia de Conducir (Categoría B-IIC) vigente.
3. Certificado de antecedentes penales vigente.
4. Récord de conductor emitido por el MTC sin infracciones muy graves pendientes.
5. Dos (02) fotografías tamaño carnet a color con fondo blanco.
6. En caso de duplicado por pérdida o robo: copia de denuncia policial.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- REDUCTORES DE VELOCIDAD / ROMPEMUELLES ----------
const transporteReductores = `🚍 SOLICITUD DE REDUCTORES DE VELOCIDAD (ROMPEMUELLES)

📄 REQUISITOS:

1. Solicitud dirigida a la Subgerencia de Transporte y Vialidad (Mesa de Partes presencial o virtual).
2. Padrón o memorial firmado por al menos el 50 % de vecinos colindantes de la cuadra o tramo vial.
3. Fundamentación técnica y de seguridad vial (zona escolar, curvas de riesgo o alto tránsito peatonal/vehicular).
4. Croquis de ubicación exacta de la vía o intersección donde se requiere la instalación.

📝 NOTA:
Personal técnico de la Subgerencia de Transporte realizará la inspección ocular para evaluar la factibilidad técnica y normativa según las directivas del MTC.

↩️ Escribe 0 para volver al menú anterior`;

// ================= REGISTRO CIVIL =================
const menuRegistroCivil = `📜 REGISTRO CIVIL

¿Qué trámite necesitas?
💍 Matrimonio Civil
📄 Separación Convencional
✂️ Divorcio Ulterior
📋 Dispensa de Publicación de Edictos
🔖 Exhibición de Edictos (otros municipios)
📅 Reprogramación de fecha/hora de matrimonio

↩️ Escribe "volver" para regresar al menú principal`;

// ---------- 1) SEPARACIÓN CONVENCIONAL ----------
const rcSeparacionConvencional = `📜 SEPARACIÓN CONVENCIONAL  
💰 Costo del trámite: S/ 179.40

📄 REQUISITOS:

1. Solicitud por escrito dirigida al Alcalde expresando la decisión de separarse, indicando:  
- Nombres completos.  
- Nº de DNI actualizado de ambos cónyuges.  
- Nº de teléfono y/o correo electrónico de ambos cónyuges.  
- Firma y huella digital de cada cónyuge.  
- Indicar si los cónyuges son analfabetos, no pueden firmar, son ciegos o tienen discapacidad; se procederá con firma a ruego.  
- Indicar Nº y fecha del recibo de pago por derecho de trámite.  

2. Exhibir DNI de ambos cónyuges y de los representantes legales, de ser el caso.  

3. En caso de representación, poder por Escritura Pública inscrito en Registros Públicos con facultades específicas.  

4. Copia del acta o partida de matrimonio expedida dentro de los 3 meses anteriores.  

5. Declaración jurada del último domicilio conyugal, suscrita por ambos cónyuges.  

6. En caso de representación, poder por escritura pública inscrita para el procedimiento no contencioso.

📌 REQUISITOS ADICIONALES – HIJOS

▶️ Si NO tienen hijos:  
7. Declaración jurada con firma y huella digital de no tener hijos menores ni mayores con incapacidad.

▶️ Si tienen hijos menores:  
8. Copia del acta o partida de nacimiento.  
9. Copia de sentencia judicial firme o acta de conciliación sobre patria potestad, alimentos, tenencia y visitas.

▶️ Si tienen hijos mayores con incapacidad:  
10. Copia del acta o partida de nacimiento.  
11. Copia de sentencia judicial firme o acta de conciliación sobre curatela, alimentos y visitas.  
12. Copia de sentencias judiciales firmes que declaren la interdicción y nombren curador.

📌 REQUISITOS – PATRIMONIO

13. Si no hay bienes: declaración jurada de carecer de bienes sujetos a sociedad de gananciales.  
14. Si hay separación de patrimonios: copia del testimonio de la escritura pública inscrita.  
15. Si se sustituyó o liquidó el régimen patrimonial: copia del testimonio de la escritura pública inscrita.

📝 NOTAS:
- Revisión de requisitos: 5 días hábiles.  
- Convocatoria a audiencia: dentro de los 15 días hábiles siguientes.  
- Segunda convocatoria si corresponde: dentro de los 15 días hábiles siguientes.  
- Resolución de Alcaldía: dentro de los 5 días hábiles posteriores a la audiencia.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- 2) DIVORCIO ULTERIOR ----------
const rcDivorcioUlterior = `📜 DIVORCIO ULTERIOR  
💰 Derecho de tramitación: S/ 111.40

📄 REQUISITOS:

1. Solicitud de disolución del vínculo matrimonial dirigida al Alcalde indicando:  
- Nombres completos.  
- Nº de DNI actualizado de ambos cónyuges.  
- Nº de teléfono y/o correo electrónico.  
- Firma del solicitante.  
- Huella digital.  
- Firma a ruego si corresponde.  
- Indicar Nº de la Resolución de separación convencional.  
- Indicar Nº y fecha del recibo de pago.

2. En caso de representación: poder por Escritura Pública inscrita en Registros Públicos con facultades específicas.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- 3) DISPENSA DE EDICTOS ----------
const rcDispensaEdictos = `📜 DISPENSA DE PUBLICACIÓN DE EDICTOS  
💰 Derecho de tramitación: S/ 47.50

📄 REQUISITOS:

1. Solicitud señalando las causas que justifican la dispensa, indicando número y fecha del recibo de pago.  
2. Adjuntar documentos sustentatorios o pruebas, cuando corresponda.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- 4) MATRIMONIO CIVIL ----------
const rcMatrimonioCivil = `💍 MATRIMONIO CIVIL

📄 REQUISITOS GENERALES:

1. Solicitud dirigida al Alcalde.  
2. Copia de la partida de nacimiento actualizada de cada contrayente.  
3. Número de DNI actualizado de cada contrayente.  
4. Declaración jurada simple de domicilio.  
5. Declaración jurada de estado civil de cada contrayente.  
6. Certificado médico (grupo sanguíneo y examen serológico – sífilis).  
7. DNI de 2 testigos no familiares.  
8. Indicar número y fecha del recibo de pago.

💰 COSTOS:
- En local municipal (Lun–Vie): S/ 128.60  
- En local municipal (Sáb): S/ 168.80  
- Fuera del local dentro del distrito (Lun–Vie): S/ 160.70  
- Fuera del local dentro del distrito (Sáb): S/ 204.90  
- Fuera del local fuera del distrito (Lun–Vie): S/ 249.10  
- Fuera del local fuera del distrito (Sáb): S/ 293.40  

📝 NOTAS:
- La publicación del edicto matrimonial dura 08 días hábiles.  
- Si uno de los contrayentes vive fuera del distrito, debe tramitar la exhibición del edicto en su municipalidad.

📌 REQUISITOS ADICIONALES SEGÚN CORRESPONDA

▶️ MENORES DE EDAD  
- Autorización expresa de los padres ante Notario Público.  
- A falta de ellos, autorización judicial.

▶️ DIVORCIADOS  
1. Partida de matrimonio anterior con anotación de divorcio.  
2. Copia de resolución municipal, notarial o sentencia judicial.

▶️ VIUDOS  
1. Copia de partida de matrimonio anterior.  
2. Copia de partida de defunción del cónyuge.  
3. Declaración jurada sobre hijos bajo patria potestad.  
4. Si no hay hijos menores: declaración jurada.  
5. Para viudas: deben transcurrir más de 300 días del fallecimiento.

▶️ EXTRANJEROS  
(Se mantienen TODOS los requisitos indicados: certificados médicos, partidas legalizadas o apostilladas, traducciones, pasaporte, constancia de soltería, sentencias, viudez, etc.)

▶️ MATRIMONIO POR PODER  
(Se mantienen TODOS los requisitos indicados para poderdantes nacionales y extranjeros, apoderados peruanos y extranjeros, con legalizaciones, apostillas y traducciones correspondientes.)

↩️ Escribe 0 para volver al menú anterior`;

// ---------- 5) EXHIBICIÓN DE EDICTOS ----------
const rcExhibicionEdictos = `📜 EXHIBICIÓN DE EDICTOS MATRIMONIALES  
(Tramitados en otros municipios)

💰 Derecho de tramitación: S/ 22.80

📄 REQUISITOS:

1. Solicitud simple dirigida al Alcalde indicando número y fecha del recibo de pago.  
2. Presentación del edicto matrimonial.

↩️ Escribe 0 para volver al menú anterior`;

// ---------- 6) REPROGRAMACIÓN ----------
const rcReprogramacion = `📜 REPROGRAMACIÓN DE FECHA Y/U HORA  
💰 Derecho de tramitación: S/ 18.70

📄 REQUISITOS:

1. Solicitud simple dirigida al Alcalde especificando el motivo, indicando número y fecha del recibo de pago.

📝 NOTA:
- El pedido debe efectuarse con 05 días hábiles de anticipación a la ceremonia.

↩️ Escribe 0 para volver al menú anterior`;

window.chatMenus = {
  // ================= MENÚS =================
  menuAreas,
  menuRentas,
  menuRegistroCivil,
  menuLimpieza,
  menuFiscalizacion,
  // ================= SUBMENÚS =================
  menuTransporte,
  rentasServicios,
  rentasRequisitos,

  // ================= RENTAS =================
  rentasEstadoCuenta,
  rentasConstanciaNoDeuda,
  rentasInscribirPropiedad,
  rentasInscripcionRegistro,
  rentasRectificacionAutovaluo,
  rentasBeneficios,
  rentasTransferenciaPagos,
  rentasFormatos,
  rentasVecinosPuntuales,
  rentasPrescripcion,
  rentasIndependizacion,
	
  // ================= LIMPIEZA =================
  limpiezaRecicla,
  limpiezaReciclaInscripcion,
  limpiezaReciclaReciclables,
  limpiezaReciclaOrganicos,
  limpiezaEcoparque,
  limpiezaDesmontes,
  limpiezaVivero,
  limpiezaCompost,
  limpiezaOtrosServicios,
  limpiezaCorteGrass,
  limpiezaMantenimientoJardines,
  limpiezaSiembraEspecies,
  limpiezaPodaArboles,
  limpiezaVentaTroncos,
  limpiezaBaldeo,
  limpiezaTechos,

  // ================= FISCALIZACIÓN =================
  fiscalizacionA,
  fiscalizacionB,
  fiscalizacionC,

  // ================= TRANSPORTE =================
  transporteA,
  transporteB,
  transporteC,
  transporteD,
  transporteE,
  transporteF,
  transporteG,
  transporteH,
  transporteCredencial,
  transporteReductores,

  // ================= REGISTRO CIVIL =================
  rcSeparacionConvencional,
  rcDivorcioUlterior,
  rcDispensaEdictos,
  rcMatrimonioCivil,
  rcExhibicionEdictos,
  rcReprogramacion
};

// ================= CONFIGURACIÓN DE MENÚS (BOTTOM SHEET WHATSAPP) =================
window.menuConfigs = {
  menuAreas: {
    key: "menuAreas",
    title: "Opciones",
    prompt: "✔ ¡Hola! Soy el Asistente Virtual Goberna.\n\n¿En qué área o trámite necesitas ayuda hoy?",
    options: [
      { text: "💰 Rentas", action: "rentas" },
      { text: "📜 Registro Civil", action: "registro civil" },
      { text: "🧹 Limpieza Pública", action: "limpieza" },
      { text: "⚖️ Fiscalización", action: "fiscalizacion" },
      { text: "🚍 Transporte", action: "transporte" },
      { text: "🔍 Consultar Estado de Ticket", action: "consultar ticket" }
    ]
  },
  menuRentas: {
    key: "menuRentas",
    title: "Rentas Municipales",
    inlineButtons: true,
    prompt: `✔ Has seleccionado 💰 **Rentas Municipales**.\n\n¿Qué necesitas consultar?`,
    options: [
      { text: "🛠️ Servicios", action: "servicios" },
      { text: "📋 Requisitos", action: "requisitos" }
    ]
  },
  rentasServicios: {
    key: "rentasServicios",
    title: "Servicios - Rentas",
    inlineButtons: true,
    prompt: `✔ Has seleccionado 🛠️ **Servicios de Rentas**:\n\n¿Qué necesitas consultar?`,
    options: [
      { text: "🔍 Estado de cuenta", action: "estado de cuenta" },
      { text: "📂 Formatos Municipales", action: "formatos" },
      { text: "🎯 Beneficios Tributarios", action: "beneficios" },
      { text: "🏅 Programa Vecinos Puntuales", action: "vecinos puntuales" },
      { text: "↩️ Volver", action: "volver" }
    ]
  },
  rentasRequisitos: {
    key: "rentasRequisitos",
    title: "Requisitos - Rentas",
    inlineButtons: true,
    prompt: `✔ Has seleccionado 📋 **Requisitos de Rentas**:\n\n¿Qué trámite necesitas consultar?`,
    options: [
      { text: "📑 Constancia de no adeudo", action: "constancia no adeudo" },
      { text: "🔁 Transferencia de pago", action: "transferencia de pagos" },
      { text: "📜 Prescripción de pago", action: "prescripcion" },
      { text: "🏠 Inscribir / descargo de propiedad", action: "inscribir propiedad" },
      { text: "✏️ Rectificación de autovalúo", action: "rectificar autovaluo" },
      { text: "🏢 Independización de propiedad", action: "independizacion" },
      { text: "↩️ Volver", action: "volver" }
    ]
  },
  menuRegistroCivil: {
    key: "menuRegistroCivil",
    title: "Registro Civil",
    inlineButtons: true,
    prompt: "✔ Has seleccionado 📜 **Registro Civil**.\n\nElige el trámite que necesitas consultar:",
    options: [
      { text: "💍 Matrimonio Civil", action: "matrimonio civil" },
      { text: "💔 Separación Convencional", action: "separacion convencional" },
      { text: "📄 Divorcio Ulterior", action: "divorcio ulterior" },
      { text: "📜 Dispensa de Edictos", action: "dispensa edictos" },
      { text: "📢 Exhibición de Edictos", action: "exhibicion edictos" },
      { text: "🗓️ Reprogramación de Boda", action: "reprogramacion" },
      { text: "↩️ Menú Principal", action: "volver" }
    ]
  },
  menuLimpieza: {
    key: "menuLimpieza",
    title: "Limpieza Pública",
    inlineButtons: true,
    prompt: "✔ Has seleccionado 🧹 **Limpieza Pública**.\n\nElige el servicio ambiental que necesitas:",
    options: [
      { text: "♻️ Programa Recicla", action: "programa recicla" },
      { text: "🏗️ Recojo de Desmontes", action: "recojo de desmontes" },
      { text: "🌱 Vivero Municipal", action: "vivero municipal" },
      { text: "🍂 Venta de Compost", action: "venta de compost" },
      { text: "🛠️ Otros Servicios", action: "otros servicios" },
      { text: "🔍 Consultar Ticket", action: "consultar ticket" },
      { text: "↩️ Menú Principal", action: "volver" }
    ]
  },
  limpiezaRecicla: {
    key: "limpiezaRecicla",
    title: "Programa Recicla",
    inlineButtons: true,
    prompt: `✔ Has seleccionado ♻️ **Programa Recicla**.\n\n¿Qué necesitas consultar o gestionar?`,
    options: [
      { text: "🔵 Residuos Reciclables", action: "residuos reciclables" },
      { text: "🟢 Residuos Orgánicos", action: "residuos organicos" },
      { text: "🌳 Ecoparque Yachay Mayu", action: "ecoparque" },
      { text: "↩️ Volver", action: "volver" }
    ]
  },
  limpiezaOtrosServicios: {
    key: "limpiezaOtrosServicios",
    title: "Otros Servicios",
    inlineButtons: true,
    prompt: "✔ Has seleccionado 🛠️ **Otros Servicios**.\n\nElige el servicio que requieres:",
    options: [
      { text: "✂️ Corte de grass", action: "corte de grass" },
      { text: "🌿 Mantenimiento de jardines", action: "mantenimiento de jardines" },
      { text: "🌱 Siembra de especies herbáceas", action: "siembra de especies herbaceas" },
      { text: "🌲 Poda de árboles en jardines frontales", action: "poda de arboles" },
      { text: "🪵 Venta de troncos y ramas", action: "venta de troncos y ramas" },
      { text: "🚿 Baldeo, limpieza y desinfección", action: "baldeo limpieza y desinfeccion" },
      { text: "🏠 Limpieza de techos y eliminación de trastos", action: "limpieza de techos" },
      { text: "↩️ Volver", action: "volver" }
    ]
  },
  menuFiscalizacion: {
    key: "menuFiscalizacion",
    title: "Fiscalización y Multas",
    inlineButtons: true,
    prompt: "✔ Has seleccionado ⚖️ **Fiscalización y Multas**.\n\nElige la opción que necesitas:",
    options: [
      { text: "💳 Pago y Fraccionamiento de Multas", action: "multa" },
      { text: "⚖️ Recursos de Reconsideración / Apelación", action: "reconsideracion" },
      { text: "⏳ Prescripción de Sanciones y Multas", action: "prescripcion de sanciones" },
      { text: "↩️ Menú Principal", action: "volver" }
    ]
  },
  menuTransporte: {
    key: "menuTransporte",
    title: "Transporte y Vialidad",
    inlineButtons: true,
    prompt: "✔ Has seleccionado 🚍 **Transporte y Vialidad**.\n\nElige el trámite vehicular que requieres:",
    options: [
      { text: "🚕 Permiso de Operación (Taxi)", action: "permiso de operacion" },
      { text: "🔄 Renovación del Permiso", action: "renovacion permiso" },
      { text: "🚗 Inclusión / Sustitución de Vehículo", action: "inclusion vehicular" },
      { text: "➖ Baja / Retiro de Vehículo", action: "baja vehicular" },
      { text: "🆔 Renovación / Duplicado Credencial", action: "credencial" },
      { text: "📄 Duplicado de Permiso", action: "duplicado permiso" },
      { text: "🚧 Reductores de Velocidad", action: "reductores" },
      { text: "🏠 Caseta de Vigilancia / Pluma", action: "caseta vigilancia" },
      { text: "↩️ Menú Principal", action: "volver" }
    ]
  }
};
