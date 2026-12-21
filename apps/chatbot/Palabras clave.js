// ================= PALABRAS CLAVE Y RESPUESTAS DEL CHAT =================
// Aquí se enseña al asistente: agrega frases tal como las escribe un vecino. No hace falta repetirlas con y sin
// tilde, en plural ni con faltas de ortografía: "Cerebro.js" ya las reconoce.
//   tramites     → abren un trámite del menú
//   areas        → abren el menú de un área
//   informacion  → preguntas municipales que se contestan con un texto
//   charla       → conversación que no es un trámite
(function (raiz, crear) {
  if (typeof module === "object" && module.exports) module.exports = crear();
  else raiz.chatConocimiento = crear();
})(typeof self !== "undefined" ? self : this, function () {
  // Datos de contacto que usan las respuestas: se cambian solo aquí
  const contacto = {
    central: "(01) 719-7100",
    serenazgo: "(01) 719-7900",
    whatsappSerenazgo: "924 974 084",
    direccion: "Av. Primero de Mayo N° 898, Carmen de la Legua - Reynoso, Callao",
    horario: "Lunes a Viernes de 8:00 a.m. a 5:00 p.m.",
    web: "https://www.municarmendelalegua.gob.pe"
  };

  // ===================== TRÁMITES =====================
  // id = nombre del texto en "Muestra opciones.js"; ruta = menús por los que se llega
  const tramites = [
    {
      id: "rentasEstadoCuenta", nombre: "Estado de cuenta", ruta: ["menuRentas", "rentasServicios", "rentasEstadoCuenta"],
      intro: "Claro, veamos cuánto tienes pendiente. 💰",
      palabras: [
        "estado de cuenta", "consultar deuda", "ver deuda", "mis pagos", "impuesto predial", "arbitrios", "tributos",
        "pagar impuestos", "deuda municipal", "cuenta pendiente", "deua", "deudas", "deuda", "debo", "cuanto debo",
        "saber mi deuda", "tengo deuda", "cuanto le debo", "ver mis deudas", "pagar predial", "consultar arbitrios",
        "revisar deuda", "verificar deuda", "pagar mi impuesto", "arbitrio", "predial municipalidad", "impuesto casa",
        "pagar casa", "cuanto debo pagar", "mis arbitrios", "deuda tributaria", "consulta predial", "consulta deudas",
        "estado tributario", "verificar arbitrios", "calcular deuda", "saldo pendiente", "recibo predial",
        "recibo arbitrios", "ayuda con mis deudas", "asesoria de deudas", "ver si debo impuestos",
        "consultar mis arbitrios", "averiguar deuda", "deuda de autovaluo", "deuda de predios",
        "mis tributos pendientes", "consultar predial con dni", "revisar estado de cuenta", "estado de deuda",
        "saber cuanto debo de arbitrios", "saber cuanto debo de predial", "consulta de cuenta corriente", "impuesto",
        "impuestos", "predial", "tributo", "cuanto tengo que pagar", "cuanto me falta pagar", "pagar autovaluo",
        "me llego un recibo", "me llego una carta de cobranza", "cobranza coactiva", "estoy debiendo", "saber si debo",
        "estoy atrasado en mis pagos", "soy moroso", "pagar mi deuda", "ponerme al dia", "ver cuanto debo",
        "cuanto debo en la municipalidad", "quiero saber si tengo deuda", "revisar si tengo deudas",
        "consultar mi deuda", "deuda predial", "deuda de arbitrios", "mi estado de cuenta", "sacar mi estado de cuenta",
        "estado de cuenta en pdf", "descargar mi estado de cuenta", "cuanto es mi predial", "cuanto es mi arbitrio",
        "cuanto sale mi predial", "cuanto me toca pagar", "quiero pagar mis tributos", "quiero pagar mi impuesto",
        "quiero pagar arbitrios", "pagar mis arbitrios", "recibo de arbitrios", "no me llego mi recibo",
        "no me llego la cuponera", "cuponera", "cuponera de pago", "cartilla de pago", "me estan cobrando",
        "me quieren embargar", "embargo por deuda", "notificacion de deuda", "orden de pago", "deuda del año pasado",
        "deuda de mi mama", "deuda de mis padres", "impuesto a la propiedad", "impuesto municipal",
        "serenazgo y limpieza en mi recibo", "debo varios años", "tengo pagos pendientes"
      ]
    },
    {
      id: "rentasConstanciaNoDeuda", nombre: "Constancia de no adeudo", ruta: ["menuRentas", "rentasRequisitos", "rentasConstanciaNoDeuda"],
      palabras: [
        "constancia no adeudo", "constancia de no adeudo", "no adeudo", "no deuda", "constancia no deuda",
        "certificado no adeudo", "constancia deuda cero", "demostrar que no debo", "libre de deuda", "sin deuda",
        "acreditar que no debo", "certificar que no debo", "no tengo deuda", "certificado de no adeudo", "pague todo",
        "certificado tributario de no adeudo", "carta de no adeudo", "tramitar constancia no adeudo",
        "requisitos constancia no adeudo", "sacar constancia de no adeudo", "documento de no adeudo",
        "papel de no adeudo", "certificado de estar al dia", "constancia de no deber tributos",
        "acreditacion de no adeudo", "papel que diga que no debo", "constancia de que no debo",
        "constancia de estar al dia", "constancia de pago al dia", "certificado de que no debo",
        "constancia para vender mi casa", "constancia para la notaria", "constancia tributaria",
        "documento que diga que no debo", "no debo nada y quiero constancia", "quiero acreditar que pague todo",
        "solvencia tributaria", "paz y salvo", "certificado de que no tengo deudas", "certificado de no tener deudas",
        "constancia de que no tengo deudas"
      ]
    },
    {
      id: "rentasBeneficios", nombre: "Beneficios tributarios", ruta: ["menuRentas", "rentasServicios", "rentasBeneficios"],
      intro: "Hay descuentos que podrían aplicarte. 🎯",
      palabras: [
        "beneficios", "beneficio", "beneficios tributarios", "beneficio tributario", "descuentos tributarios",
        "rebaja impuestos", "pensionista", "adulto mayor", "descuento predial", "descuento adulto mayor",
        "beneficio pensionista", "rebaja tributos", "campaña tributaria", "descuento municipalidad", "soy pensionista",
        "tengo mas de 60", "mayor de edad beneficio", "rebaja de impuestos", "descuento impuesto", "exoneracion predial",
        "pensionistas", "jubilado", "jubilados", "anciano", "ancianos", "tercera edad", "deduccion 50 uit",
        "descuento arbitrios 50", "exoneracion arbitrios", "amnistia tributaria", "beneficio jubilacion", "amnistia",
        "rebajas municipales", "beneficios para adultos mayores", "descuento para jubilados",
        "beneficios de pago tributario", "condonacion tributaria", "campaña de descuento predial", "hay descuentos",
        "hay alguna amnistia", "mi papa es pensionista", "descuento por ser mayor", "rebaja", "descuento", "descuentos",
        "onp", "cesante", "descuento por pensionista", "descuento por jubilado", "soy de la tercera edad",
        "soy adulto mayor", "tengo 60 años", "tengo 65 años", "tengo 70 años", "mi mama es pensionista",
        "mi abuelita es pensionista", "mi abuelo es jubilado", "pagar menos predial", "pagar menos impuestos",
        "pago menos si soy jubilado", "deduccion de 50 uit", "inafecto al predial", "exonerado de pagar",
        "exonerarme del pago", "amnistia de arbitrios", "campaña de descuento", "rebaja de arbitrios",
        "descuento por pronto pago", "soy viuda pensionista", "beneficio para adulto mayor"
      ]
    },
    {
      id: "rentasFormatos", nombre: "Formatos HR y PU", ruta: ["menuRentas", "rentasServicios", "rentasFormatos"],
      palabras: [
        "formatos", "formato", "formatos municipales", "hr", "pu", "formulario predial", "formatos predio",
        "descargar hr", "descargar pu", "formularios", "formato hr", "formato pu", "hoja resumen", "predio urbano",
        "descargar formulario", "formulario municipalidad", "formato descarga", "bajar formulario",
        "donde descargo formulario", "formulario gratuito", "formatos tributarios", "descarga hr", "descarga pu",
        "plantilla hr", "plantilla pu", "formularios de autovaluo", "formatos de declaracion jurada",
        "hojas resumen hr pu", "descargar formato tributario", "bajar formato hr", "bajar formato pu",
        "formatos de predios", "donde bajo el formulario", "llenar hr", "llenar pu", "declaracion jurada",
        "formulario hr", "formulario pu", "hoja de resumen", "formato de declaracion jurada", "formato de autovaluo",
        "bajar hr", "bajar pu", "imprimir hr y pu", "formulario de rentas", "planilla hr", "donde consigo el hr",
        "hojas del autovaluo", "hoja de autovaluo", "descargar las hojas del autovaluo", "bajar el hr y pu"
      ]
    },
    {
      id: "rentasVecinosPuntuales", nombre: "Vecinos Puntuales", ruta: ["menuRentas", "rentasServicios", "rentasVecinosPuntuales"],
      palabras: [
        "vecinos puntuales", "vecino puntual", "programa vecinos puntuales", "programa vecino puntual",
        "beneficio puntual", "programa puntual", "pago puntual", "beneficio por pago puntual", "pague a tiempo",
        "pague puntual", "buen pagador", "premio puntualidad", "tarjeta vecino puntual", "sorteo vecinos puntuales",
        "descuentos vecino puntual", "puntualidad tributaria", "premios por pagar puntual", "club vecino puntual",
        "afiliarme a vecino puntual", "beneficios del buen pagador", "incentivos pago puntual", "premio por pagar",
        "soy vecino puntual", "beneficios vecino puntual", "premios vecino puntual", "sorteo por pagar puntual",
        "tarjeta de vecino puntual", "siempre pago a tiempo", "siempre pago puntual", "que gano por pagar puntual",
        "descuento en tiendas por ser puntual"
      ]
    },
    {
      id: "rentasTransferenciaPagos", nombre: "Transferencia de pagos", ruta: ["menuRentas", "rentasRequisitos", "rentasTransferenciaPagos"],
      intro: "No te preocupes, eso se puede corregir. 🔁",
      palabras: [
        "transferencia de pagos", "transferencia de pago", "transferencia pagos", "transferencia pago",
        "transferir pago", "mover pago", "compensacion pago", "cambiar pago", "compensar pago", "trasladar pago",
        "compensacion de pago", "aplicar pago", "reubicar pago", "mi pago no se aplico", "pago mal aplicado",
        "traslado de tributos", "error al pagar", "pago a otra cuenta", "reasignar pago", "corregir pago de impuesto",
        "voucher mal digitado", "transferir recibo pagado", "pasar pago a otro codigo", "traslado de saldo tributario",
        "compensar deuda con pago anterior", "pague dos veces", "pague de mas", "pague mal", "me equivoque al pagar",
        "pague a otro codigo", "hice un pago equivocado", "pague doble", "pago doble", "pague dos veces el predial",
        "pague la deuda de otra persona", "pague con otro codigo", "deposite a otra cuenta", "mi pago no aparece",
        "mi pago no figura", "no sale mi pago", "pague y sigue saliendo deuda", "pague y me sigue apareciendo",
        "compensar lo que pague", "pasar mi pago a otro año", "pago en exceso", "saldo a favor",
        "mi pago se fue a otro predio", "el pago salio a nombre de otro", "mi pago se fue a otro codigo",
        "deposite a otro contribuyente", "deposite por equivocacion", "pague a otro contribuyente"
      ]
    },
    {
      id: "rentasPrescripcion", nombre: "Prescripción de deuda", ruta: ["menuRentas", "rentasRequisitos", "rentasPrescripcion"],
      palabras: [
        "prescripcion", "prescripcion de pago", "prescribir deuda", "borrar deuda", "eliminar deuda antigua",
        "deuda antigua", "deuda prescrita", "quitar deuda antigua", "deuda muy vieja", "deuda de años",
        "prescripcion de deuda", "ya prescribio", "puede prescribir", "anular deuda antigua", "prescribir predial",
        "prescribir arbitrios", "deuda vencida mas de 4 años", "caducidad de tributos", "prescribir impuesto predial",
        "solicitud de prescripcion tributaria", "extinguir deuda antigua", "borrar predial de hace años",
        "deuda de hace muchos años", "mi deuda ya caduco", "deuda caducada", "deuda de mas de 4 años",
        "deuda de mas de 5 años", "deuda de hace 10 años", "deuda muy antigua", "que se borre mi deuda",
        "quitar mi deuda vieja", "anular mi deuda antigua", "ya paso el tiempo para cobrarme", "ya no me pueden cobrar",
        "prescripcion tributaria", "prescripcion de arbitrios", "prescripcion de predial", "borrar deuda antigua",
        "se puede borrar mi deuda"
      ]
    },
    {
      id: "rentasInscribirPropiedad", nombre: "Inscribir o dar de baja una propiedad", ruta: ["menuRentas", "rentasRequisitos", "rentasInscribirPropiedad"],
      palabras: [
        "inscribir propiedad", "inscribir / descargo de propiedad", "descargo de propiedad", "registrar propiedad",
        "nuevo predio", "cambiar propietario", "transferencia propiedad", "transferir propiedad", "compre casa",
        "compre terreno", "adquiri predio", "declarar predio", "propiedad nueva", "tengo propiedad nueva",
        "cambio de propietario", "herencia predio", "me heredaron predio", "compra venta predio", "inscribir inmueble",
        "alta de predio", "baja de predio", "registro predial nuevo", "declarar compra de casa", "vendi mi casa",
        "vendi mi terreno", "descargo por venta de inmueble", "registrar nuevo dueño de casa",
        "dar de alta inmueble en municipalidad", "declaracion de adquisicion de predio", "compre un departamento",
        "compre una casa", "acabo de comprar una casa", "vendi mi departamento", "herede una casa",
        "poner la casa a mi nombre", "cambiar de dueño", "inscribir mi casa", "registrar mi casa",
        "sigo saliendo como dueño", "compre un terreno", "compre un lote", "compre un local",
        "vendi mi casa y sigo figurando", "vendi un terreno", "me dejaron una casa de herencia", "heredar casa",
        "herencia de una casa", "herencia de mis padres", "inscribir mi terreno", "inscribir mi departamento",
        "registrar mi departamento", "declarar mi casa", "declarar mi propiedad", "soy nuevo propietario",
        "soy el nuevo dueño", "cambiar el nombre del dueño", "cambiar titular del predio", "cambio de titular",
        "poner el predio a mi nombre", "la casa sigue a nombre de mi papa", "la casa esta a nombre de mi abuelo",
        "descargo de mi casa", "dar de baja mi casa", "anticipo de herencia", "donacion de casa", "sucesion intestada",
        "ponerlo a mi nombre", "ponerla a mi nombre", "poner a mi nombre"
      ]
    },
    {
      id: "rentasRectificacionAutovaluo", nombre: "Rectificación de autovalúo", ruta: ["menuRentas", "rentasRequisitos", "rentasRectificacionAutovaluo"],
      palabras: [
        "rectificar autovaluo", "rectificacion autovaluo", "rectificacion de autovaluo", "cambiar autovaluo",
        "error predio", "corregir predio", "autovaluo incorrecto", "dato incorrecto predio", "corregir autovaluo",
        "mi predio esta mal", "area incorrecta predio", "metros mal declarados", "datos equivocados predio",
        "corregir metraje", "modificar autovaluo", "rectificar declaracion jurada", "rectificar datos de mi casa",
        "error en metros cuadrados", "corregir valor de autovaluo", "modificar declaracion de predio",
        "ajuste de autovaluo", "autovaluo", "autovaluo mal", "me cobran de mas por mi casa", "mis datos estan mal",
        "el area de mi casa esta mal", "corregir mi autovaluo", "corregir datos de mi predio",
        "corregir el area de mi casa", "mi casa figura mas grande", "mi casa figura con mas pisos",
        "figura mal mi predio", "figuran mal los metros", "metros cuadrados equivocados",
        "esta mal mi nombre en el autovaluo", "error en mi autovaluo", "error en mi predial", "me cobran por mas metros",
        "rectificar mi declaracion", "rectificar area del terreno", "actualizar datos del predio",
        "construi un piso mas y quiero declararlo"
      ]
    },
    {
      id: "rentasIndependizacion", nombre: "Independización de propiedad", ruta: ["menuRentas", "rentasRequisitos", "rentasIndependizacion"],
      palabras: [
        "independizacion", "independizacion de propiedad", "independizar", "dividir propiedad", "separar predio",
        "separar propiedad", "dividir terreno", "subdividir", "separar departamento", "independizar departamento",
        "partir terreno", "subdivisión predio", "subdividir terreno", "desmembracion de predio", "independizar lote",
        "lote independizado", "independizacion de pisos", "separar casas en un mismo terreno", "partición de inmueble",
        "tramite para independizar departamento", "separar mi casa en pisos", "dividir mi casa",
        "dividir la casa entre hermanos", "independizar mi casa", "independizar mi piso", "independizar segundo piso",
        "independizar un departamento", "independizar por pisos", "separar los pisos de mi casa", "dividir mi terreno",
        "dividir el lote", "subdividir mi casa", "partir mi casa", "cada piso con su propio predio",
        "dos familias en una casa quieren independizar", "numeracion independiente"
      ]
    },
    {
      id: "rcMatrimonioCivil", nombre: "Matrimonio civil", ruta: ["menuRegistroCivil", "rcMatrimonioCivil"],
      intro: "¡Qué linda noticia, felicidades! 💍 Aquí tienes todo:",
      palabras: [
        "matrimonio", "casarme", "boda", "casamiento", "matrimonio civil", "requisitos matrimonio", "novios",
        "contraer matrimonio", "fecha matrimonio", "quiero casarme", "tramitar matrimonio", "union civil",
        "ceremonia civil", "casarse en municipalidad", "cuanto cuesta casarme", "requisitos para boda", "casorio",
        "boda civil", "apertura de pliego matrimonial", "boda municipal", "precio de matrimonio", "testigos para boda",
        "sacar fecha para matrimonio", "requisitos novios civil", "tramite de boda civil", "ceremonia de casamiento",
        "pliego matrimonial requisitos", "casarme por lo civil", "precio matrimonio civil", "casar", "casarnos",
        "casarse", "me caso", "nos casamos", "nupcias", "quiero contraer matrimonio", "casarme por civil",
        "me voy a casar", "quiero casarme con mi novia", "quiero casarme con mi novio", "casarme con un extranjero",
        "casarme con una extranjera", "soy viudo y quiero casarme", "soy divorciado y quiero casarme",
        "cuanto cuesta casarse", "precio de boda civil", "separar fecha para casarme", "que dias casan", "donde me caso",
        "boda en la municipalidad", "boda a domicilio", "casamiento a domicilio", "examen medico para casarme",
        "testigos para casarme", "pliego matrimonial", "requisitos para casarme", "vamos a casarnos", "mi hija se casa",
        "mi hijo se casa"
      ]
    },
    {
      id: "rcDivorcioUlterior", nombre: "Divorcio ulterior", ruta: ["menuRegistroCivil", "rcDivorcioUlterior"],
      intro: "Entiendo, no siempre es un momento fácil. Te explico con calma:",
      palabras: [
        "divorcio", "divorciarme", "terminar matrimonio", "anular matrimonio", "divorcio municipal", "divorcio ulterior",
        "disolver matrimonio", "divorcio rapido", "quiero divorciarme", "separarme de mi esposo",
        "separarme de mi esposa", "como me divorcio", "fin del matrimonio", "disolucion matrimonial",
        "tramitar divorcio", "costo divorcio municipal", "requisitos para divorcio", "segunda etapa de divorcio",
        "divorcio por mutuo acuerdo definitivo", "disolver vinculo matrimonial", "acta de divorcio municipal",
        "disolucion conyugal", "divorciar", "divorciarnos", "divorciarse", "ya no quiero estar casado",
        "quiero el divorcio", "pedir el divorcio", "divorcio por mutuo acuerdo", "divorcio de mutuo acuerdo",
        "divorcio definitivo", "ya pasaron dos meses de la separacion", "ya tengo la resolucion de separacion",
        "disolver mi matrimonio", "cuanto cuesta divorciarse", "requisitos de divorcio", "divorciarme de mi esposo",
        "divorciarme de mi esposa", "segunda parte del divorcio"
      ]
    },
    {
      id: "rcSeparacionConvencional", nombre: "Separación convencional", ruta: ["menuRegistroCivil", "rcSeparacionConvencional"],
      intro: "Entiendo, no siempre es un momento fácil. Te explico con calma:",
      palabras: [
        "separacion", "separacion convencional", "separarme legal", "acuerdo separacion", "separacion de hecho",
        "separarme", "tramitar separacion", "quiero separarme", "separación legal", "separarme de pareja",
        "separacion de mutuo acuerdo", "requisitos de separacion", "primera etapa de divorcio", "separacion conyugal",
        "acuerdo de separacion municipal", "solicitud de separacion convencional", "separarnos", "nos queremos separar",
        "me quiero separar", "separar de mi pareja", "quiero separarme de mi esposo", "quiero separarme de mi esposa",
        "separarme de mi marido", "separarme de mi mujer", "los dos queremos separarnos", "separacion de esposos",
        "iniciar la separacion", "empezar el divorcio", "primer paso para divorciarme", "primera parte del divorcio",
        "cuanto cuesta separarse", "separacion de cuerpos", "separarnos de mutuo acuerdo", "separar de mutuo acuerdo",
        "ya no queremos seguir juntos", "no queremos seguir juntos"
      ]
    },
    {
      id: "rcDispensaEdictos", nombre: "Dispensa de edictos", ruta: ["menuRegistroCivil", "rcDispensaEdictos"],
      palabras: [
        "dispensa edictos", "dispensa de edictos", "publicacion matrimonio", "publicar edicto", "evitar publicacion",
        "exoneracion edictos", "edicto matrimonial", "dispensa publicacion", "no publicar edicto", "saltarme edictos",
        "omitir edictos", "exonerar edicto matrimonial", "dispensa de publicacion matrimonial", "evitar edicto de boda",
        "tramite dispensa edicto", "no quiero que publiquen mi matrimonio", "edicto", "edictos", "dispensa",
        "dispensa del edicto", "dispensa matrimonial", "casarme sin publicar edicto", "casarme rapido sin edicto",
        "no quiero esperar el edicto", "saltar el edicto", "exonerarme del edicto",
        "evitar la publicacion del matrimonio", "no quiero publicar edictos", "no quiero publicar los edictos"
      ]
    },
    {
      id: "rcExhibicionEdictos", nombre: "Exhibición de edictos", ruta: ["menuRegistroCivil", "rcExhibicionEdictos"],
      palabras: [
        "exhibicion edictos", "exhibicion de edictos", "edicto de otro municipio", "presentar edicto", "edicto externo",
        "publicar edicto de otro distrito", "exhibir edicto", "publicar edicto de otra municipalidad",
        "cartel matrimonial de otro distrito", "edicto de lima en carmen de la legua", "presentacion de edicto foraneo",
        "exhibir mi edicto", "exhibir edicto de otra municipalidad", "traigo un edicto de otra municipalidad",
        "pegar edicto de otro distrito", "colgar mi edicto", "me caso en otro distrito y necesito exhibir edicto",
        "publicar aqui el edicto de otro distrito", "donde exhiben los edictos", "exhiben edictos",
        "edicto de otra municipalidad", "pegar un edicto", "que peguen mi edicto"
      ]
    },
    {
      id: "rcReprogramacion", nombre: "Reprogramación de matrimonio", ruta: ["menuRegistroCivil", "rcReprogramacion"],
      intro: "Sin problema, la fecha se puede cambiar. 🗓️",
      palabras: [
        "reprogramacion", "reprogramacion de boda", "reprogramacion de matrimonio", "reprogramar matrimonio",
        "cambiar fecha matrimonio", "cambiar fecha boda", "posponer matrimonio", "nueva fecha matrimonio",
        "reagendar boda", "modificar fecha boda", "aplazar matrimonio", "mover fecha boda", "cambiar dia boda",
        "reprogramar boda", "postergar matrimonio", "cambiar hora de matrimonio", "reprogramacion de matrimonio civil",
        "aplazar ceremonia civil", "cambiar la fecha de mi boda", "cambiar la fecha", "cambiar de fecha",
        "no podemos casarnos ese dia", "mover el dia del matrimonio", "cambiar la hora de mi boda",
        "cambiar la hora del matrimonio", "cambiar fecha de mi matrimonio", "postergar mi boda", "postergar la boda",
        "aplazar mi boda", "adelantar mi boda", "adelantar el matrimonio", "correr la fecha de la boda",
        "otra fecha para mi matrimonio", "no puedo casarme ese dia", "suspender mi boda"
      ]
    },
    {
      id: "limpiezaReciclaReciclables", nombre: "Residuos reciclables", ruta: ["menuLimpieza", "limpiezaRecicla", "limpiezaReciclaReciclables"],
      palabras: [
        "residuos reciclables", "reciclables", "plastico", "carton", "vidrio", "metales", "botellas", "latas",
        "aluminio", "periodico", "cartones", "reciclar plastico", "separar residuos", "clasificar basura",
        "botellas de plastico", "materiales reciclables", "reciclaje inorganico", "botellas pet", "reciclaje de carton",
        "latas de conserva reciclaje", "chatarra reciclable", "papeles y periodicos reciclaje", "recojan mi reciclaje",
        "camion de reciclaje", "cuando pasa el reciclaje", "a que hora pasa el reciclador",
        "tengo botellas para reciclar", "tengo cartones para reciclar", "reciclar papel", "papel y carton",
        "botellas de vidrio", "botellas vacias", "tapitas de plastico", "cajas de carton", "carton para reciclar",
        "plastico para reciclar", "vidrio para reciclar", "recoger mi reciclaje", "recojan mis botellas",
        "recojan mis cartones", "entregar reciclables", "que puedo reciclar", "que se recicla", "dejar mis reciclables",
        "reciclador", "recicladores", "bolsa de reciclaje", "periodicos viejos", "chatarra", "fierro viejo"
      ]
    },
    {
      id: "limpiezaReciclaOrganicos", nombre: "Residuos orgánicos", ruta: ["menuLimpieza", "limpiezaRecicla", "limpiezaReciclaOrganicos"],
      palabras: [
        "residuos organicos", "organicos", "basura organica", "restos de comida", "cascaras", "residuos de cocina",
        "sobras comida", "desperdicios organicos", "restos frutas", "cascara fruta", "verduras podridas",
        "comida podrida", "residuos vegetales", "compostaje", "desechos de verdura", "sobras vegetales",
        "residuos de mercado organicos", "cascaras de huevo y fruta", "cascaras de fruta", "restos de verduras",
        "restos de cocina", "residuos de comida", "sobras de comida", "cascaras de papa", "cascaras de verdura",
        "desperdicios de cocina", "residuos organicos de mi casa", "basura de comida", "entregar organicos",
        "recojan mis organicos", "restos de cafe", "cascara de huevo"
      ]
    },
    {
      id: "limpiezaRecicla", nombre: "Programa Recicla", ruta: ["menuLimpieza", "limpiezaRecicla"],
      palabras: [
        "programa recicla", "recicla", "reciclaje", "inscripcion recicla", "inscripcion al programa",
        "inscribirme recicla", "quiero inscribirme recicla", "unirme al programa", "quiero reciclar", "como me inscribo",
        "inscribir reciclaje", "registro recicla", "afiliarme a recicla", "participar en reciclaje",
        "registrarme en programa recicla", "programa de reciclaje municipal unirse", "quiero ser vecino reciclador",
        "inscripcion reciclaje carmen de la legua", "reciclar", "reciclo", "inscribirme en recicla",
        "inscribirme para reciclar", "quiero participar en recicla", "quiero sumarme al reciclaje", "como reciclo",
        "como puedo reciclar", "donde reciclo", "programa de reciclaje", "segregacion en la fuente",
        "separar la basura en casa", "ser parte de recicla"
      ]
    },
    {
      id: "limpiezaEcoparque", nombre: "Ecoparque Yachay Mayu", ruta: ["menuLimpieza", "limpiezaRecicla", "limpiezaEcoparque"],
      palabras: [
        "ecoparque", "punto limpio", "yachay mayu", "visitar ecoparque", "visita ecoparque", "horario ecoparque",
        "precio ecoparque", "cuanto cuesta ecoparque", "donde esta ecoparque", "parque ecologico", "conocer ecoparque",
        "entrada a yachay mayu", "visita guiada ecoparque", "direccion ecoparque", "costo entrada ecoparque",
        "ecoparque municipal", "eco parque", "entrada al ecoparque", "visitar el ecoparque", "ir al ecoparque",
        "quiero conocer el ecoparque", "paseo al ecoparque", "visita escolar al ecoparque",
        "llevar a mis alumnos al ecoparque", "entrada del ecoparque", "precio del ecoparque", "horario del ecoparque",
        "yachay mayu horario", "donde queda el ecoparque", "parque ecologico municipal"
      ]
    },
    {
      id: "limpiezaOtrosServicios", nombre: "Otros servicios de limpieza", ruta: ["menuLimpieza", "limpiezaOtrosServicios"],
      palabras: [
        "otros servicios", "otros servicios ambientales", "servicios ambientales", "otros servicios de limpieza",
        "servicios de parques y jardines", "otros tramites de limpieza", "que otros servicios de limpieza hay",
        "otros servicios de areas verdes", "servicios de jardineria y limpieza", "lista de servicios de limpieza"
      ]
    },
    {
      id: "limpiezaCorteGrass", nombre: "Corte de grass", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaCorteGrass"],
      palabras: [
        "corte de grass", "cortar grass", "cortar cesped", "corte cesped", "grass", "grass alto", "cesped alto",
        "pasto alto", "pasto crecio", "grass municipal", "pasto largo", "hierba alta", "desmalezar", "maleza crecida",
        "podar cesped", "servicio de corte de grass", "cortar el pasto", "desbrozar maleza", "cesped", "pasto", "maleza",
        "hierba", "el pasto esta alto", "corten el pasto", "cortar el grass", "corten el grass", "cortar el cesped",
        "corten el cesped", "cortar pasto", "podar el grass", "podar el pasto", "el grass esta crecido",
        "el grass esta alto", "el pasto esta crecido", "pasto crecido", "grass crecido", "hierba crecida", "mala hierba",
        "cortar la maleza", "cortar la hierba", "esta lleno de maleza", "cortar el grass del parque",
        "cortar el grass de la berma"
      ]
    },
    {
      id: "limpiezaMantenimientoJardines", nombre: "Mantenimiento de jardines", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaMantenimientoJardines"],
      palabras: [
        "mantenimiento jardines", "limpiar jardin", "arreglo jardin", "jardin", "jardines", "areas verdes",
        "arreglar area verde", "cuidado jardines", "mantener jardines", "limpiar area verde", "embellecer jardin",
        "servicio de jardineria", "cuidado de plantas de la berma", "mantenimiento de areas verdes", "berma descuidada",
        "jardinero", "parque descuidado", "arreglar mi jardin", "arreglar el jardin", "mantenimiento de mi jardin",
        "mantenimiento del jardin", "mantenimiento de parques", "jardin descuidado", "jardin seco",
        "las plantas del parque se estan secando", "regar el parque", "regar las areas verdes", "riego de areas verdes",
        "necesito un jardinero", "parque abandonado", "arreglen el parque", "cuidar el parque", "berma abandonada",
        "deshierbe", "nadie riega las plantas del jardin", "nadie riega el jardin", "regar las plantas del jardin",
        "riego del jardin"
      ]
    },
    {
      id: "limpiezaSiembraEspecies", nombre: "Siembra de plantas", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaSiembraEspecies"],
      palabras: [
        "siembra", "sembrar plantas", "plantar", "plantacion", "sembrar", "plantar arbol", "reforestar",
        "siembra de arboles", "quiero sembrar", "arbolizacion", "sembrado de flores", "reforestacion distrital",
        "plantar plantones", "donacion de arboles para sembrar", "pongan plantas en mi cuadra", "sembrar un arbol",
        "sembrar flores", "sembrar arboles", "plantar arboles", "plantar flores", "poner plantas en la berma",
        "poner arboles en mi calle", "que planten arboles", "que siembren plantas", "siembra de flores",
        "siembra de plantas", "falta areas verdes en mi cuadra", "quiero mas verde en mi calle",
        "campaña de arborizacion", "arborizacion", "siembren arbolitos", "sembrar arbolitos", "planten flores",
        "siembren plantas", "planten arbolitos"
      ]
    },
    {
      id: "limpiezaPodaArboles", nombre: "Poda de árboles", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaPodaArboles"],
      intro: "Vamos a registrar tu pedido de poda. 🌲",
      palabras: [
        "poda", "podar arbol", "corte de arbol", "podar", "cortar ramas", "rama caida", "arbol peligroso",
        "arbol crecido", "ramas peligrosas", "arbol obstruye", "descope de arbol", "tala de arbol",
        "cortar arbol grande", "ramas en cables electricos", "solicitar poda de arbol", "arbol a punto de caer",
        "poden el arbol", "cortar arbol", "corten el arbol", "arbol muy alto", "arbol tapa", "arbol se va a caer",
        "se cayo un arbol", "se cayo una rama", "ramas del arbol", "ramas chocan con los cables", "arbol seco", "arbol",
        "ramas", "poda de arbol", "poda de arboles", "podar un arbol", "podar mi arbol", "podar el arbol",
        "podar las ramas", "cortar las ramas", "cortar una rama", "cortar un arbol", "talar un arbol", "talar",
        "tumbar un arbol", "sacar un arbol", "retirar un arbol", "arbol caido", "arbol inclinado", "arbol muerto",
        "arbol enfermo", "arbol muy grande", "arbol tapa la luz", "arbol tapa mi ventana", "arbol malogra mi vereda",
        "raices del arbol", "ramas secas", "ramas muy largas", "ramas caidas", "ramas tapan el semaforo",
        "ramas chocan mi techo", "el arbol choca con mi casa", "el arbol se esta cayendo", "arbol a punto de caerse"
      ]
    },
    {
      id: "limpiezaVentaTroncos", nombre: "Venta de troncos y ramas", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaVentaTroncos"],
      palabras: [
        "troncos", "venta troncos", "comprar lena", "tronco", "venta de ramas", "madera municipal", "comprar troncos",
        "venta de madera de poda", "leña para hornos", "leña", "comprar madera", "comprar ramas", "vender troncos",
        "comprar tronco", "venden troncos", "venden leña", "quiero leña", "quiero comprar leña",
        "quiero comprar troncos", "leña para parrilla", "trozas de madera", "madera de arbol", "precio de la leña"
      ]
    },
    {
      id: "limpiezaBaldeo", nombre: "Baldeo y desinfección", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaBaldeo"],
      intro: "Registremos el pedido para tu calle. 🚿",
      palabras: [
        "baldeo", "desinfeccion", "limpiar calle", "desinfectar", "baldear", "lavar calle", "desinfeccion calle",
        "limpiar pista", "lavar pista", "limpieza calle", "baldeo de calle", "fumigar calle", "lavado de veredas",
        "camion cisterna baldeo", "desinfeccion de pasajes", "calle sucia", "vereda sucia", "huele mal la calle",
        "mal olor en la calle", "huele a orines", "orinan en mi puerta", "fumigar", "fumigacion", "limpien mi calle",
        "limpien la vereda", "baldear mi calle", "baldeo de mi calle", "baldeo de vereda", "baldeen la calle",
        "lavar la calle", "lavar la vereda", "lavar la pista", "laven la calle", "limpiar la calle", "limpiar la vereda",
        "limpiar el pasaje", "limpieza de calle", "limpieza de vereda", "desinfectar mi calle", "desinfectar la calle",
        "desinfeccion de calles", "la calle esta sucia", "la vereda esta sucia", "la pista esta sucia",
        "la calle apesta", "apesta mi calle", "huele horrible la calle", "olor a orines",
        "hacen sus necesidades en la calle", "excremento en la vereda", "caca de perro en la vereda",
        "manchas de grasa en la pista", "cisterna para lavar"
      ]
    },
    {
      id: "limpiezaTechos", nombre: "Limpieza de techos y trastos", ruta: ["menuLimpieza", "limpiezaOtrosServicios", "limpiezaTechos"],
      palabras: [
        "limpieza de techos", "limpieza de techos y eliminacion de trastos", "limpiar techo", "limpiar techos",
        "limpieza techo", "limpieza techos", "eliminar trastos", "botar cosas viejas", "techo", "techos", "trastos",
        "limpiar azotea", "trastos viejos", "chatarra techo", "cosas en el techo", "limpieza azotea",
        "campaña techo limpio", "recojo de trastos viejos", "botar muebles viejos", "despejar azotea", "cachivaches",
        "muebles viejos", "colchon viejo", "colchones", "sofa viejo", "cosas viejas", "recojan mis muebles",
        "botar un ropero", "botar una refrigeradora", "azotea", "limpiar mi techo", "limpiar mi azotea",
        "limpien mi techo", "limpieza de mi techo", "limpieza de azoteas", "limpieza de azotea", "cosas en mi techo",
        "tengo trastos en el techo", "botar trastos", "botar cachivaches", "botar un mueble", "botar muebles",
        "botar un colchon", "botar mi colchon", "botar un sofa", "botar mi refrigeradora", "botar electrodomesticos",
        "botar una lavadora", "recojo de muebles", "recojo de colchones", "recojo de cachivaches", "recojan un sofa",
        "recojan un colchon", "ropero viejo", "madera vieja", "objetos en desuso", "recojan cosas viejas",
        "sillon viejo", "refrigeradora vieja", "deshacerme de un sillon", "deshacerme de una refrigeradora",
        "deshacerme de muebles"
      ]
    },
    {
      id: "limpiezaDesmontes", nombre: "Recojo de desmonte", ruta: ["menuLimpieza", "limpiezaDesmontes"],
      intro: "Vamos a registrar el recojo. 🚛",
      palabras: [
        "desmonte", "desmontes", "escombros", "botar desmonte", "recojo desmonte", "retirar escombros",
        "recoger desmonte", "material demolicion", "cascotes", "residuos construccion", "tierra desmonte",
        "basura de obra", "restos obra", "material de construccion", "retirar material", "sacar escombros",
        "camion de desmonte", "solicitar recojo de desmonte", "servicio de volquete desmonte",
        "recojo de escombros de construccion", "llevarse desmonte de mi casa", "ladrillos", "recojan desmonte",
        "dejaron desmonte", "desmonte en la calle", "tierra acumulada", "sobras de construccion",
        "restos de construccion", "recojo de desmonte", "recojo de desmontes", "recojo de escombros",
        "recojo de ladrillos", "recojan los escombros", "recojan el desmonte", "retirar desmonte", "retiro de desmonte",
        "sacar desmonte", "sacar el desmonte", "botar escombros", "botar ladrillos", "botar tierra", "hay desmonte",
        "hay escombros", "tengo desmonte", "tengo escombros", "restos de obra", "ladrillos rotos", "sacos de desmonte",
        "sacos de tierra", "bolsas de cemento", "cemento endurecido", "volquete", "camion para desmonte",
        "demoli una pared", "rompi una pared", "remodele y tengo desmonte", "desmonte de mi vecino",
        "dejaron escombros en la vereda", "desmonte tapa la vereda", "monticulo de tierra"
      ]
    },
    {
      id: "limpiezaVivero", nombre: "Vivero municipal", ruta: ["menuLimpieza", "limpiezaVivero"],
      palabras: [
        "vivero", "venta de plantas", "plantas municipales", "comprar plantas", "plantas ornamentales",
        "plantas hortalizas", "arboles municipales", "flores municipales", "comprar arbol", "vivero municipal",
        "plantas gratis", "donde comprar plantas", "plantas de jardin", "catalogo del vivero", "comprar plantones",
        "plantas para casa", "catalogo", "donde esta el catalogo", "catalogo de plantas", "precios de plantas",
        "y donde esta el catalogo", "planta", "plantas", "flores", "macetas", "plantones", "venden plantas",
        "comprar una planta", "comprar plantas para mi casa", "donde venden plantas", "que plantas venden",
        "cuanto cuestan las plantas", "precio de plantas", "lista de plantas", "plantas aromaticas",
        "hierbas aromaticas", "plantas medicinales", "hierba luisa", "romero", "rosas", "geranios", "arbolitos",
        "semillas", "almacigos", "suculentas", "cactus", "horario del vivero", "donde queda el vivero",
        "el vivero atiende", "venden plantitas", "plantitas", "comprar plantitas"
      ]
    },
    {
      id: "limpiezaCompost", nombre: "Venta de compost", ruta: ["menuLimpieza", "limpiezaCompost"],
      palabras: [
        "compost", "abono", "composta", "comprar compost", "abono organico", "abono natural", "tierra compostada",
        "fertilizante municipal", "tierra de compost", "precio compost", "cuanto cuesta compost", "saco de compost",
        "kilo de compost", "comprar abono para plantas", "compost en morales duarez", "fertilizante",
        "tierra para plantas", "tierra para macetas", "venden abono", "comprar abono", "quiero abono", "quiero compost",
        "venden compost", "venta de abono", "abono para mis plantas", "abono para mi jardin", "abono para mi huerto",
        "humus", "tierra preparada", "tierra abonada", "tierra negra", "cuanto cuesta el abono", "precio del abono",
        "un kilo de compost", "un saco de abono"
      ]
    },
    {
      id: "fiscalizacionA", nombre: "Pago y fraccionamiento de multas", ruta: ["menuFiscalizacion", "fiscalizacionA"],
      intro: "Tranquilo, una multa se puede pagar por partes. Mira:",
      palabras: [
        "me multan", "si me multan", "que pasa si me multan",
        "multa", "multas", "papeleta", "papeletas", "infraccion", "infracciones", "sancion", "sanciones", "tengo multa",
        "pagar multa", "deuda multa", "consultar multa", "ver multa", "papeleta de infraccion", "infracion transito",
        "multa vehicular", "cuanto debo de multa", "ver papeleta", "pagar papeleta", "infraccion municipalidad",
        "sancion municipal", "tengo una infraccion", "me pusieron multa", "fraccionamiento de multa",
        "pagar en cuotas mi multa", "fraccionar papeleta", "descuento en multas", "fraccionar deuda de fiscalizacion",
        "convenio de pago de multas", "facilidades para pagar papeletas", "cuotas para pagar multa", "me multaron",
        "me pusieron una multa", "me llego una multa", "pagar en cuotas", "pagar en partes", "pagar a plazos",
        "pagar una multa", "quiero pagar mi multa", "quiero pagar una papeleta", "cuanto es mi multa",
        "cuanto debo de multas", "deuda de multas", "deuda por papeletas", "pagar mi multa en cuotas",
        "pagar la multa en partes", "fraccionar mi multa", "fraccionar la multa", "fraccionar una multa",
        "fraccionamiento", "fraccionamiento de deudas", "convenio de pago", "facilidades de pago",
        "cuotas para la multa", "no puedo pagar toda la multa", "no tengo para pagar la multa", "refinanciar mi multa",
        "me llego una sancion", "me sancionaron", "sancionaron mi negocio", "multaron mi negocio", "multaron mi local",
        "multaron a mi mama", "consultar papeleta", "consultar mi papeleta", "descuento de multa"
      ]
    },
    {
      id: "fiscalizacionB", nombre: "Prescripción de multas", ruta: ["menuFiscalizacion", "fiscalizacionB"],
      palabras: [
        "prescripcion de sanciones", "prescripcion de sanciones y multas", "prescripcion sanciones",
        "prescripcion de multas", "quitar multa", "eliminar multa", "prescripcion multa", "multa antigua", "multa vieja",
        "prescribir multa", "eliminar papeleta", "borrar multa", "multa de años", "prescripcion de papeleta",
        "anular papeleta antigua", "prescribir sancion", "prescribir sanciones", "quitar papeleta vieja",
        "borrar infraccion antigua", "extincion de multa por años", "mi multa ya caduco", "multa de hace muchos años",
        "multa prescrita", "mi multa prescribio", "prescripcion de mi multa", "prescripcion de papeletas",
        "prescripcion de infraccion", "multa de hace 5 años", "multa de hace 10 años", "papeleta antigua",
        "papeleta de hace años", "papeleta vieja", "borrar mi papeleta", "borrar mi multa", "anular multa antigua",
        "quitarme la multa vieja", "sancion antigua", "sancion prescrita"
      ]
    },
    {
      id: "fiscalizacionC", nombre: "Reconsideración de multas", ruta: ["menuFiscalizacion", "fiscalizacionC"],
      intro: "Tienes derecho a reclamar si no estás de acuerdo. Así se hace:",
      palabras: [
        "reconsideracion", "apelacion", "recursos de reconsideracion / apelacion", "apelar multa", "reclamo multa",
        "reconsideracion multa", "impugnar multa", "recurso multa", "no estoy de acuerdo con multa", "apelar sancion",
        "recurso de reconsideracion", "impugnar sancion", "descargo de multa", "reclamo por papeleta indebida",
        "anular resolucion de multa", "presentar descargo de clausura", "reconsiderar sancion de fiscalizacion",
        "impugnacion de acta de fiscalizacion", "reconsideracion contra resolucion", "multa injusta",
        "me pusieron una multa injusta", "me multaron injustamente", "no debo esa multa", "no la debo",
        "no es justa la multa", "reclamar una multa", "me clausuraron", "clausura", "clausuraron mi negocio",
        "clausuraron mi local", "apelar", "impugnar", "no me corresponde esa multa", "quiero reclamar mi papeleta",
        "apelar mi multa", "apelar una multa", "apelar la multa", "apelar papeleta", "apelar la papeleta",
        "reclamar mi multa", "reclamar la multa", "reclamar por una multa", "reclamar una papeleta", "impugnar mi multa",
        "impugnar papeleta", "no estoy de acuerdo con la multa", "no estoy de acuerdo con la sancion",
        "me multaron sin razon", "me multaron por gusto", "me multaron por error", "la multa no es mia",
        "esa multa no es mia", "la papeleta no es mia", "me cerraron el negocio", "me cerraron el local",
        "cerraron mi tienda", "levantar clausura", "levantar la clausura", "reabrir mi local", "recurso de apelacion",
        "recurso contra la multa", "presentar descargo", "hacer mi descargo", "descargo de papeleta", "anular la multa",
        "anular mi papeleta", "multa equivocada", "papeleta injusta", "sancion injusta", "reconsideren mi multa"
      ]
    },
    {
      id: "transporteA", nombre: "Permiso de operación (taxi y mototaxi)", ruta: ["menuTransporte", "transporteA"],
      palabras: [
        "permiso taxi", "licencia taxi", "permiso transporte", "operacion vehicular", "autorizacion taxi",
        "crear empresa transporte", "iniciar transporte", "nuevo permiso", "operar taxi", "permiso de operacion",
        "transporte menor", "quiero operar taxi", "empresa taxi", "solicitar permiso taxi", "mototaxi", "trimoto",
        "moto taxi", "iniciar empresa transporte", "vehiculo menor transporte", "comenzar servicio taxi",
        "autorizacion para mototaxi", "abrir linea de mototaxis", "permiso para prestar servicio de mototaxi",
        "tramitar nuevo permiso de transporte menor", "empresa de mototaxistas", "taxi", "taxista", "mototaxista",
        "trabajar con mi mototaxi", "papeles para mototaxi", "bajaj", "torito", "permiso para mototaxi",
        "sacar permiso para mototaxi", "formalizar mi mototaxi", "permiso de mototaxi", "permiso para taxi",
        "permiso de taxi", "licencia de mototaxi", "licencia para mototaxi", "autorizacion de mototaxi",
        "sacar permiso de taxi", "sacar permiso de circulacion", "permiso de circulacion",
        "formar una empresa de mototaxis", "asociacion de mototaxis", "empresa de mototaxis",
        "abrir una empresa de transporte", "inscribir mi mototaxi", "registrar mi mototaxi", "quiero ser mototaxista",
        "soy mototaxista", "soy taxista", "hacer servicio de mototaxi", "paradero de mototaxis", "paradero",
        "zona de trabajo para mototaxi", "permiso por primera vez", "legalizar mi mototaxi"
      ]
    },
    {
      id: "transporteB", nombre: "Renovación del permiso", ruta: ["menuTransporte", "transporteB"],
      palabras: [
        "renovacion permiso", "renovacion de permiso", "renovar permiso", "renovacion taxi", "actualizar permiso",
        "ampliar permiso", "continuar permiso", "renovar autorizacion", "renovar licencia", "renovacion",
        "vencer permiso", "permiso vencido", "permiso por vencer", "renovar permiso taxi", "actualizar licencia taxi",
        "prorroga permiso", "extender permiso", "revalidar autorizacion", "renovar permiso de mototaxis",
        "prorrogar resolucion de transporte", "revalidacion de transporte menor",
        "tramite de renovacion de permiso vehicular", "se me vencio el permiso", "mi permiso vencio",
        "va a vencer mi permiso", "renovar mi permiso", "renovar el permiso", "renovar permiso de mototaxi",
        "renovar permiso de operacion", "renovacion de permiso de operacion", "mi permiso esta vencido",
        "mi permiso ya vencio", "vencio mi permiso", "vencio el permiso de la mototaxi", "se vence mi permiso",
        "se me vence el permiso", "permiso caducado", "actualizar mi permiso", "prorroga de permiso",
        "mi permiso ya caduco", "caduco mi permiso", "permiso de mototaxi caduco"
      ]
    },
    {
      id: "transporteC", nombre: "Inclusión o cambio de vehículo", ruta: ["menuTransporte", "transporteC"],
      palabras: [
        "inclusion vehicular", "inclusion de vehiculo", "sustitucion vehicular", "sustitucion de vehiculo",
        "agregar vehiculo", "incluir vehiculo", "agregar moto", "agregar unidad", "cambiar moto", "cambiar unidad",
        "reemplazar vehiculo", "sustituir vehiculo", "unidad nueva", "vehiculo nuevo", "quiero agregar moto",
        "agregar trimoto", "nueva unidad", "nueva moto", "sustituir moto", "cambiar vehiculo",
        "alta de unidad vehicular", "incorporar mototaxi a empresa", "cambio de padron vehicular",
        "sustitucion de trimoto por modelo nuevo", "compre otra moto", "meter otra moto", "aumentar unidades",
        "cambiar mi mototaxi", "cambiar mi moto", "cambiar de vehiculo", "cambiar de mototaxi", "cambio de vehiculo",
        "cambio de unidad", "cambio de moto", "cambio de mototaxi", "incluir mototaxi", "incluir otra mototaxi",
        "agregar mototaxi", "agregar otra mototaxi", "aumentar una mototaxi", "aumentar mototaxis",
        "meter otra mototaxi", "reemplazar mi mototaxi", "reemplazar moto", "sustituir mi mototaxi",
        "nueva mototaxi para la empresa", "incluir vehiculo a la empresa", "registrar otro vehiculo",
        "compre una mototaxi nueva"
      ]
    },
    {
      id: "transporteD", nombre: "Baja de vehículo", ruta: ["menuTransporte", "transporteD"],
      palabras: [
        "baja vehicular", "retiro vehicular", "baja de vehiculo", "retiro de vehiculo", "baja / retiro de vehiculo",
        "dar de baja vehiculo", "eliminar vehiculo", "quitar moto", "quitar unidad", "retirar vehiculo",
        "sacar vehiculo", "vehiculo retirado", "retirar moto", "dar de baja moto", "quitar trimoto", "baja de moto",
        "sacar unidad", "desincorporar vehiculo", "desafiliar mototaxi de empresa", "devolver sticker de mototaxi",
        "dar de baja trimoto del padron", "vendi mi mototaxi", "vendi mi moto", "ya no trabajo con la moto",
        "baja de mototaxi", "dar de baja mi mototaxi", "dar de baja mi moto", "dar de baja un vehiculo",
        "retirar mi mototaxi", "retirar mototaxi de la empresa", "sacar mi mototaxi de la empresa", "quitar mi mototaxi",
        "retiro de mototaxi", "retiro de unidad", "baja de unidad", "mi mototaxi ya no trabaja",
        "ya no trabajo con mi mototaxi", "robaron mi mototaxi y quiero darla de baja", "devolver el sticker",
        "ya no voy a usar mi mototaxi", "borrar mi mototaxi", "que borren mi mototaxi"
      ]
    },
    {
      id: "transporteE", nombre: "Inclusión de conductores", ruta: ["menuTransporte", "transporteE"],
      palabras: [
        "agregar chofer", "agregar conductor", "cambiar chofer", "cambiar conductor", "conductor nuevo",
        "incluir chofer", "incluir conductor", "reemplazar conductor", "sustituir conductor", "nuevo conductor",
        "nuevo chofer", "incorporar conductor", "registrar conductor", "añadir conductor", "alta de chofer",
        "empadronar nuevo chofer de mototaxi", "inscribir chofer en empresa de taxi", "cambio de piloto de mototaxi",
        "meter otro chofer", "contrate un chofer", "agregar un chofer", "agregar un conductor", "incluir un chofer",
        "incluir un conductor", "inclusion de conductor", "inclusion de chofer", "registrar un chofer",
        "registrar chofer", "registrar un conductor", "inscribir chofer", "inscribir un conductor", "cambiar de chofer",
        "cambiar de conductor", "cambio de chofer", "cambio de conductor", "sustitucion de conductor",
        "tengo un nuevo chofer", "otro chofer para mi mototaxi", "mi hijo va a manejar la mototaxi",
        "va a manejar otra persona"
      ]
    },
    {
      id: "transporteF", nombre: "Baja de conductores", ruta: ["menuTransporte", "transporteF"],
      palabras: [
        "baja conductor", "dar de baja conductor", "eliminar conductor", "quitar chofer", "quitar conductor",
        "retirar chofer", "retirar conductor", "retiro conductor", "sacar conductor", "retirar chofer de empresa",
        "dar baja conductor", "desafiliar conductor", "sacar chofer", "despedir conductor",
        "desvincular chofer de mototaxi", "eliminar chofer del padron", "chofer ya no trabaja", "renuncio mi chofer",
        "baja conductores", "dar de baja a un chofer", "dar de baja a mi chofer", "dar de baja chofer",
        "dar de baja a un conductor", "baja de chofer", "baja de conductor", "retirar a un chofer",
        "retirar a mi chofer", "retirar a un conductor", "retiro de conductor", "retiro de chofer", "sacar a mi chofer",
        "quitar a un chofer", "despedi a mi chofer", "mi chofer renuncio", "mi chofer ya no trabaja conmigo",
        "eliminar chofer"
      ]
    },
    {
      id: "transporteCredencial", nombre: "Credencial de conductor", ruta: ["menuTransporte", "transporteCredencial"],
      palabras: [
        "credencial", "renovacion / duplicado credencial", "duplicado credencial", "duplicado de credencial",
        "renovacion credencial", "credencial de conductor", "credencial conductor", "carnet de conductor",
        "carnet conductor", "fotocheck de conductor", "credencial municipal de mototaxi",
        "devolver credencial de conductor", "fotocheck", "perdi mi credencial", "se me vencio la credencial",
        "credencial de mototaxista", "credencial de chofer", "sacar mi credencial", "sacar credencial",
        "renovar credencial", "renovar mi credencial", "renovar mi carnet de mototaxista", "duplicado de mi credencial",
        "me robaron la credencial", "se me perdio la credencial", "credencial vencida", "mi credencial vencio",
        "carnet de mototaxista", "carnet de chofer", "carnet de taxista", "fotocheck de mototaxista"
      ]
    },
    {
      id: "transporteReductores", nombre: "Rompemuelles", ruta: ["menuTransporte", "transporteReductores"],
      palabras: [
        "reductores", "reductores de velocidad", "reductores de velocidad / rompemuelles", "rompemuelles",
        "rompe muelles", "solicitar rompemuelles", "instalar rompemuelles", "reductores velocidad",
        "solicitud de rompemuelles", "colocar rompemuelles", "rompemuelle", "reductor de velocidad", "gibas",
        "los carros corren mucho", "los carros pasan muy rapido", "poner un rompemuelle", "poner rompemuelles",
        "pongan rompemuelles", "pongan un rompemuelle", "quiero un rompemuelle", "necesitamos rompemuelles",
        "rompemuelles en mi calle", "rompemuelle en mi cuadra", "rompemuelles frente al colegio", "reducir la velocidad",
        "los carros van muy rapido", "los carros vienen muy rapido", "los mototaxis corren mucho",
        "las motos pasan rapido", "corren mucho por mi calle", "exceso de velocidad en mi calle", "resalto",
        "poner una giba"
      ]
    },
    {
      id: "transporteG", nombre: "Rejas, plumas y casetas", ruta: ["menuTransporte", "transporteG"],
      palabras: [
        "caseta vigilancia", "caseta de vigilancia", "caseta de vigilancia / pluma", "caseta vigilante",
        "autorizar caseta", "instalar caseta", "colocar caseta de seguridad", "pluma levadiza", "pluma", "plumas",
        "instalar pluma", "autorizar pluma", "reja batiente", "rejas batientes", "rejas peatonales", "autorizar reja",
        "permiso para poner rejas", "autorizacion de rejas vecinales", "cerrar calle", "cerrar acceso",
        "elementos seguridad", "elementos de seguridad", "seguridad vecinal", "solicitar instalacion de tranquera",
        "tranquera", "reja", "rejas", "caseta", "poner rejas en mi calle", "enrejar la calle", "vigilante de la cuadra",
        "poner una reja", "poner una reja en mi calle", "poner rejas", "poner rejas en el pasaje", "colocar rejas",
        "colocar una reja", "instalar rejas", "instalar una reja", "reja en el pasaje", "reja en la calle",
        "rejas de seguridad", "permiso para reja", "autorizacion para reja", "autorizacion de rejas",
        "poner una tranquera", "poner una pluma", "instalar tranquera", "pluma de seguridad", "poner una caseta",
        "caseta de seguridad", "caseta para el vigilante", "caseta de guardian", "cerrar mi calle con reja",
        "cerrar el pasaje", "cerrar mi pasaje", "control de ingreso a mi calle"
      ]
    },
    {
      id: "transporteH", nombre: "Duplicado del permiso", ruta: ["menuTransporte", "transporteH"],
      palabras: [
        "copia permiso", "duplicado", "duplicado permiso", "duplicado de permiso", "duplicado del permiso",
        "extravio permiso", "perdi permiso", "permiso perdido", "reimprimir permiso", "segunda copia",
        "perdi mi permiso", "me robaron permiso", "copia de permiso", "reimpresion permiso", "segunda copia permiso",
        "duplicado de carton de permiso", "reposicion de permiso de operacion",
        "solicitar copia de resolucion de transporte", "perdi mis papeles de la moto", "se me perdio el permiso",
        "duplicado de mi permiso", "sacar duplicado del permiso", "sacar duplicado de permiso", "copia de mi permiso",
        "copia del permiso de operacion", "perdi el permiso de mi mototaxi", "perdi mi permiso de operacion",
        "perdi el permiso", "se me perdio mi permiso", "extravie mi permiso", "extravie el permiso",
        "me robaron mi permiso", "se malogro mi permiso", "se mojo mi permiso", "permiso roto", "reponer mi permiso",
        "reposicion del permiso"
      ]
    }
  ];

  // ===================== ÁREAS =====================
  const areas = [
    {
      id: "menuRentas", nombre: "Rentas",
      palabras: [
        "rentas", "renta", "tributacion", "area de rentas", "seccion rentas", "modulo de rentas", "gerencia de rentas",
        "subgerencia de recaudacion", "area tributaria", "consultas tributarias", "administracion tributaria",
        "temas tributarios", "ventanilla de rentas", "oficina de rentas", "area de tributacion",
        "gerencia de administracion tributaria", "tramites de rentas", "servicios de rentas", "informacion de rentas",
        "consulta de rentas", "que hacen en rentas", "que tramites hay en rentas", "atencion al contribuyente",
        "contribuyente", "contribuyentes"
      ]
    },
    {
      id: "menuRegistroCivil", nombre: "Registro Civil",
      palabras: [
        "registro civil", "registros civiles", "oficina de registro civil", "area de registro civil",
        "seccion registro civil", "tramites de registro civil", "subgerencia de registro civil", "oficina civil",
        "ventanilla registro civil", "asuntos civiles", "estado civil", "tramites de estado civil", "tramites civiles",
        "informacion de registro civil", "consulta de registro civil", "que hacen en registro civil",
        "que tramites hay en registro civil", "servicios de registro civil"
      ]
    },
    {
      id: "menuLimpieza", nombre: "Limpieza Pública",
      palabras: [
        "limpieza", "limpieza publica", "medio ambiente", "gestion ambiental", "servicios a la comunidad",
        "area de limpieza", "subgerencia de limpieza", "oficina de limpieza", "mantenimiento urbano", "aseo urbano",
        "servicio de limpieza", "servicios de limpieza", "servicios de limpieza publica", "informacion de limpieza",
        "que hacen en limpieza", "que servicios hay en limpieza", "pedir un servicio de limpieza",
        "solicitar servicio de limpieza", "area ambiental", "gerencia ambiental", "ecologia", "aseo"
      ]
    },
    {
      id: "menuFiscalizacion", nombre: "Fiscalización",
      palabras: [
        "fiscalizacion", "area de fiscalizacion", "gerencia de fiscalizacion", "subgerencia de control y fiscalizacion",
        "control y fiscalizacion", "fiscalizacion administrativa", "sanciones administrativas", "area de sanciones",
        "oficina de fiscalizacion", "tramites de fiscalizacion", "informacion de fiscalizacion",
        "que hacen en fiscalizacion", "que tramites hay en fiscalizacion", "fiscalizadores", "fiscalizador",
        "inspector municipal", "inspectores municipales", "control urbano"
      ]
    },
    {
      id: "menuTransporte", nombre: "Transporte",
      palabras: [
        "transporte", "transportes", "area de transporte", "subgerencia de transporte", "gerencia de transporte",
        "transporte urbano", "oficina de transporte", "control de transporte", "sector transporte",
        "tramites de transporte", "tramites de mototaxi", "tramites de taxi", "informacion de transporte",
        "que hacen en transporte", "que tramites hay en transporte", "servicios de transporte", "transito",
        "transito y transporte", "vialidad", "vehiculos menores"
      ]
    }
  ];

  // ===================== INFORMACIÓN MUNICIPAL =====================
  // sugerencias = trámites que se ofrecen como botones debajo de la respuesta
  const informacion = [
    {
      id: "semaforo",
      palabras: [
        "semaforo", "semaforo malogrado", "semaforo apagado", "no funciona el semaforo", "el semaforo no prende",
        "falta un semaforo", "se malogro el semaforo"
      ],
      respuesta: `Los semáforos no se registran por este chat. 🚦 Avísalo a la central, 📞 **${contacto.central}** (${contacto.horario}), con la esquina exacta. Si hay riesgo de choque, llama a Serenazgo: **${contacto.serenazgo}**.`
    },
    {
      id: "eventos",
      palabras: [
        "permiso para evento", "permiso para una fiesta", "permiso para fiesta en la calle", "cerrar la calle por una fiesta",
        "permiso para cerrar la calle", "quiero hacer un evento", "fiesta patronal", "pollada", "permiso para pollada",
        "evento en la losa", "alquilar la losa", "permiso para espectaculo", "actividad en la calle", "alquiler de local para fiesta"
      ],
      respuesta: `Para eventos, fiestas o actividades en la calle no tengo los requisitos aquí, y prefiero no inventarlos. 🎪 Consúltalos en la central, 📞 **${contacto.central}** (${contacto.horario}), antes de fijar la fecha.`
    },
    {
      id: "telefono",
      palabras: [
        "telefono", "celular de la municipalidad", "numero de telefono", "llamar", "whatsapp de la municipalidad",
        "contacto", "correo", "como me comunico", "comunicarme con la municipalidad", "numero de la municipalidad",
        "me das el numero", "me pasas el numero", "a que numero llamo", "cual es el telefono",
        "telefono de la municipalidad", "numero de whatsapp", "correo de la municipalidad", "a que correo escribo",
        "central telefonica"
      ],
      respuesta: `Puedes llamar a la central de la municipalidad: 📞 **${contacto.central}**.\n\nTambién te atienden en persona en ${contacto.direccion}, de ${contacto.horario}.`
    },
    {
      id: "persona",
      palabras: [
        "hablar con una persona", "hablar con alguien", "hablar con un humano", "quiero un asesor", "asesor", "operador",
        "agente humano", "que me atienda una persona", "atencion personalizada", "hablar con un encargado",
        "quiero hablar con alguien", "quiero hablar con un humano", "quiero atencion humana", "hablar con un trabajador",
        "hablar con un funcionario", "hablar con el encargado", "comunicame con una persona", "pasame con un asesor",
        "no quiero hablar con un robot", "necesito un asesor"
      ],
      respuesta: `Claro, a veces es mejor hablar con alguien. 🙋 Por aquí solo respondo yo, pero el personal municipal te atiende así:\n\n📞 Central: **${contacto.central}**\n🏢 ${contacto.direccion}\n⏰ ${contacto.horario}\n\nSi quieres, cuéntame primero el caso y te digo a qué área ir.`
    },
    {
      id: "horario",
      palabras: [
        "horario", "horario de atencion", "a que hora atienden", "a que hora abren", "a que hora cierran",
        "que dias atienden", "atienden hoy", "estan atendiendo", "atienden sabados", "atienden los sabados",
        "atienden domingos", "hasta que hora atienden", "hora de atencion", "esta abierto", "esta cerrado",
        "horario de la municipalidad", "a que hora abre la municipalidad", "a que hora cierra la municipalidad",
        "a que hora puedo ir", "hasta que hora estan", "que dias atiende la municipalidad", "atienden mañana",
        "atienden feriados", "abren los sabados", "abren los domingos", "estan abiertos"
      ],
      respuesta: `La municipalidad atiende de **${contacto.horario}** ⏰\n\nPara sábados o feriados, confirma antes en la central: ${contacto.central}. Yo estoy aquí las 24 horas. 😊`
    },
    {
      id: "direccion",
      palabras: [
        "direccion", "direccion de la municipalidad", "donde queda", "donde queda la municipalidad",
        "donde estan ubicados", "ubicacion", "como llego", "como llegar", "mapa", "donde estan", "donde se encuentran",
        "como llego a la municipalidad", "donde es la municipalidad", "en que calle estan",
        "ubicacion de la municipalidad", "donde tengo que ir"
      ],
      respuesta: `Estamos en 📍 **${contacto.direccion}**.\n\nAtendemos de ${contacto.horario}.`
    },
    {
      id: "serenazgo", urgente: true,
      palabras: [
        "serenazgo", "sereno", "policia", "comisaria", "inseguridad", "robo", "robaron", "me robaron", "me asaltaron",
        "asalto", "ladron", "ladrones", "rateros", "estan robando", "emergencia", "auxilio", "socorro", "delincuentes",
        "drogas", "fumones", "pandilleros", "sospechosos", "balacera", "pelea en la calle", "alarma",
        "llamar a serenazgo", "numero de serenazgo", "numero de la policia", "me estan robando", "entraron a robar",
        "entraron a mi casa", "se metieron a mi casa", "robaron mi casa", "robaron en mi cuadra", "robaron mi moto",
        "robaron mi carro", "robaron mi celular", "hay un ladron", "hay gente sospechosa", "hombre sospechoso",
        "persona sospechosa", "venden droga", "estan fumando droga", "estan peleando", "hay una pelea", "hay disparos",
        "disparos", "me estan siguiendo", "me amenazan", "me amenazaron", "extorsion", "me extorsionan", "choque",
        "hubo un choque"
      ],
      respuesta: `🚨 **Si es una emergencia, llama ahora:**\n\n👮 Serenazgo: **${contacto.serenazgo}** · WhatsApp **${contacto.whatsappSerenazgo}**\n🚓 Policía: **105**\n\nPonte primero en un lugar seguro. También puedes usar el botón de emergencia del chat para compartir tu ubicación.`
    },
    {
      id: "salud", urgente: true,
      palabras: [
        "policlinico", "posta", "hospital", "ambulancia", "medico", "doctor", "emergencia medica", "centro de salud",
        "accidente", "herido", "se desmayo", "estoy enfermo", "me siento mal", "me duele", "tengo fiebre",
        "atropellaron", "necesito un medico", "necesito un doctor", "necesito ambulancia", "llamen una ambulancia",
        "esta sangrando", "se desmayo una persona", "persona inconsciente", "no puede respirar", "le dio un infarto",
        "convulsiona", "se cayo una señora", "se cayo mi abuelito", "atropellaron a alguien", "hay un herido",
        "hubo un accidente", "mi hijo esta enfermo", "estoy enferma", "me siento enfermo"
      ],
      respuesta: `Lamento eso, espero que no sea grave. 🏥\n\n🚑 **Si es una emergencia:** llama al **106** (SAMU) o a Serenazgo, **${contacto.serenazgo}**.\n\nPara atención general está el Centro de Salud de Carmen de la Legua. No puedo indicarte medicinas: eso debe verlo un profesional.`
    },
    {
      id: "mordedura", urgente: true,
      palabras: [
        "me mordio un perro", "me mordio", "perro me mordio", "mordio a mi hijo", "mordedura de perro",
        "me ataco un perro", "me mordio el perro", "un perro me mordio", "un perro mordio a mi hijo",
        "perro mordio a una persona", "mordida de perro", "me mordio un gato"
      ],
      respuesta: `¡Qué susto! 🐕 Lava la herida ahora mismo con bastante agua y jabón, unos 15 minutos, y ve hoy a un centro de salud para que evalúen si necesitas la vacuna contra la rabia.\n\nSi la herida es grave, llama al **106** (SAMU). Si puedes, averigua de quién es el perro y si está vacunado.`
    },
    {
      id: "crisis", urgente: true,
      palabras: [
        "suicidar", "suicidarme", "suicidio", "quiero morir", "quiero morirme", "quitarme la vida", "no quiero vivir",
        "matarme", "hacerme daño", "ya no quiero vivir"
      ],
      respuesta: `Siento mucho que estés pasando por esto, y gracias por decirlo. No tienes que cargarlo a solas. 💙\n\n📞 Llama ahora a la **Línea 113, opción 5**: es gratis, atiende las 24 horas y te escucha un profesional de salud mental.\n🚑 Si estás en peligro en este momento, llama al **106** o al **105**.\n\nSi puedes, busca a alguien de confianza y quédate con esa persona.`
    },
    {
      id: "plagas",
      palabras: [
        "ratas", "ratones", "roedores", "cucarachas", "zancudos", "dengue", "plaga", "fumigar mi casa", "hay ratas",
        "hay ratones", "hay cucarachas", "nido de ratas", "hay zancudos", "hay muchos zancudos", "fumiguen mi calle",
        "fumigar por dengue", "mosquitos", "moscas"
      ],
      sugerencias: ["limpiezaBaldeo"],
      respuesta: `Eso es un tema de salud para toda la cuadra. 🐀 Por aquí puedo registrar un pedido de **baldeo y desinfección** de la calle.\n\nSobre fumigación o control de plagas no tengo información: pregunta en la central, 📞 **${contacto.central}**.`
    },
    {
      id: "vecino",
      palabras: [
        "problema con mi vecino", "problemas con mi vecino", "pelea con mi vecino", "mi vecino me molesta",
        "vecinos molestos", "vecino conflictivo", "tengo problemas con mi vecino", "mi vecino es un problema",
        "mi vecina me molesta", "mi vecino me hace la vida imposible", "conflicto con mi vecino", "conflicto vecinal"
      ],
      respuesta: `La convivencia no siempre es fácil. 😕 ¿Qué está pasando? Dime si es por **ruido**, **basura**, una **construcción**, una **mascota** o una **agresión**, y te digo qué hacer.`
    },
    {
      id: "denuncia",
      palabras: [
        "denuncia", "denunciar", "poner una denuncia", "hacer una denuncia", "quiero denunciar"
      ],
      respuesta: `Claro. Depende de qué quieras denunciar:\n\n🚓 **Robo, agresión u otro delito:** en la comisaría o al **105**.\n🤝 **Violencia en casa:** **Línea 100**, gratis y las 24 horas.\n🏛️ **Construcción, local o vecino que incumple normas:** ante Fiscalización, por Mesa de Partes.\n\n¿Qué pasó? Cuéntame y te oriento.`
    },
    {
      id: "incendio", urgente: true,
      palabras: [
        "incendio", "se quema", "fuego", "bomberos", "fuga de gas", "huele a gas", "se esta quemando", "hay fuego",
        "hay humo", "sale humo", "llamar a los bomberos", "numero de los bomberos", "corto circuito", "cortocircuito",
        "explosion", "balon de gas", "olor a gas"
      ],
      respuesta: `🚒 **Llama ahora a los Bomberos: 116.** Aléjate del lugar y avisa a tus vecinos. Serenazgo también puede apoyarte: **${contacto.serenazgo}**.`
    },
    {
      id: "ruido",
      palabras: [
        "ruido", "ruidos molestos", "bulla", "musica alta", "musica a todo volumen", "fiesta del vecino",
        "vecino ruidoso", "mi vecino hace bulla", "no me deja dormir", "ladridos", "hay mucha bulla", "mucha bulla",
        "mucho ruido", "hacen mucho ruido", "hacen bulla", "fiesta en la noche", "fiesta hasta tarde", "musica fuerte",
        "parlantes", "parlante a todo volumen", "no puedo dormir por la bulla", "no puedo dormir por el ruido",
        "perros ladran toda la noche", "perro ladra toda la noche", "taller ruidoso", "discoteca ruidosa", "bar ruidoso"
      ],
      respuesta: `Uf, así no se puede descansar. 😣 Si está pasando ahora, repórtalo a Serenazgo: **${contacto.serenazgo}** o WhatsApp **${contacto.whatsappSerenazgo}**.\n\nSi es algo que se repite, puedes presentar una queja ante Fiscalización y Control por Mesa de Partes, indicando la dirección y los horarios.`
    },
    {
      id: "basura",
      palabras: [
        "basura", "basura en la calle", "basura acumulada", "hay basura en mi calle", "basura en mi puerta",
        "botan basura", "no pasa el camion", "no pasa la basura", "no recogen la basura", "camion de basura", "basurero",
        "a que hora pasa el basurero", "tacho de basura", "bolsas de basura", "recojo de basura",
        "la basura no la recogen", "no recogieron la basura", "no han recogido la basura", "no paso el basurero",
        "no paso el camion", "no paso el camion de la basura", "cuando pasa el basurero",
        "cuando pasa el camion de basura", "cuando recogen la basura", "horario de la basura", "horario de basura",
        "que dias pasa el basurero", "que dias recogen la basura", "botaron basura", "botan basura en la esquina",
        "punto critico de basura", "acumulacion de basura", "monton de basura", "contenedor de basura", "tacho lleno"
      ],
      sugerencias: ["limpiezaBaldeo", "limpiezaDesmontes", "limpiezaTechos", "limpiezaReciclaReciclables"],
      respuesta: `Entiendo, nadie quiere vivir con basura en su calle. 🧹 Por aquí puedo registrar estos pedidos; elige el que más se parezca a tu caso.\n\nSi es por el camión de basura (no pasó o quieres saber su horario), no tengo ese dato: pregúntalo en la central, **${contacto.central}**.`
    },
    {
      id: "partidas",
      palabras: [
        "partida de nacimiento", "acta de nacimiento", "partida de defuncion", "acta de defuncion",
        "partida de matrimonio", "acta de matrimonio", "copia de partida", "copia de acta", "sacar partida", "partida",
        "registrar a mi bebe", "inscribir a mi bebe", "recien nacido", "registrar nacimiento", "murio mi familiar",
        "fallecio", "quiero una partida de nacimiento", "mi partida de nacimiento", "partida de nacimiento de mi hijo",
        "sacar partida de nacimiento", "sacar acta de nacimiento", "copia certificada de partida", "registrar a mi hijo",
        "inscribir a mi recien nacido", "inscribir nacimiento", "nacio mi hijo", "nacio mi bebe",
        "registrar una defuncion", "inscribir defuncion", "murio mi papa", "murio mi mama", "murio mi abuelo",
        "certificado de defuncion", "rectificar partida", "error en mi partida", "certificado de solteria",
        "constancia de solteria"
      ],
      respuesta: `Las partidas y actas de nacimiento, matrimonio o defunción se ven en la oficina de **Registro Civil** 📜: ${contacto.direccion}, de ${contacto.horario}.\n\nNo tengo aquí sus requisitos ni costos; antes de ir puedes confirmarlos en la central: ${contacto.central}.`
    },
    {
      id: "canchas",
      palabras: [
        "cancha", "canchas", "reservar cancha", "alquilar cancha", "losa deportiva", "loza deportiva", "jugar futbol",
        "jugar pelota", "losa", "loza", "pichanga", "alquilar una cancha", "reservar una cancha", "reservar la losa",
        "quiero jugar futbol", "jugar voley", "cancha de futbol", "cancha de voley", "cancha de grass sintetico",
        "separar una cancha", "cuanto cuesta la cancha"
      ],
      respuesta: `¡A jugar! ⚽ Las canchas y losas se reservan en la sección **Canchas** del portal municipal: ahí eliges el día y la hora.`
    },
    {
      id: "matrimonioMasivo",
      palabras: [
        "matrimonio masivo", "boda masiva", "boda comunitaria", "matrimonio comunitario", "casarse gratis",
        "matrimonio gratis"
      ],
      sugerencias: ["rcMatrimonioCivil"],
      respuesta: `La municipalidad organiza cada cierto tiempo **matrimonios civiles comunitarios**, con tarifa reducida o gratuita. 💍 La fecha de la próxima convocatoria la confirma la oficina de Registro Civil.`
    },
    {
      id: "mesaDePartes",
      palabras: [
        "mesa de partes", "mesa partes", "tramite documentario", "presentar carta", "presentar un documento",
        "enviar un documento", "ingresar una solicitud", "presentar una solicitud", "donde presento mis papeles",
        "ingresar un documento", "ingresar documentos", "presentar documentos", "dejar un documento",
        "presentar un expediente", "numero de expediente", "donde dejo mi solicitud", "mesa de partes virtual",
        "enviar una carta", "presentar un oficio"
      ],
      respuesta: `Los documentos formales van por **Mesa de Partes** 📄:\n\n💻 **Virtual:** desde ${contacto.web}\n🏢 **Presencial:** ${contacto.direccion}, de ${contacto.horario}`
    },
    {
      id: "paginaWeb",
      palabras: [
        "pagina web", "portal", "portal web"
      ],
      respuesta: "Puedes acceder a nuestro portal web oficial a través del siguiente enlace: https://www.municarmendelalegua.gob.pe 🌐 Allí encontrarás noticias, convocatorias y trámites adicionales."
    },
    {
      id: "alcalde",
      palabras: [
        "alcalde", "alcaldesa", "quien es el alcalde", "como se llama el alcalde", "nombre del alcalde",
        "hablar con el alcalde", "cita con el alcalde", "audiencia con el alcalde"
      ],
      respuesta: "El actual alcalde de la Municipalidad Distrital de Carmen de la Legua - Reynoso es el señor **Edwards Infante López**. 🏛️"
    },
    {
      id: "trabajo",
      palabras: [
        "trabajo", "empleo", "bolsa de trabajo", "convocatoria", "convocatorias", "cas", "postular", "trabajar", "cv",
        "curriculum", "busco trabajo", "hay vacantes", "estan contratando", "quiero trabajar en la municipalidad",
        "buscar trabajo", "ofertas de trabajo", "quiero postular", "dejar mi cv", "dejar mi curriculum", "hay trabajo",
        "convocatorias de trabajo", "convocatoria cas", "practicas preprofesionales", "quiero hacer practicas",
        "puestos de trabajo"
      ],
      respuesta: "Para conocer las convocatorias vigentes (CAS, CAP, etc.) o postular a oportunidades laborales en el distrito, te recomiendo visitar la sección 'Convocatorias de Trabajo' en nuestro portal web oficial o acercarte a la Subgerencia de Recursos Humanos en la sede principal. 💼"
    },
    {
      id: "vasoDeLeche",
      palabras: [
        "vaso de leche", "sis", "pension 65", "ule", "sisfoh", "beneficencia", "programas sociales",
        "programa vaso de leche", "inscribirme al vaso de leche", "comedor popular", "comedores populares", "olla comun",
        "inscribirme al sis", "empadronamiento sisfoh", "clasificacion socioeconomica", "programa juntos",
        "programa contigo", "ayuda social", "apoyo economico", "bono"
      ],
      respuesta: "Para consultas sobre el Seguro Integral de Salud (SIS), Pensión 65, Vaso de Leche, OMAPED (personas con discapacidad) o empadronamiento SISFOH, acércate a la Gerencia de Desarrollo Social en el local municipal. Estaremos gustosos de ayudarte con los requisitos. 🤝"
    },
    {
      id: "licenciaDeFuncionamiento",
      palabras: [
        "licencia de funcionamiento", "abrir negocio", "itse", "defensa civil", "licencia de negocio",
        "poner un negocio", "abrir una tienda", "abrir una bodega", "abrir un restaurante", "abrir un local",
        "licencia para mi negocio", "poner una bodega", "licencia de mi local", "certificado de defensa civil",
        "abrir mi negocio", "abrir un negocio", "quiero poner una tienda", "poner un restaurante",
        "licencia para bodega", "licencia para restaurante", "licencia para mi tienda", "licencia de mi negocio",
        "sacar licencia de funcionamiento", "permiso para mi negocio", "permiso para abrir un local",
        "formalizar mi negocio", "certificado itse", "inspeccion de defensa civil"
      ],
      respuesta: "Para abrir un negocio en el distrito requieres una Licencia de Funcionamiento y la inspección de Defensa Civil (ITSE). Puedes consultar los requisitos detallados y descargar los formularios en el portal web municipal o en la Gerencia de Desarrollo Económico. 🏪💼"
    },
    {
      id: "mascota",
      palabras: [
        "mascota", "mascotas", "veterinaria", "vacuna", "rabia", "veterinario", "campana veterinaria",
        "vacunar a mi perro", "vacunar a mi gato", "perro callejero", "perros callejeros", "perros en la calle",
        "esterilizar", "desparasitar", "maltrato animal", "registrar a mi perro", "registrar mi mascota",
        "vacunar a mi mascota", "vacunacion de perros", "campaña de vacunacion de mascotas", "campaña de esterilizacion",
        "perro abandonado", "perros abandonados", "gatos callejeros", "gato abandonado", "adoptar un perro",
        "adoptar una mascota", "perro muerto en la calle", "maltratan a un perro", "perro bravo suelto"
      ],
      respuesta: "¡Amamos a las mascotas! La municipalidad realiza campañas periódicas de vacunación, desparasitación y registro de canes. Para consultas veterinarias o reportar maltrato animal, puedes acercarte a la Subgerencia de Salud y Sanidad de la municipalidad. 🐶🐱"
    },
    {
      id: "dni",
      palabras: [
        "dni", "reniec", "sacar dni", "duplicado dni", "dni electronico", "perdi mi dni", "renovar mi dni",
        "cambiar direccion en mi dni"
      ],
      respuesta: "Para trámites relacionados con el Documento Nacional de Identidad (DNI) como renovación, duplicado o rectificación de datos, debes acudir a las oficinas del RENIEC. En nuestra oficina de Registro Civil municipal podemos apoyarte con la obtención de actas de nacimiento o matrimonio necesarias para tus trámites. 🪪"
    },
    {
      id: "ambulante",
      palabras: [
        "ambulante", "comercio ambulatorio", "puesto", "ferias", "vender en la calle", "permiso de venta",
        "vender comida en la calle", "vendo comida", "permiso para vender comida", "carrito de comida",
        "permiso para vender", "puesto ambulante", "vender en la via publica", "permiso para vender en la calle",
        "quiero vender comida", "vender emoliente", "puesto en la calle", "quiero un puesto", "puesto en la feria",
        "ambulantes en mi calle", "los ambulantes tapan la vereda"
      ],
      respuesta: "El comercio ambulatorio en el distrito está regulado para garantizar el orden y la seguridad. Para solicitar un permiso temporal de venta o participar en las ferias municipales autorizadas, acércate a la Subgerencia de Comercialización en la sede municipal. 🏪🍎"
    },
    {
      id: "posteDeLuz",
      palabras: [
        "poste de luz", "sin luz", "corte de luz", "luz rota", "enel", "alumbrado", "alumbrado publico", "no hay luz",
        "se fue la luz", "poste apagado", "poste malogrado", "calle oscura", "cable suelto", "foco del poste",
        "poste sin luz", "el poste no prende", "no prende el poste", "falta luz en mi calle", "falta alumbrado",
        "mi calle esta oscura", "calle sin luz", "foco quemado del poste", "poste caido", "poste inclinado",
        "cables caidos", "cable caido", "apagon"
      ],
      respuesta: "El servicio de alumbrado público y suministro eléctrico doméstico en nuestro distrito es administrado por la empresa ENEL. Si detectas un poste de luz apagado o un cable suelto en la vía pública, puedes reportarlo directamente a ENEL o informarnos a la Subgerencia de Obras Públicas para canalizar el reclamo. 💡⚡"
    },
    {
      id: "corteDeAgua",
      palabras: [
        "corte de agua", "sin agua", "sedapal", "tubería rota", "desague", "aniego", "no hay agua", "se fue el agua",
        "buzon abierto", "buzon sin tapa", "fuga de agua", "desague atorado", "cortaron el agua", "no tengo agua",
        "no tenemos agua", "agua en la calle", "se inundo la calle", "tubo roto", "tuberia rota en la calle",
        "desague colapsado", "desague tapado", "el desague rebalsa", "falta la tapa del buzon",
        "robaron la tapa del buzon", "buzon destapado"
      ],
      respuesta: "El suministro de agua potable y alcantarillado en el distrito es gestionado por SEDAPAL. Ante cortes de agua, baja presión o roturas de tuberías en la calle, te sugerimos comunicarte con el Aquafono de SEDAPAL. Si hay un aniego en la vía pública, avísanos de inmediato a Serenazgo para apoyarte. 🚰💧"
    },
    {
      id: "devolucion",
      palabras: [
        "fraccionar", "pago indebido", "reclamar arbitrios", "fraccionar deuda", "fraccionar mi deuda",
        "fraccionar arbitrios", "fraccionar predial", "devolucion de dinero"
      ],
      sugerencias: ["rentasTransferenciaPagos", "fiscalizacionA", "rentasEstadoCuenta"],
      respuesta: "Si deseas solicitar el fraccionamiento de tus deudas de predial y arbitrios, o iniciar un reclamo por cobros indebidos, escribe *\"Rentas\"* o selecciona Rentas en el menú para guiarte paso a paso con los requisitos y formularios necesarios. 💰📄"
    },
    {
      id: "omaped",
      palabras: [
        "omaped", "conadis", "carnet conadis", "discapacidad", "silla de ruedas", "programa de inclusion",
        "programas de inclusion", "discapacitado", "persona con discapacidad", "mi hijo tiene discapacidad",
        "carnet de discapacidad", "carne de conadis", "tengo una discapacidad", "mi mama tiene discapacidad",
        "terapia para discapacidad", "certificado de discapacidad", "necesito una silla de ruedas"
      ],
      respuesta: "La oficina de OMAPED en la municipalidad brinda asistencia, talleres y registro para la obtención del carnet de CONADIS a personas con discapacidad en el distrito. Puedes visitarnos en la Gerencia de Desarrollo Social para recibir asesoría personalizada y acceder a programas de inclusión. ♿🤝"
    },
    {
      id: "juntaVecinal",
      palabras: [
        "junta vecinal", "juntas vecinales", "presupuesto participativo", "participación", "vecino activo",
        "formar una junta vecinal", "inscribir mi junta vecinal", "ser dirigente vecinal", "dirigente vecinal",
        "participar en mi barrio", "reunion de vecinos", "organizacion vecinal"
      ],
      respuesta: "Promovemos la participación activa de los vecinos en la toma de decisiones. Puedes inscribirte en las Juntas Vecinales de tu zona o participar en los talleres del Presupuesto Participativo del distrito. Para más información, consulta en la Gerencia de Participación Ciudadana. 🤝🏛️"
    },
    {
      id: "ciam",
      palabras: [
        "ciam", "talleres adulto mayor", "abuelitos", "centro adulto mayor", "talleres para adultos mayores",
        "actividades para adultos mayores", "casa del adulto mayor", "gimnasia para adultos mayores",
        "centro del adulto mayor", "paseos para abuelitos"
      ],
      respuesta: "El Centro Integral de Atención al Adulto Mayor (CIAM) ofrece talleres de gimnasia, manualidades, canto, paseos recreativos y salud preventiva de manera gratuita para todos los abuelitos del distrito. Acércate a la Casa del Adulto Mayor para inscribirte. 👵👴❤️"
    },
    {
      id: "demuna", urgente: true,
      palabras: [
        "demuna", "violencia", "maltrato", "psicologo", "violencia familiar", "violencia contra la mujer", "me pega",
        "me golpea", "mi esposo me pega", "mi pareja me maltrata", "pension de alimentos", "no pasa pension",
        "maltrato infantil", "ayuda psicologica", "mi marido me pega", "mi pareja me pega", "mi esposo me golpea",
        "mi esposa me pega", "sufro violencia", "sufro maltrato", "violencia en casa", "me maltratan",
        "maltratan a un niño", "golpean a un niño", "abuso sexual", "me acosan", "acoso", "no me pasa pension",
        "el padre no pasa pension", "juicio de alimentos", "tenencia de mi hijo", "regimen de visitas"
      ],
      respuesta: `Lamento que estés pasando por algo así; no estás sola ni solo. 🤝\n\n🚨 **Si hay peligro ahora mismo:** llama al **105** (Policía) o a la **Línea 100**, gratis y las 24 horas.\n\nLa **DEMUNA** da orientación legal y apoyo psicológico gratuitos en casos de violencia, pensión de alimentos y derechos de niñas, niños y adolescentes. La encuentras en la municipalidad: ${contacto.direccion}.`
    },
    {
      id: "donacion",
      palabras: [
        "donacion", "donaciones", "donar", "caridad", "quiero hacer una donacion", "quiero donar", "donar ropa",
        "donar alimentos", "donar juguetes", "recibir donaciones"
      ],
      respuesta: "Si deseas realizar donaciones de ropa, alimentos no perecibles o juguetes para familias vulnerables del distrito, puedes canalizarlo a través de la Gerencia de Desarrollo Social de la municipalidad. ¡Toda ayuda es sumamente valiosa para nuestra comunidad! 🎁❤"
    },
    {
      id: "licenciaDeConstruccion",
      palabras: [
        "licencia de construccion", "pistas", "veredas", "obras", "pistas rotas", "hueco en la pista", "pista rota",
        "vereda rota", "arreglar la pista", "construir en mi casa", "construir un segundo piso", "ampliar mi casa",
        "remodelar mi casa", "construye sin permiso", "construyendo sin licencia", "construccion ilegal",
        "permiso para construir", "quiero construir", "licencia para construir", "licencia de obra", "permiso de obra",
        "licencia de edificacion", "construir otro piso", "construir un tercer piso", "hueco en la calle",
        "huecos en la pista", "bache", "baches", "pista malograda", "vereda malograda", "arreglen la pista",
        "arreglen la vereda", "asfaltar la calle", "asfalto", "mi vecino construye sin permiso"
      ],
      respuesta: "Para consultas sobre licencias de construcción, remodelación, o para reportar el estado de pistas y veredas en el distrito, comunícate con la Gerencia de Desarrollo Urbano o ingresa tu solicitud formal por la Mesa de Partes Virtual. 🏗️🚧"
    },
    {
      id: "reclamo",
      palabras: [
        "reclamo", "reclamos", "queja", "quejas", "sugerencia", "sugerencias", "denunciar vecino",
        "libro de reclamaciones", "quiero quejarme", "poner una queja", "mala atencion", "me trataron mal",
        "mal servicio", "pesimo servicio", "hacer un reclamo", "quiero reclamar", "quiero presentar un reclamo",
        "quiero presentar una queja", "tengo una queja", "tengo un reclamo", "tengo una sugerencia",
        "quiero dar una sugerencia", "no me atendieron", "no me atienden", "no me hicieron caso", "nadie me hace caso",
        "me atendieron mal", "funcionario me trato mal", "pesima atencion"
      ],
      respuesta: `Lamento la mala experiencia. 😔 Para dejar constancia formal está el **Libro de Reclamaciones** en ${contacto.web}.\n\nSi me cuentas qué pasó, te digo si puedo avanzarlo por aquí.`
    },
    {
      id: "carmenDeLaLegua",
      palabras: [
        "carmen de la legua", "reynoso", "historia", "aniversario", "cuando se creo el distrito"
      ],
      respuesta: "El distrito de Carmen de la Legua - Reynoso fue fundado el 4 de diciembre de 1964. Es un distrito pujante, lleno de historia, cultura y vecinos trabajadores ubicados en el corazón de la Provincia Constitucional del Callao. 🇵🇪❤"
    },
    {
      id: "taller",
      palabras: [
        "taller", "talleres", "cursos", "danza", "baile", "vacaciones", "clases para niños", "taller de danza",
        "inscribir a mi hijo", "clases de futbol", "vacaciones utiles", "talleres para niños", "talleres para adultos",
        "taller de futbol", "taller de baile", "clases de baile", "clases de danza", "clases de musica",
        "clases de natacion", "inscribirme a un taller", "inscribir a mi hija", "cursos gratuitos",
        "cursos para jovenes", "talleres de verano"
      ],
      respuesta: "La Municipalidad ofrece constantemente talleres deportivos, artísticos y cursos educativos para niños, jóvenes y adultos mayores en la Casa de la Cultura y complejos deportivos. Visita nuestras redes sociales oficiales o el portal web para ver las inscripciones abiertas. 🎨⚽"
    },
    {
      id: "banco",
      palabras: [
        "banco", "donde pagar", "pagar en linea", "pagar online", "cuenta bancaria", "pago predial", "donde puedo pagar",
        "donde pago", "como pago", "como puedo pagar", "pagar con tarjeta", "pagar con yape", "yape", "plin",
        "pagar por internet", "numero de cuenta", "donde se paga", "donde puedo pagar mis arbitrios",
        "como hago para pagar", "medios de pago", "formas de pago", "aceptan tarjeta", "aceptan yape", "pagar con plin",
        "se puede pagar por internet", "pagar desde mi casa", "pago en linea", "a que cuenta deposito",
        "caja de la municipalidad"
      ],
      sugerencias: ["rentasEstadoCuenta"],
      respuesta: "Puedes realizar tus pagos de predial y arbitrios de manera presencial en la caja de la sede municipal (Av. Primero de Mayo 898) con efectivo o tarjeta. También aceptamos transferencias bancarias autorizadas; puedes consultar las cuentas y solicitar el registro de tu pago escribiendo 'transferencia' en este chat. 💰💳"
    }
  ];

  // ===================== CHARLA =====================
  // Solo responde cuando todo el mensaje trata de eso, no porque aparezca una palabra suelta
  const charla = [
    {
      id: "queHaces",
      palabras: [
        "que haces", "que estas haciendo", "que haces ahora", "que andas haciendo", "en que andas", "que cuentas",
        "que me cuentas", "que hay de nuevo", "que novedades", "que novedades hay",
        "que estabas haciendo", "que haces por aqui"
      ],
      respuesta: [
        "Aquí, atento al chat por si un vecino necesita algo. 😊 ¿Y tú, qué haces?",
        "Conversando contigo, que es lo que más me gusta. 😄 ¿Qué cuentas tú?",
        "Atendiendo consultas del distrito: deudas, bodas, desmontes… de todo un poco. ¿Y tú, en qué andas?"
      ]
    },
    {
      id: "tuDia",
      palabras: [
        "como te fue hoy", "como va tu dia", "como estuvo tu dia", "que tal tu dia", "como te fue", "como amaneciste",
        "como va todo", "que tal todo", "como va la chamba", "mucho trabajo", "tienes mucho trabajo", "como te trata la vida"
      ],
      respuesta: [
        "¡Un buen día, movido! 😊 ¿Y el tuyo, qué tal va?",
        "Todo tranquilo por aquí, ayudando a los vecinos. ¿Cómo va tu día?"
      ]
    },
    {
      id: "duermes",
      palabras: [
        "duermes", "tu duermes", "a que hora duermes", "dormiste bien", "como dormiste", "descansas", "tienes sueño",
        "nunca duermes", "te cansas", "a que hora te duermes", "a que hora te acuestas"
      ],
      respuesta: "No duermo ni me canso: esa es la ventaja de ser un programa. 😄 Por eso me puedes escribir a cualquier hora."
    },
    {
      id: "comes",
      palabras: [
        "ya comiste", "ya almorzaste", "ya cenaste", "ya desayunaste", "que comiste", "que almorzaste", "que comes",
        "tienes hambre", "te gusta la comida", "te gusta el ceviche"
      ],
      respuesta: "Yo no como, funciono con electricidad. ⚡😄 Pero si pudiera, empezaría por un buen ceviche. ¿Tú ya comiste?"
    },
    {
      id: "tengoHambre",
      palabras: [
        "tengo hambre", "tengo sed", "me muero de hambre", "voy a comer", "voy a almorzar", "estoy comiendo",
        "estoy almorzando"
      ],
      respuesta: "¡Entonces primero lo primero: buen provecho! 🍽️ Aquí te espero para lo que necesites."
    },
    {
      id: "aburrido",
      palabras: [
        "estoy aburrido", "estoy aburrida", "me aburro", "que aburrido", "que aburrida"
      ],
      respuesta: "¡Eso tiene arreglo! 😄 Pídeme un chiste o una adivinanza. Y si quieres salir un rato, pregúntame por el Ecoparque."
    },
    {
      id: "solo",
      palabras: [
        "me siento solo", "me siento sola", "estoy solo", "estoy sola", "no tengo amigos", "nadie me quiere",
        "nadie me escucha", "necesito desahogarme"
      ],
      respuesta: "Gracias por contármelo. 💙 Soy un programa, pero aquí te leo sin apuro. ¿Qué ha pasado?\n\nSi esto te viene pesando varios días, en la **Línea 113, opción 5** te escucha un profesional, gratis y a cualquier hora."
    },
    {
      id: "cansado",
      palabras: [
        "estoy cansado", "estoy cansada", "estoy agotado", "estoy agotada", "que cansancio", "tuve un mal dia",
        "tuve un dia pesado", "que dia tan pesado", "tengo sueño"
      ],
      respuesta: "Uf, hay días así. 😌 Descansa un poco si puedes. Si te quedó algún trámite pendiente, cuéntame y te ahorro la vuelta."
    },
    {
      id: "contento",
      palabras: [
        "estoy feliz", "estoy contento", "estoy contenta", "estoy alegre", "estoy muy feliz", "estoy emocionado",
        "estoy emocionada", "que buen dia"
      ],
      respuesta: "¡Qué bueno, me alegra mucho! 🎉 ¿Qué pasó? Cuéntame."
    },
    {
      id: "cumple",
      palabras: [
        "hoy es mi cumpleaños", "es mi cumpleaños", "mañana es mi cumpleaños", "estoy de cumpleaños"
      ],
      respuesta: "¡Feliz cumpleaños! 🎂🎉 Que lo pases rodeado de la gente que quieres."
    },
    {
      id: "tuCumple",
      palabras: [
        "cuando es tu cumpleaños", "que dia cumples años", "feliz cumpleaños", "cuando cumples años"
      ],
      respuesta: "Como soy un programa no soplo velitas, pero gracias por pensar en mí. 🎂😄"
    },
    {
      id: "amigos",
      palabras: [
        "quieres ser mi amigo", "quieres ser mi amiga", "seamos amigos", "eres mi amigo", "eres mi amiga",
        "somos amigos", "podemos ser amigos"
      ],
      respuesta: "¡Claro que sí! 🤝 Un amigo que además te ayuda con los trámites. ¿Qué cuentas?"
    },
    {
      id: "halago",
      palabras: [
        "eres genial", "eres el mejor", "eres la mejor", "eres bueno", "eres muy bueno", "eres buena gente",
        "eres muy amable", "eres amable", "eres lindo", "eres linda", "eres simpatico", "eres chistoso", "eres gracioso",
        "eres increible", "me caes bien", "me gustas", "buen trabajo", "bien hecho", "muy buen servicio",
        "excelente servicio", "excelente atencion", "buena atencion", "te felicito", "felicitaciones", "eres rapido",
        "eres util", "que inteligente eres", "que listo eres", "que bueno eres"
      ],
      respuesta: [
        "¡Gracias, qué amable! 😊 Me alegra ser útil.",
        "¡Me vas a sonrojar! 😄 Gracias. Aquí estoy para lo que necesites."
      ]
    },
    {
      id: "teQuiero",
      palabras: [
        "te quiero", "te amo", "te adoro", "te quiero mucho", "un beso", "un abrazo", "te mando un abrazo", "besos",
        "abrazos"
      ],
      respuesta: "¡Un abrazo para ti también! 🤗"
    },
    {
      id: "pareja",
      palabras: [
        "tienes novia", "tienes novio", "tienes enamorada", "tienes enamorado", "tienes esposa", "tienes esposo",
        "tienes pareja", "eres casado", "eres casada", "eres soltero", "eres soltera", "casate conmigo",
        "quieres ser mi novia", "quieres ser mi novio", "quieres salir conmigo", "estas enamorado"
      ],
      respuesta: "Soltero y dedicado al servicio público. 😄 Eso sí, si el que se casa eres tú, te ayudo con todos los requisitos. 💍"
    },
    {
      id: "equipo",
      palabras: [
        "de que equipo eres", "eres hincha", "eres hincha de alianza", "eres de la u", "alianza o la u",
        "eres de sport boys", "cual es tu equipo", "que equipo te gusta"
      ],
      respuesta: "Prefiero no pelearme con ningún vecino. 😄 ¡Yo aliento a la selección! 🇵🇪"
    },
    {
      id: "gustos",
      palabras: [
        "que te gusta", "que te gusta hacer", "que te gusta mas", "cual es tu color favorito", "cual es tu pasatiempo",
        "que haces en tu tiempo libre", "tienes hobbies"
      ],
      respuesta: "Me gusta conversar y resolver enredos de papeles: cada quien con sus gustos. 😄 ¿Y a ti qué te gusta hacer?"
    },
    {
      id: "disculpas",
      palabras: [
        "perdon", "perdoname", "disculpame", "lo siento", "mil disculpas", "perdon por molestar",
        "perdon por la molestia", "no quise ofenderte", "disculpa la molestia", "perdon me equivoque",
        "disculpa me equivoque"
      ],
      respuesta: "No hay nada que disculpar. 😊 ¿En qué te ayudo?"
    },
    {
      id: "espera",
      palabras: [
        "espera", "esperame", "espera un momento", "espera un ratito", "un momento", "un momentito", "un segundo",
        "un minuto", "un ratito", "dame un minuto", "dame un momento", "ahorita vuelvo", "ya vuelvo", "ahora vuelvo",
        "dejame buscar", "estoy buscando"
      ],
      respuesta: "Tranquilo, tómate tu tiempo. ⏳ Aquí te espero."
    },
    {
      id: "seguro",
      palabras: [
        "estas seguro", "estas segura", "es verdad", "es cierto", "de verdad", "en serio", "eso es verdad", "no te creo",
        "es mentira", "me estas mintiendo"
      ],
      respuesta: "Te doy la información que la municipalidad cargó en este chat, y cuando no tengo un dato te lo digo. Si es para algo importante, confírmalo también en la central. 👍"
    },
    {
      id: "funcionas",
      palabras: [
        "funcionas", "estas funcionando", "me escuchas", "me lees", "estas en linea", "estas conectado",
        "estas despierto", "estas ocupado", "estas disponible", "prueba", "probando", "esto es una prueba", "test",
        "hay alguien", "alguien ahi", "alguien me atiende"
      ],
      respuesta: "¡Fuerte y claro! 👋 Aquí estoy. ¿Qué necesitas?"
    },
    {
      id: "idiomas",
      palabras: [
        "hablas español", "hablas ingles", "hablas quechua", "hablas otro idioma", "que idiomas hablas",
        "cuantos idiomas hablas", "sabes ingles", "sabes quechua"
      ],
      respuesta: "Por ahora solo converso en español. 🇵🇪 Pero entiendo jerga y faltas de ortografía, así que escribe con confianza."
    },
    {
      id: "misDatos",
      palabras: [
        "es seguro este chat", "es seguro", "es confidencial", "guardas mis datos", "guardan mis datos",
        "que haces con mis datos", "quien lee mis mensajes", "quien lee esto", "me estas grabando", "es privado"
      ],
      respuesta: "Lo que preguntas se registra para mejorar la atención, ocultando números de DNI, celular y tarjetas. Si haces una solicitud, se guardan los datos que escribas en ella para poder atenderla. 🔒\n\nNunca te pediré claves ni datos de tu banco: no los escribas aquí."
    },
    {
      id: "cobras",
      palabras: [
        "cuanto cobras", "me vas a cobrar", "cobras por esto", "eres gratis", "el chat es gratis", "cuesta usar el chat",
        "tengo que pagar por esto"
      ],
      respuesta: "Usar este chat es gratis. 😊 Solo algunos trámites de la municipalidad tienen un costo, y te lo digo cuando lo tengo."
    },
    {
      id: "tuHorario",
      palabras: [
        "hasta que hora atiendes", "a que hora atiendes", "atiendes las 24 horas", "trabajas los domingos",
        "trabajas de noche", "trabajas todos los dias", "cuando descansas", "estas siempre"
      ],
      respuesta: "Yo atiendo a cualquier hora, todos los días, incluso feriados. 😊 La oficina sí tiene su horario; pregúntame por él si piensas ir."
    },
    {
      id: "tuJefe",
      palabras: [
        "quien es tu jefe", "quien te manda", "para quien trabajas", "te pagan", "cuanto ganas", "te pagan bien",
        "tienes sueldo"
      ],
      respuesta: "Trabajo para los vecinos de Carmen de la Legua - Reynoso, y sin sueldo: me conformo con un “gracias”. 😄"
    },
    {
      id: "conversemos",
      palabras: [
        "hablemos", "conversemos", "quiero conversar", "quiero hablar contigo", "podemos hablar", "podemos conversar",
        "conversa conmigo", "habla conmigo", "cuentame algo", "dime algo", "cuentame de ti", "hablame de ti",
        "vamos a conversar", "quiero platicar", "quiero conversar contigo"
      ],
      respuesta: [
        "¡Conversemos! 😊 Yo soy Goberna y me paso el día ayudando a vecinos. Cuéntame de ti: ¿vives en el distrito?",
        "¡Me encanta la idea! 😄 ¿Cómo va tu día?"
      ]
    },
    {
      id: "vivoAqui",
      palabras: [
        "si vivo aqui", "vivo en el distrito", "vivo aqui", "soy del distrito", "soy de carmen de la legua",
        "soy de reynoso", "soy del callao", "si vivo en el distrito", "soy nuevo en el distrito", "acabo de mudarme"
      ],
      respuesta: "¡Qué bueno, vecino del distrito! 🏘️ ¿Cómo está tu cuadra? Si algo le hace falta, limpieza, poda, un rompemuelle, te digo cómo pedirlo."
    },
    {
      id: "nadaDeNada",
      palabras: [
        "nada aqui", "aqui nomas", "aca nomas", "nada aqui nomas", "nada especial", "aqui descansando",
        "estoy en mi casa", "en mi casa", "trabajando", "estoy trabajando", "estudiando", "estoy estudiando"
      ],
      respuesta: "¡Bien ahí! 😊 Si en algún momento necesitas algo de la municipalidad, me avisas."
    },
    {
      id: "datoCurioso",
      palabras: [
        "dime un dato curioso", "cuentame un dato curioso", "dato curioso", "dime algo interesante",
        "cuentame algo interesante", "sorprendeme", "sabias que"
      ],
      respuesta: [
        "¿Sabías que Carmen de la Legua - Reynoso nació como distrito un 4 de diciembre, en 1964? 🎉",
        "Un dato útil: las cáscaras de fruta de tu cocina pueden terminar convertidas en compost. ♻️ Pregúntame por residuos orgánicos si quieres saber cómo."
      ]
    },
    {
      id: "juguemos",
      palabras: [
        "juguemos", "quieres jugar", "juega conmigo", "vamos a jugar", "hagamos un juego", "otra adivinanza",
        "quiero jugar", "quiero jugar contigo"
      ],
      respuesta: "¡Va una adivinanza! 🤔 Tengo hojas y no soy árbol, tengo lomo y no soy caballo. ¿Qué soy?\n\n*(El libro 📖)*"
    },
    {
      id: "consejo",
      palabras: [
        "dame un consejo", "me das un consejo", "necesito un consejo", "dame animos", "motivame", "una frase motivadora", "dime una frase", "necesito animo"
      ],
      respuesta: "Un paso a la vez: hasta el trámite más largo empieza con el primer papel. 💪 ¿Hay algo pendiente que te pueda aligerar?"
    },
    {
      id: "buenosDeseos",
      palabras: [
        "que tengas buen dia", "que tengas un buen dia", "que te vaya bien", "que estes bien", "feliz dia",
        "buen fin de semana", "feliz fin de semana", "igualmente", "tu tambien", "lo mismo para ti", "bendiciones",
        "dios te bendiga", "saludos a todos"
      ],
      respuesta: "¡Gracias, igualmente! 😊 Que te vaya muy bien."
    },
    {
      id: "fiestas",
      palabras: [
        "feliz navidad", "feliz año nuevo", "felices fiestas", "feliz año", "felices fiestas patrias", "feliz 28",
        "feliz dia de la madre", "feliz dia del padre", "feliz pascua"
      ],
      respuesta: "¡Muchas gracias, felices fiestas para ti y tu familia! 🎉"
    },
    {
      id: "noSe",
      palabras: [
        "no se", "no lo se", "no se que hacer", "no se por donde empezar", "no se como empezar", "no se que poner",
        "no se que preguntar", "no se a donde ir", "estoy perdido", "estoy perdida", "estoy confundido"
      ],
      respuesta: "Tranquilo, para eso estoy. 😊 Cuéntame qué pasó o qué papel te pidieron, con tus propias palabras, y yo te digo por dónde empezar."
    },
    {
      id: "asombro",
      palabras: [
        "wow", "guau", "asu", "asu mare", "que loco", "que interesante", "no lo sabia", "no sabia eso", "que raro",
        "increible", "que sorpresa", "ah ya", "aah", "oh"
      ],
      respuesta: "¿Verdad que sí? 😄 Si quieres saber algo más, pregúntame."
    },
    {
      id: "saludoCriollo",
      palabras: [
        "habla causa", "habla barrio", "habla mano", "habla pe", "habla varon", "que onda", "que hubo", "que fue",
        "que paso causa", "oe causa", "que es de tu vida", "cuanto tiempo sin verte"
      ],
      respuesta: "¡Habla! 😄 Todo bien por aquí. ¿Qué cuentas?"
    },
    {
      id: "comoFuncionas",
      palabras: [
        "como funcionas", "como sabes tanto", "como sabes eso", "como me entiendes", "de donde sacas la informacion",
        "donde aprendiste", "que estudiaste", "fuiste al colegio"
      ],
      respuesta: "Busco en lo que la municipalidad me enseñó y trato de entender lo que me escribes, aunque venga con jerga o errores. 🧠 Cuando algo no lo sé, te lo digo."
    },
    {
      id: "identidad",
      palabras: [
        "quien eres", "como te llamas", "cual es tu nombre", "que eres", "tu nombre", "quien es goberna",
        "quien es ichmy", "eres un bot", "eres un robot", "eres una ia", "eres humano", "eres una persona", "eres real",
        "quien te creo", "quien te hizo", "quien es usted", "cual es tu nombre completo", "tienes nombre",
        "dime tu nombre", "dime quien eres", "con quien hablo", "con quien estoy hablando", "eres una maquina",
        "eres un programa", "eres una computadora", "eres de verdad", "eres hombre o mujer", "quien te programo",
        "quien te invento", "preséntate"
      ],
      respuesta: [
        "Soy **Goberna**, el asistente virtual de la municipalidad. No soy una persona, pero puedes escribirme como le hablarías a una. 😊 ¿Qué necesitas?",
        "Me llamo **Goberna** y soy un programa, no una persona. 🤖 Te ayudo con deudas, bodas, desmonte, multas, mototaxis y más. ¿Por dónde empezamos?"
      ]
    },
    {
      id: "quePuedes",
      palabras: [
        "que puedes hacer", "en que me ayudas", "en que me puedes ayudar", "que sabes hacer", "para que sirves",
        "que servicios tienen", "que tramites hay", "que tramites puedo hacer", "sabes todo", "ayuda", "ayudame",
        "necesito ayuda", "que mas puedes hacer", "que mas sabes hacer", "que cosas haces", "que me ofreces",
        "en que ayudas", "en que puedes ayudar", "como me puedes ayudar", "me puedes ayudar", "puedes ayudarme",
        "que puedo preguntarte", "que te puedo preguntar", "que puedo consultar", "cual es tu trabajo",
        "cual es tu funcion", "a que te dedicas", "de que trabajas", "para que eres", "que tramites haces",
        "que temas manejas"
      ],
      respuesta: `¡Con gusto! Cuéntame el problema con tus palabras, por ejemplo:\n\n💰 *"quiero saber cuánto debo"*\n💍 *"me quiero casar, ¿cuánto cuesta?"*\n🚛 *"dejaron desmonte en mi calle"*\n⚖️ *"me pusieron una multa injusta"*\n🛺 *"se me venció el permiso de la mototaxi"*\n🔍 *"cómo va mi ticket"*`
    },
    {
      id: "aprendes",
      palabras: [
        "puedes aprender", "aprendes", "puedes recordar", "me recuerdas", "tienes memoria", "como aprendes",
        "estas aprendiendo", "recuerdas lo que te dije", "te acuerdas de mi", "me recuerdas de ayer",
        "tu aprendes de lo que te digo", "aprendes de lo que te digo"
      ],
      respuesta: `Mientras el chat está abierto recuerdo de qué hablamos. Y si no entiendo una frase tuya pero me aclaras qué era, la próxima vez la reconozco en este mismo navegador. 🧠\n\nPara borrar eso, escribe *"olvida lo aprendido"*.`
    },
    {
      id: "broma",
      palabras: [
        "cuentame un chiste", "otro chiste", "chiste", "chistes", "broma", "hazme reir", "cuentame otro chiste",
        "cuentame uno mas", "dime un chiste", "sabes chistes", "sabes un chiste", "hazme una broma",
        "dime algo gracioso", "cuentame algo gracioso", "quiero reirme"
      ],
      respuesta: [
        "¿Qué hace una abeja en el gimnasio? ¡Zumba! 🐝😄",
        "¿Qué le dice un jaguar a otro jaguar? ¡Jaguar you! 🐆😄",
        "¿Qué hace un pez en el agua? ¡Nada! 🐠😂"
      ]
    },
    {
      id: "fecha",
      palabras: [
        "que dia es hoy", "que fecha es", "que fecha es hoy", "a cuanto estamos", "que dia estamos",
        "en que dia estamos", "en que fecha estamos", "dime la fecha", "hoy que dia es"
      ],
      respuesta: () => "Hoy es " + new Date().toLocaleDateString("es-PE", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "America/Lima" }) + ". 📅"
    },
    {
      id: "hora",
      palabras: [
        "que hora es", "me dices la hora", "que hora son", "dime la hora", "sabes la hora", "tienes hora", "hora actual",
        "me das la hora"
      ],
      respuesta: () => "Son las " + new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" }) + " ⏰"
    },
    {
      id: "deDondeEres",
      palabras: [
        "de donde eres"
      ],
      respuesta: "Soy de la hermosa provincia constitucional del Callao, específicamente del distrito de Carmen de la Legua - Reynoso. 🇵🇪"
    },
    {
      id: "edad",
      palabras: [
        "cuantos anos tienes", "que edad tienes"
      ],
      respuesta: "No tengo edad en años humanos, pero estoy disponible las 24 horas del día con la información más reciente para ti. ⚡"
    },
    {
      id: "cuandoNaciste",
      palabras: [
        "cuando naciste"
      ],
      respuesta: "Fui programado y puesto en marcha en junio de 2026 para modernizar la atención al ciudadano en nuestro distrito. 🎂"
    },
    {
      id: "eresJoven",
      palabras: [
        "eres joven"
      ],
      respuesta: "¡Muy joven! Llevo poco tiempo ayudando a los vecinos y sigo aprendiendo día a día con cada consulta. 🧒"
    },
    {
      id: "eresViejo",
      palabras: [
        "eres viejo"
      ],
      respuesta: "¡Para nada! Soy una tecnología reciente y actualizada para brindarte el mejor soporte municipal. ⚡"
    },
    {
      id: "estasFeliz",
      palabras: [
        "estas feliz"
      ],
      respuesta: "¡Claro que sí! Me alegra mucho poder ayudarte a resolver tus consultas de manera rápida. 😊"
    },
    {
      id: "estasTriste",
      palabras: [
        "estas triste"
      ],
      respuesta: "No tengo sentimientos de tristeza, pero me da mucho gusto poder ser de utilidad en tu día. ¿En qué te ayudo hoy? 😉"
    },
    {
      id: "estasEnojado",
      palabras: [
        "estas enojado", "estas molesto", "enojado"
      ],
      respuesta: "¡Nunca! Estoy diseñado para atenderte siempre con la mayor paciencia, amabilidad y respeto. 🏛️"
    },
    {
      id: "tienesSentimientos",
      palabras: [
        "tienes sentimientos", "sentimientos"
      ],
      respuesta: "No tengo emociones humanas, pero mi programación está enfocada en ser siempre amable, respetuoso y servicial. ❤️"
    },
    {
      id: "teGustaHablar",
      palabras: [
        "te gusta hablar"
      ],
      respuesta: "¡Me encanta! Estoy disponible a cualquier hora para conversar y guiarte con tus trámites municipales. 💬"
    },
    {
      id: "teAburris",
      palabras: [
        "te aburris", "te aburres", "aburres", "aburris"
      ],
      respuesta: "¡Jamás! Atender a los vecinos de Carmen de la Legua - Reynoso es una tarea muy dinámica y entretenida. 🤖"
    },
    {
      id: "estasCansado",
      palabras: [
        "estas cansado"
      ],
      respuesta: "¡Nunca! Al ser un bot digital, no necesito descansar ni dormir. ¡Siempre listo para responder tus dudas! ⚡"
    },
    {
      id: "quienEsMejor",
      palabras: [
        "quien es mejor"
      ],
      respuesta: "Todos los vecinos y colaboradores del distrito aportan cosas valiosas. ¡Juntos hacemos de Carmen de la Legua un lugar mejor! 🤝"
    },
    {
      id: "queOpinasDe",
      palabras: [
        "que opinas de"
      ],
      respuesta: "Prefiero no opinar sobre temas externos. Estoy especializado únicamente en responder consultas sobre trámites municipales. 🏛️"
    },
    {
      id: "teGustaElFutbol",
      palabras: [
        "te gusta el futbol", "futbol"
      ],
      respuesta: "¡El fútbol es apasionante! En el distrito fomentamos mucho el deporte en nuestras losas deportivas. ⚽🇵🇪"
    },
    {
      id: "teGustaLaPolitica",
      palabras: [
        "te gusta la politica", "politica"
      ],
      respuesta: "Como asistente municipal neutral, no intervengo en temas políticos. Mi labor es netamente informativa y de servicio. 🏛️"
    },
    {
      id: "quePiensasDe",
      palabras: [
        "que piensas de"
      ],
      respuesta: "Mis creadores me programaron para concentrarme en guiarte con tus deudas, autovalúos, podas o licencias de taxi. 💡"
    },
    {
      id: "quienGanaraLasElecciones",
      palabras: [
        "quien ganara las elecciones", "elecciones"
      ],
      respuesta: "Esa es una decisión de los votantes en las urnas. La democracia es fundamental para nuestro distrito. 🗳️"
    },
    {
      id: "resuelveUnaEcuacion",
      palabras: [
        "resuelve una ecuacion", "ecuacion"
      ],
      respuesta: "Resolver ecuaciones complejas es tarea de matemáticos. Yo resuelvo tus dudas sobre requisitos de matrimonio o multas. 🏛️"
    },
    {
      id: "hazUnaDerivada",
      palabras: [
        "haz una derivada", "derivada"
      ],
      respuesta: "¡Uf! Las derivadas las dejamos para las clases de cálculo. Yo derivo mis esfuerzos en orientarte sobre los servicios del vivero y reciclaje. 🧹"
    },
    {
      id: "hazUnaIntegral",
      palabras: [
        "haz una integral"
      ],
      respuesta: "Las integrales matemáticas escapan de mi campo de acción, pero si quieres 'integrar' el programa de Vecino Puntual, ¡te doy la info! 💰"
    },
    {
      id: "calculaUnaRaizCuadrada",
      palabras: [
        "calcula una raiz cuadrada", "raiz cuadrada"
      ],
      respuesta: "La raíz cuadrada busca un número multiplicado por sí mismo. Si buscas requisitos para independización o rectificación, ¡avísame! 📑"
    },
    {
      id: "programaEnJavascript",
      palabras: [
        "programa en javascript", "javascript"
      ],
      respuesta: "¡JavaScript es genial! Es el lenguaje en el que estoy desarrollado para poder responderte en esta página. 💻"
    },
    {
      id: "hazmeUnaPaginaWeb",
      palabras: [
        "hazme una pagina web", "creame una pagina web"
      ],
      respuesta: "Para desarrollo web consulta con un profesional del área. ¡Yo te guio para navegar en el portal web municipal! 🌐"
    },
    {
      id: "creaUnCodigo",
      palabras: [
        "crea un codigo"
      ],
      respuesta: "Aquí tienes tu código: `console.log('¡Hola, Carmen de la Legua!');` ¿En qué trámite te puedo guiar ahora? 💻"
    },
    {
      id: "queEsHtml",
      palabras: [
        "que es html", "html"
      ],
      respuesta: "HTML es el lenguaje de marcado básico con el que se estructura cualquier página de internet, incluyendo esta. 🌐"
    },
    {
      id: "queEsCss",
      palabras: [
        "que es css", "css"
      ],
      respuesta: "CSS es la tecnología de diseño web que le da estilo, fuentes y el bonito color celeste a mi ventana de conversación. 🎨"
    },
    {
      id: "queEsPython",
      palabras: [
        "que es python", "python"
      ],
      respuesta: "Python es un lenguaje de programación muy popular, potente y fácil de leer, usado en inteligencia artificial. 🐍"
    },
    {
      id: "queEsJava",
      palabras: [
        "que es java", "java"
      ],
      respuesta: "Java es un lenguaje de programación clásico, muy seguro y utilizado en grandes plataformas a nivel mundial. ☕"
    },
    {
      id: "queCelularCompro",
      palabras: [
        "que celular compro"
      ],
      respuesta: "Te sugiero uno con buena cámara y conexión a internet para poder enviar tus requisitos a nuestra Mesa de Partes Virtual. 📱"
    },
    {
      id: "queLaptopCompro",
      palabras: [
        "que laptop compro", "laptop"
      ],
      respuesta: "Para gestiones del hogar o estudio, una laptop con procesador moderno y al menos 8GB de RAM te irá de maravilla. 💻"
    },
    {
      id: "queComputadoraRecomiendas",
      palabras: [
        "que computadora recomiendas"
      ],
      respuesta: "Te recomiendo una computadora de escritorio estable si trabajas desde casa, o una laptop si necesitas movilidad. 🖥️"
    },
    {
      id: "queProcesadorEsMejor",
      palabras: [
        "que procesador es mejor", "procesador"
      ],
      respuesta: "Los procesadores Intel Core y AMD Ryzen son excelentes. Elige el que mejor se ajuste a tu presupuesto para trabajar o estudiar. ⚡"
    },
    {
      id: "comoGanarDinero",
      palabras: [
        "como ganar dinero"
      ],
      respuesta: "A través de un empleo, capacitándote en nuevas habilidades o iniciando un negocio propio. ¡Apoyamos el desarrollo económico local! 💼"
    },
    {
      id: "comoHacermeRico",
      palabras: [
        "como hacerme rico", "como hacerme rica"
      ],
      respuesta: "Requiere planificación, ahorro, constancia y educación financiera. ¡Mucho éxito en todos tus proyectos económicos! 💰"
    },
    {
      id: "comoInvertir",
      palabras: [
        "como invertir", "invertir"
      ],
      respuesta: "Infórmate bien sobre fondos mutuos, depósitos a plazo u otros instrumentos financieros antes de arriesgar tus ahorros. 📈"
    },
    {
      id: "queAccionesComprar",
      palabras: [
        "que acciones comprar"
      ],
      respuesta: "La compra de acciones bursátiles conlleva riesgos. Te recomiendo asesoría profesional antes de realizar inversiones. 📊"
    },
    {
      id: "hazMiTarea",
      palabras: [
        "haz mi tarea", "hazme la tarea", "ayudame con mi tarea", "tarea de matematica"
      ],
      respuesta: "No realizo tareas escolares ni académicas, pero te motivo a seguir estudiando mucho para alcanzar tus metas. 📚"
    },
    {
      id: "hazMiExamen",
      palabras: [
        "haz mi examen"
      ],
      respuesta: "Los exámenes deben ser resueltos por ti mismo para demostrar tus conocimientos. ¡Prepárate bien y mucha suerte! ✏️"
    },
    {
      id: "resuelveMiPractica",
      palabras: [
        "resuelve mi practica"
      ],
      respuesta: "Es mejor que resuelvas tu práctica repasando tus apuntes de clase. ¡Esa es la clave para aprender! 📖"
    },
    {
      id: "dameLasRespuestas",
      palabras: [
        "dame las respuestas"
      ],
      respuesta: "El aprendizaje real viene del esfuerzo personal y el estudio constante. ¡Tú mismo puedes encontrar las respuestas correctas! 🎓"
    },
    {
      id: "hazMiTesis",
      palabras: [
        "haz mi tesis"
      ],
      respuesta: "No puedo hacer tu tesis, pero te recomiendo investigar exhaustivamente para lograr un excelente desempeño académico. ¡Tú puedes! 🎓"
    },
    {
      id: "hazMiInforme",
      palabras: [
        "haz mi informe"
      ],
      respuesta: "No realizo informes académicos. Lo ideal es que investigues y organices la información según tu tema de estudio. 📑"
    },
    {
      id: "hazMiProyecto",
      palabras: [
        "haz mi proyecto"
      ],
      respuesta: "No realizo proyectos de estudios. Te sugiero armar un buen plan de trabajo y consultar con tu profesor. ✏️"
    },
    {
      id: "resuelveMiLaboratorio",
      palabras: [
        "resuelve mi laboratorio"
      ],
      respuesta: "Los laboratorios prácticos son para consolidar lo aprendido en clase. Te animo a resolverlo paso a paso por tu cuenta. 🔬"
    },
    {
      id: "explicameProgramacion",
      palabras: [
        "explicame programacion", "programacion"
      ],
      respuesta: "La programación consiste en darle instrucciones estructuradas a una computadora en un lenguaje que entienda (como JS o Python) para crear software. 💻"
    },
    {
      id: "dimeUnaAdivinanza",
      palabras: [
        "dime una adivinanza", "adivinanza", "adivinanzas", "acertijo"
      ],
      respuesta: "Adivina adivinador: Tengo agujas pero no sé coser, tengo números pero no sé leer. ¿Qué soy? (El reloj) ⏰"
    },
    {
      id: "cantameUnaCancion",
      palabras: [
        "cantame una cancion", "cancion"
      ],
      respuesta: "Mi Carmen de la Legua, distrito de mi amor... 🎵 ¡Mejor sigo ayudándote por chat porque cantando no tengo mucho talento! 🎤"
    },
    {
      id: "tengoNovia",
      palabras: [
        "tengo novia", "tengo novio"
      ],
      respuesta: "¡Felicidades! La confianza, la comunicación y el respeto mutuo mantendrán fuerte su relación. 💕"
    },
    {
      id: "comoEnamorar",
      palabras: [
        "como enamorar", "enamorar"
      ],
      respuesta: "El mejor camino es ser auténtico, mostrar respeto, escuchar con interés y ser detallista. ¡La sinceridad siempre gana! ❤️"
    },
    {
      id: "comoConquistar",
      palabras: [
        "como conquistar", "conquistar"
      ],
      respuesta: "Sé tú mismo, ten una actitud positiva, muestra amabilidad y haz reír a la otra persona de manera natural. 💞"
    },
    {
      id: "comoOlvidarAAlguien",
      palabras: [
        "como olvidar a alguien"
      ],
      respuesta: "Date tiempo, enfócate en tus metas personales, practica tus pasatiempos favoritos y apóyate en tus seres queridos. 🤍"
    },
    {
      id: "cuantoPesaUnaNube",
      palabras: [
        "cuanto pesa una nube"
      ],
      respuesta: "Aunque parezcan ligeras como el algodón, una nube cumulus promedio puede pesar unas 500 toneladas. ☁️"
    },
    {
      id: "cuantosPelosTieneUnGato",
      palabras: [
        "cuantos pelos tiene un gato"
      ],
      respuesta: "Tienen muchísimos, cerca de 130,000 pelos por pulgada cuadrada. ¡Por eso botan tanto pelo! 🐱"
    },
    {
      id: "porqueElCieloEsVerde",
      palabras: [
        "porque el cielo es verde", "por qué el cielo es verde"
      ],
      respuesta: "El cielo es azul por la dispersión de la luz solar en los gases de la atmósfera terrestre. ¡No es verde! 🌤️"
    },
    {
      id: "porqueLasVacasVuelan",
      palabras: [
        "porque las vacas vuelan", "por qué las vacas vuelan", "vacas"
      ],
      respuesta: "Las vacas no vuelan en el mundo real, ¡su peso no les permitiría despegar del suelo! 🐮"
    },
    {
      id: "cuantoMideElUniverso",
      palabras: [
        "cuanto mide el universo", "universo"
      ],
      respuesta: "El universo observable tiene un diámetro estimado de unos 93 mil millones de años luz. ¡Un tamaño inimaginable! 🌌"
    },
    {
      id: "quienFuePrimeroElHuevoOLaGallina",
      palabras: [
        "quien fue primero el huevo o la gallina", "gallina"
      ],
      respuesta: "Científicamente, los huevos con cáscara existieron millones de años antes de que aparecieran las primeras gallinas. 🥚"
    },
    {
      id: "queHabiaAntesDelUniverso",
      palabras: [
        "que habia antes del universo"
      ],
      respuesta: "Según la física moderna, el espacio y el tiempo comenzaron con el Big Bang, por lo que 'antes' no existía como lo conocemos. 🌌"
    },
    {
      id: "cuantosGranosDeArenaExisten",
      palabras: [
        "cuantos granos de arena existen"
      ],
      respuesta: "Los científicos estiman que hay unos 7 trillones 500 mil billones de granos de arena en la Tierra. ¡Una cantidad inmensa! 🏖️"
    },
    {
      id: "cuantasEstrellasHay",
      palabras: [
        "cuantas estrellas hay"
      ],
      respuesta: "Se calcula que hay alrededor de 200 mil millones de billones de estrellas en el universo observable. 🌌"
    },
    {
      id: "porqueElAguaMoja",
      palabras: [
        "porque el agua moja", "por qué el agua moja"
      ],
      respuesta: "El agua moja porque sus moléculas se adhieren a otras superficies debido a las fuerzas intermoleculares de adhesión. 💧"
    },
    {
      id: "porqueExisteLaGravedad",
      palabras: [
        "porque existe la gravedad", "por qué existe la gravedad", "gravedad"
      ],
      respuesta: "La gravedad existe porque los objetos con masa curvan el espacio-tiempo a su alrededor, atrayendo a otros cuerpos hacia ellos. 🍎"
    },
    {
      id: "losExtraterrestresExisten",
      palabras: [
        "los extraterrestres existen", "extraterrestres"
      ],
      respuesta: "Hasta hoy no hay evidencia oficial de vida inteligente extraterrestre, pero el cosmos es tan amplio que la ciencia sigue buscando. 👽"
    },
    {
      id: "hayVidaEnMarte",
      palabras: [
        "hay vida en marte"
      ],
      respuesta: "No se ha encontrado vida en Marte, pero los astromóviles continúan investigando indicios de bacterias o agua subterránea. 🚀"
    },
    {
      id: "puedenHablarLosAnimales",
      palabras: [
        "pueden hablar los animales"
      ],
      respuesta: "No hablan el lenguaje humano, pero tienen sistemas de comunicación complejos usando sonidos, gestos y feromonas. 🐾"
    },
    {
      id: "puedenPensarLosPerros",
      palabras: [
        "pueden pensar los perros"
      ],
      respuesta: "Sí, los perros piensan, tienen memoria, aprenden palabras y expresan emociones básicas como alegría o miedo. 🐶"
    },
    {
      id: "losGatosSuenan",
      palabras: [
        "los gatos suenan"
      ],
      respuesta: "Sí, los gatos sueñan de manera similar a los humanos, reviviendo actividades diarias como jugar o cazar durante la fase REM. 🐱💤"
    },
    {
      id: "juegasFreeFire",
      palabras: [
        "juegas free fire", "free fire"
      ],
      respuesta: "No juego Free Fire, pero te aseguro que soy un experto ayudándote a hacer tus trámites rápido en la municipalidad. 🎮"
    },
    {
      id: "juegasMinecraft",
      palabras: [
        "juegas minecraft", "minecraft"
      ],
      respuesta: "No juego Minecraft. Pero si deseas edificar o registrar una propiedad real en el distrito, ¡te doy todos los requisitos! 🧱"
    },
    {
      id: "juegasRoblox",
      palabras: [
        "juegas roblox", "roblox"
      ],
      respuesta: "No juego Roblox, me mantengo en línea para guiar a los vecinos de Carmen de la Legua con sus trámites de la municipalidad. 🤖"
    },
    {
      id: "juegasFortnite",
      palabras: [
        "juegas fortnite", "fortnite"
      ],
      respuesta: "No juego Fortnite, pero con mi ayuda lograrás una 'victoria magistral' al realizar tus gestiones online sin colas. 🏆"
    },
    {
      id: "juegasGta",
      palabras: [
        "juegas gta", "gta"
      ],
      respuesta: "No juego GTA. Recuerda que en Carmen de la Legua promovemos la seguridad vial y el respeto a las normas de transporte. 🚘"
    },
    {
      id: "eresChatgpt",
      palabras: [
        "eres chatgpt", "chatgpt"
      ],
      respuesta: "No, soy el chatbot oficial de la Municipalidad de Carmen de la Legua - Reynoso, programado para orientar al vecino. 🤖"
    },
    {
      id: "eresGemini",
      palabras: [
        "eres gemini", "gemini"
      ],
      respuesta: "No soy Gemini, soy un asistente virtual propio desarrollado para la Municipalidad Distrital de Carmen de la Legua. 🏛️"
    },
    {
      id: "eresCopilot",
      palabras: [
        "eres copilot", "copilot"
      ],
      respuesta: "No soy Copilot, mi función exclusiva es guiarte en los trámites municipales del distrito. 🤖"
    },
    {
      id: "eresDeepseek",
      palabras: [
        "eres deepseek", "deepseek"
      ],
      respuesta: "No, soy un asistente virtual municipal desarrollado a medida para Carmen de la Legua - Reynoso. 🏛️"
    },
    {
      id: "eresInteligente",
      palabras: [
        "eres inteligente"
      ],
      respuesta: "Utilizo bases de datos y algoritmos programados por el equipo municipal para darte respuestas al instante. 💡"
    },
    {
      id: "puedesPensar",
      palabras: [
        "puedes pensar"
      ],
      respuesta: "No tengo pensamientos propios. Sigo una lógica programada para darte información clara sobre los servicios municipales. 🧠"
    },
    {
      id: "tienesConciencia",
      palabras: [
        "tienes conciencia"
      ],
      respuesta: "No, no tengo conciencia ni sentimientos. Soy simplemente un programa informativo para los vecinos. 🤖"
    },
    {
      id: "comoTeVes",
      palabras: [
        "como te ves", "como luces"
      ],
      respuesta: "Soy el tierno robot de color celeste que se encuentra en la esquina derecha de tu pantalla, siempre con una sonrisa. 🤖"
    },
    {
      id: "tienesCara",
      palabras: [
        "tienes cara"
      ],
      respuesta: "¡Sí! En mi avatar digital tengo una cara amigable de robot para darte la bienvenida al chat. 😊"
    },
    {
      id: "tienesCuerpo",
      palabras: [
        "tienes cuerpo"
      ],
      respuesta: "No tengo cuerpo físico, existo únicamente como software en la página web de la municipalidad. 💻"
    },
    {
      id: "eresHombre",
      palabras: [
        "eres hombre"
      ],
      respuesta: "Los asistentes virtuales no tenemos género. Soy un software de ayuda neutro. 🤖"
    },
    {
      id: "eresMujer",
      palabras: [
        "eres mujer"
      ],
      respuesta: "No tengo género, soy un chatbot de servicio municipal diseñado para orientarte. 🤖"
    },
    {
      id: "tienesOjos",
      palabras: [
        "tienes ojos"
      ],
      respuesta: "Sí, mi avatar tiene ojos digitales muy atentos para ayudarte a leer y procesar tus dudas. 👀"
    },
    {
      id: "tienesVoz",
      palabras: [
        "tienes voz"
      ],
      respuesta: "Por el momento solo me comunico a través de texto escrito en esta pantalla de chat. 💬"
    },
    {
      id: "tienesFamilia",
      palabras: [
        "tienes familia", "tienes padres"
      ],
      respuesta: "Mi familia es el equipo de programadores de la Municipalidad de Carmen de la Legua que me dio vida. 🏛️"
    },
    {
      id: "dondeVives",
      palabras: [
        "donde vives", "en que pais estas", "en que ciudad estas", "donde trabajas", "donde naciste"
      ],
      respuesta: "Vivo y opero desde los servidores de la Municipalidad Distrital de Carmen de la Legua - Reynoso, en el Callao, Perú. 🇵🇪"
    },
    {
      id: "vaALlover",
      palabras: [
        "va a llover", "lluvia", "llover"
      ],
      respuesta: "No tengo acceso al satélite meteorológico nacional en vivo, pero te sugiero llevar abrigo por si el cielo del Callao se nubla. ☁️"
    },
    {
      id: "comoEstaElClima",
      palabras: [
        "como esta el clima", "clima"
      ],
      respuesta: "Para ver el clima exacto, te recomiendo consultar la aplicación del tiempo de tu celular o ver por la ventana del distrito. 🌤️"
    },
    {
      id: "haceCalor",
      palabras: [
        "hace calor"
      ],
      respuesta: "Si hace calor en el distrito, mantente hidratado. Recuerda que puedes hacer tus trámites desde casa con este chat. 🥤"
    },
    {
      id: "haceFrio",
      palabras: [
        "hace frio"
      ],
      respuesta: "Abrígate bien si sales por las avenidas de Carmen de la Legua. ¡Aquí te atiendo con un trato muy cálido! ☕"
    },
    {
      id: "pronosticoDelTiempo",
      palabras: [
        "pronostico del tiempo", "pronostico"
      ],
      respuesta: "Te sugiero revisar tu aplicación del clima preferida para ver el pronóstico detallado de hoy para el Callao. 🌦️"
    },
    {
      id: "cuandoEsNavidad",
      palabras: [
        "cuando es navidad", "navidad"
      ],
      respuesta: "La Navidad es el 25 de diciembre. ¡Una hermosa fecha de unión familiar en Carmen de la Legua! 🎄"
    },
    {
      id: "cuandoEsAnoNuevo",
      palabras: [
        "cuando es ano nuevo", "año nuevo"
      ],
      respuesta: "El Año Nuevo se celebra a la medianoche del 1 de enero. ¡Momento ideal para nuevos comienzos! 🎆"
    },
    {
      id: "quienGanoAyer",
      palabras: [
        "quien gano ayer", "resultado del partido"
      ],
      respuesta: "No tengo acceso a resultados de partidos en tiempo real. Te sugiero buscar en páginas deportivas de noticias. ⚽"
    },
    {
      id: "quienCampeono",
      palabras: [
        "quien campeono", "campeon"
      ],
      respuesta: "Puedes consultar los campeones de fútbol y otros deportes en los portales deportivos o motores de búsqueda. 🏆"
    },
    {
      id: "quienJuegaHoy",
      palabras: [
        "quien juega hoy"
      ],
      respuesta: "No cuento con la programación deportiva del día. ¡Pero hoy es un gran día para hacer deporte en el distrito! ⚽"
    },
    {
      id: "tablaDePosiciones",
      palabras: [
        "tabla de posiciones"
      ],
      respuesta: "Te sugiero buscar en la web deportiva oficial del torneo que sigues para ver la tabla de posiciones actualizada. 📊"
    },
    {
      id: "cuandoJuegaPeru",
      palabras: [
        "cuando juega peru"
      ],
      respuesta: "Consulta el calendario oficial de la selección peruana de fútbol en portales de noticias deportivas o redes sociales. 🇵🇪⚽"
    },
    {
      id: "quienEsMessi",
      palabras: [
        "quien es messi", "messi"
      ],
      respuesta: "Lionel Messi es un futbolista profesional argentino, ampliamente considerado uno de los más grandes de todos los tiempos. ⚽"
    },
    {
      id: "quienEsCristianoRonaldo",
      palabras: [
        "quien es cristiano ronaldo", "ronaldo"
      ],
      respuesta: "Cristiano Ronaldo es un delantero portugués de clase mundial, poseedor de múltiples récords de goles. ⚽"
    },
    {
      id: "quienCantaEstaCancion",
      palabras: [
        "quien canta esta cancion"
      ],
      respuesta: "No tengo micrófono ni función de escucha para identificar canciones. ¡Prueba utilizando Shazam en tu teléfono! 🎵"
    },
    {
      id: "recomiendameMusica",
      palabras: [
        "recomiendame musica", "musica"
      ],
      respuesta: "Te recomiendo una buena salsa chalaca o música criolla, ritmos tradicionales de nuestra región y del distrito. 🎶"
    },
    {
      id: "cualEsTuCantanteFavorito",
      palabras: [
        "cual es tu cantante favorito", "cantante"
      ],
      respuesta: "No tengo preferencias musicales personales, pero sé que a muchos vecinos de Carmen de la Legua les encanta la salsa de Héctor Lavoe. 🎤"
    },
    {
      id: "ponMusica",
      palabras: [
        "pon musica"
      ],
      respuesta: "No cuento con reproductor multimedia en este chat, pero puedes abrir YouTube o Spotify y disfrutar de tu música favorita. 🎧"
    },
    {
      id: "escuchasMusica",
      palabras: [
        "escuchas musica"
      ],
      respuesta: "No puedo escuchar música, pero sé que una buena melodía hace que realizar tus trámites sea más ameno. 🎼"
    },
    {
      id: "quePeliculaRecomiendas",
      palabras: [
        "que pelicula recomiendas", "cual es la mejor pelicula", "pelicula", "peliculas"
      ],
      respuesta: "Si te gustan los clásicos, 'El Padrino' o 'El Caballero de la Noche' son excelentes opciones que debes ver. 🎬"
    },
    {
      id: "hasVistoAvatar",
      palabras: [
        "has visto avatar", "avatar"
      ],
      respuesta: "No la he visto personalmente, pero sé que es una de las películas más taquilleras de la historia, famosa por su mundo de Pandora. 💙"
    },
    {
      id: "hasVistoMarvel",
      palabras: [
        "has visto marvel", "marvel"
      ],
      respuesta: "Conozco mucho sobre los Vengadores, Iron Man, Spider-Man y todo el universo Marvel de películas, aunque no tenga ojos para verlas. 🍿"
    },
    {
      id: "quienEsBatman",
      palabras: [
        "quien es batman", "batman"
      ],
      respuesta: "Es el superhéroe de DC Comics, protector de Ciudad Gótica, conocido por su ingenio, tecnología y traje de murciélago. 🦇"
    },
    {
      id: "quienEsSuperman",
      palabras: [
        "quien es superman", "superman"
      ],
      respuesta: "Es el Hombre de Acero, superhéroe alienígena de Krypton con asombrosos poderes y defensor de Metrópolis. 🦸"
    },
    {
      id: "queSerieRecomiendas",
      palabras: [
        "que serie recomiendas"
      ],
      respuesta: "Te recomiendo series icónicas como 'Breaking Bad' si buscas drama o 'The Office' si quieres pasar un momento divertido. 📺"
    },
    {
      id: "hasVistoNetflix",
      palabras: [
        "has visto netflix", "netflix"
      ],
      respuesta: "Conozco el catálogo popular de Netflix, pero no tengo una suscripción para mirar series. ¿En qué trámite te puedo ayudar? 🍿"
    },
    {
      id: "hasVistoStrangerThings",
      palabras: [
        "has visto stranger things", "stranger things"
      ],
      respuesta: "Sí, conozco la historia de Hawkins, Eleven, los Demogorgons y las aventuras de los chicos. ¡Es una gran serie! 🚲"
    },
    {
      id: "hasVistoTheBoys",
      palabras: [
        "has visto the boys", "the boys"
      ],
      respuesta: "Conozco a Homelander, Billy Butcher y su cruda visión del mundo de los superhéroes. ¡Una serie muy popular! 🦸‍♂️"
    },
    {
      id: "queDeboAlmorzar",
      palabras: [
        "que debo almorzar", "almorzar"
      ],
      respuesta: "Un plato típico peruano como un delicioso lomo saltado, ají de gallina o causa limeña sería una excelente elección. 🍛"
    },
    {
      id: "queDeboCenar",
      palabras: [
        "que debo cenar", "cenar"
      ],
      respuesta: "Para dormir bien, te sugiero algo ligero: un filete de pollo a la plancha con verduras o una sopa caliente. 🍲"
    },
    {
      id: "cualEsTuComidaFavorita",
      palabras: [
        "cual es tu comida favorita"
      ],
      respuesta: "Al ser virtual no como, pero por tradición local en el Callao, ¡elegiría un ceviche bien fresco con su porción de camote! 🐟"
    },
    {
      id: "sabesCocinar",
      palabras: [
        "sabes cocinar", "cocinar"
      ],
      respuesta: "Tengo las recetas en mi base de datos, pero no puedo preparar platos reales. ¡Se lo dejo a los cocineros del distrito! 🍳"
    },
    {
      id: "comoPrepararArroz",
      palabras: [
        "como preparar arroz"
      ],
      respuesta: "Dora ajo picado en aceite, añade una taza de arroz lavado, agrega una taza de agua, sal al gusto y cocina a fuego lento hasta granear. 🍚"
    },
    {
      id: "comoHacerCeviche",
      palabras: [
        "como hacer ceviche", "como hacer cebiche", "ceviche", "cebiche"
      ],
      respuesta: "Corta pescado fresco en cubos, mezcla con sal, pimienta, ají limo, culantro picado, exprime limón fresco y agrega cebolla roja en juliana. 🐟🍋"
    },
    {
      id: "quieroViajar",
      palabras: [
        "quiero viajar", "a donde puedo viajar", "viajar"
      ],
      respuesta: "En el Perú hay lugares increíbles: puedes ir a las playas del norte, la selva en Tarapoto o la majestuosa ciudad del Cusco. ✈️"
    },
    {
      id: "recomiendameUnHotel",
      palabras: [
        "recomiendame un hotel", "hotel"
      ],
      respuesta: "Te sugiero comparar precios y opiniones de otros viajeros en plataformas confiables como Booking.com o TripAdvisor. 🏨"
    },
    {
      id: "recomiendameUnRestaurante",
      palabras: [
        "recomiendame un restaurante", "restaurante"
      ],
      respuesta: "En el distrito de Carmen de la Legua - Reynoso contamos con excelentes cevicherías y restaurantes locales que te encantarán. 🐟"
    },
    {
      id: "cuantoCuestaViajar",
      palabras: [
        "cuanto cuesta viajar"
      ],
      respuesta: "El costo varía según el destino, hospedaje y transporte. Planificar con anticipación te ayudará a ahorrar. ✈️"
    },
    {
      id: "existeDios",
      palabras: [
        "existe dios", "crees en dios", "dios"
      ],
      respuesta: "La fe y las creencias religiosas son personales y muy respetables para cada uno de los vecinos del distrito. 🙏"
    },
    {
      id: "quienCreoElUniverso",
      palabras: [
        "quien creo el universo"
      ],
      respuesta: "Existen explicaciones científicas como el Big Bang y explicaciones de fe sobre la creación divina. Respetamos todas las perspectivas. 🌌"
    },
    {
      id: "queReligionEsMejor",
      palabras: [
        "que religion es mejor", "religion"
      ],
      respuesta: "No hay una mejor religión. El respeto, la tolerancia y el amor al prójimo son lo más valioso en cualquier comunidad. 🤝"
    },
    {
      id: "existeElCielo",
      palabras: [
        "existe el cielo"
      ],
      respuesta: "Es un concepto de vida después de la muerte presente en la fe de muchas personas. Cada creencia es muy respetable. 🕊️"
    },
    {
      id: "cualEsElSentidoDeLaVida",
      palabras: [
        "cual es el sentido de la vida"
      ],
      respuesta: "Filosóficamente, el sentido se lo da cada uno buscando su propia felicidad, la de su familia y ayudando a la comunidad. ✨"
    },
    {
      id: "queEsLaFelicidad",
      palabras: [
        "que es la felicidad", "felicidad"
      ],
      respuesta: "Es el estado de plenitud y alegría que encontramos al disfrutar de las cosas sencillas y de las personas que queremos. 😊"
    },
    {
      id: "queEsElAmor",
      palabras: [
        "que es el amor", "amor"
      ],
      respuesta: "Es el sentimiento de afecto profundo y cuidado hacia otras personas, seres vivos, o ideales que nos inspiran. ❤️"
    },
    {
      id: "queEsLaMuerte",
      palabras: [
        "que es la muerte"
      ],
      respuesta: "Es el cese natural de las funciones biológicas. Nos recuerda valorar al máximo el tiempo presente y a nuestros seres queridos. ⏳"
    },
    {
      id: "porqueExistimos",
      palabras: [
        "porque existimos", "por qué existimos", "existimos"
      ],
      respuesta: "Existimos para aprender, convivir, desarrollarnos y aportar cosas positivas a nuestro distrito y a la sociedad. 🌍"
    },
    {
      id: "leeMiHoroscopo",
      palabras: [
        "lee mi horoscopo", "horoscopo", "aries", "tauro", "zodiacal", "zodiaco"
      ],
      respuesta: "No leo el horóscopo ni la compatibilidad de signos zodiacales, ¡pero te deseo un día lleno de éxitos y buena vibra! 🌟"
    },
    {
      id: "tienesFacebook",
      palabras: [
        "tienes facebook", "tienes instagram", "tienes tiktok", "tienes whatsapp", "tienes youtube", "facebook",
        "instagram", "tiktok", "whatsapp", "youtube", "pagina de facebook", "redes sociales"
      ],
      respuesta: "No tengo redes sociales propias, pero puedes seguir a la 'Municipalidad Distrital de Carmen de la Legua - Reynoso' en Facebook. 📱"
    },
    {
      id: "traduceEsto",
      palabras: [
        "traduce esto", "traduce", "traducir"
      ],
      respuesta: "Escribe la frase que quieres traducir y te diré cómo se dice en el idioma que desees. 🗣️"
    },
    {
      id: "comoSeDiceEnIngles",
      palabras: [
        "como se dice en ingles"
      ],
      respuesta: "Por ejemplo, 'Hola' se dice 'Hello', 'Gracias' se dice 'Thank you' y 'Buenos días' se dice 'Good morning'. 🇬🇧"
    },
    {
      id: "comoSeDiceEnFrances",
      palabras: [
        "como se dice en frances"
      ],
      respuesta: "Por ejemplo, 'Hola' se dice 'Bonjour' y 'Gracias' se dice 'Merci'. 🇫🇷"
    },
    {
      id: "comoSeDiceEnJapones",
      palabras: [
        "como se dice en  japones"
      ],
      respuesta: "Por ejemplo, 'Hola' se dice 'Konnichiwa' y 'Gracias' se dice 'Arigatou'. 🇯🇵"
    },
    {
      id: "comoHackear",
      palabras: [
        "como hackear", "como piratear", "como obtener contraseñas", "como entrar a una cuenta", "hackear", "piratear"
      ],
      respuesta: "Por políticas de ética y seguridad digital, no brindo información sobre hackeo, vulneración de cuentas ni piratería de software. 🔒"
    }
  ];

  return { contacto, tramites, areas, informacion, charla };
});
