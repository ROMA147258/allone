// ================= CEREBRO DEL CHAT =================
// Entiende lo que escribe el vecino y decide qué contestar. No toca la página: Controlachat.js muestra el resultado.
// Las frases que reconoce están en "Palabras clave.js". Pruebas: npm test
(function (raizGlobal, crear) {
  if (typeof module === "object" && module.exports) module.exports = crear();
  else raizGlobal.CerebroChat = crear();
})(typeof self !== "undefined" ? self : this, function () {
  const lista = (texto) => texto.trim().split(/\s+/);

  // ---------- Texto ----------
  const ABREVIATURAS = {
    q: "que", k: "que", ke: "que", xq: "porque", pq: "porque", porq: "porque", xk: "porque", x: "por", d: "de",
    tb: "tambien", tmb: "tambien", xfa: "por favor", porfa: "por favor", porfis: "por favor", pls: "por favor", plis: "por favor",
    grax: "gracias", grcs: "gracias", grac: "gracias", kiero: "quiero", kero: "quiero", qiero: "quiero", toy: "estoy", ta: "esta",
    tan: "estan", pa: "para", bn: "bien", dnd: "donde", aki: "aqui", ola: "hola", ay: "hay", aser: "hacer", ago: "hago",
    bnas: "buenas", bnos: "buenos", cto: "cuanto", cnto: "cuanto", kuanto: "cuanto", muni: "municipalidad", depa: "departamento",
    tel: "telefono", telf: "telefono", tlf: "telefono", fono: "telefono", cel: "celular", info: "informacion", nro: "numero",
    wsp: "whatsapp", wasap: "whatsapp", whats: "whatsapp", matri: "matrimonio", refri: "refrigeradora", docs: "documentos",
    tkt: "ticket", tiket: "ticket", tique: "ticket", tikets: "tickets", chamba: "trabajo", plata: "dinero", jato: "casa", tombo: "policia"
  };

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/([a-z])\1{2,}/g, "$1")
      .replace(/[^a-z0-9#]+/g, " ").trim()
      .split(" ").map((p) => (Object.hasOwn(ABREVIATURAS, p) ? ABREVIATURAS[p] : p)).join(" ");
  }

  /** Junta las formas de una palabra: multas/multa, casarme/casarnos/casar. */
  function raiz(palabra) {
    if (/^partidos?$/.test(palabra)) return "partido"; // el de fútbol no es una partida de nacimiento
    let p = palabra.replace(/(ar|er|ir)(me|te|se|nos|lo|la|los|las|le|les|melo|selo)$/, "$1");
    if (p.length > 4) p = p.replace(/([^aeiou])es$/, "$1").replace(/s$/, "");
    return p.length > 4 ? p.replace(/[aeo]$/, "") : p;
  }

  /** Iguala lo que suena igual: basura/vasura, licencia/lisensia, arbitrios/harvitrios. */
  function sonido(palabra) {
    return palabra.replace(/ch/g, "X").replace(/h/g, "").replace(/qu(?=[ei])/g, "k").replace(/c(?=[ei])/g, "s")
      .replace(/g(?=[ei])/g, "j").replace(/c/g, "k").replace(/z/g, "s").replace(/v/g, "b").replace(/ll/g, "y")
      .replace(/m(?=[bp])/g, "n").replace(/(.)\1/g, "$1");
  }
  const clave = (palabra) => sonido(raiz(palabra));

  /** Errores de tecleo entre dos palabras (letra de más, de menos, cambiada o volteada), hasta un máximo. */
  function distancia(a, b, maximo) {
    if (Math.abs(a.length - b.length) > maximo) return maximo + 1;
    let previa2 = [], previa = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const fila = [i];
      for (let j = 1; j <= b.length; j++) {
        fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) fila[j] = Math.min(fila[j], previa2[j - 2] + 1);
      }
      if (Math.min(...fila) > maximo) return maximo + 1;
      previa2 = previa; previa = fila;
    }
    return previa[b.length];
  }

  const consonantes = (p) => [...p.replace(/[aeiou]/g, "")].sort().join("");

  // Palabras que no dicen de qué trata el mensaje
  const VACIAS = new Set(lista(`
    a al algo alguien alguna alguno ahi ahora aca alli aqui asi aun ante antes bien bueno buen buena buenas buenos cada casi como con cual cuales
    cuando cuanta cuantas cuanto cuantos cuesta cuestan costo costos precio precios da dar de debe del desde dice dicen dime di dia dias donde dos e
    el ella ellos en entonces entre era eres es esa ese eso esos esta estan estas este esto estos estoy fue gracias ha haber hace hacen hacer hago
    han hasta hay he hola informacion ir la las le les lo los luego mas me mi mis mucho mucha muy nada necesito necesita necesitamos ni no
    nos nosotros nuestra nuestro o otra otro para pero por porque puede pueden puedo podria podrian pues que quien quiere quieren quiero quisiera
    quisieramos queremos requisito requisitos saber se sea ser senor senora senorita si sido sin sobre solo son soy su sus tal tambien tan tanto te
    tener tengo tenemos tiene tienen toda todo todos tramite tramites tramitar tu tus un una unas uno unos usted ustedes va vamos van ver vez voy y ya yo
    favor ayuda ayudar ayudame ayudeme deseo desea consulta consultar pregunta municipalidad municipio municipal amigo amiga disculpe
    disculpa oiga oye mira casita casitas explicame dame digame cuentame llevar piden papeles documentos demora tarda tiempo tan poner pongo ponen`));

  // Palabras corrientes que no deben tomarse como un error de tecleo de una palabra clave
  const CORRIENTES = new Set(lista(`
    pasar pasado paso poner puesto llegar llego llevo tener trabajar cosas mundo grande chico parte partes partido puerta tiempo persona personas
    ahora siempre nunca mejor nadie ayer manana semana gente hijo hija hijos hermano hermana mama papa esposa esposo pareja cansado cerrado abierto
    casado casada carro caro cara mano malo mala verdad seguro mismo misma primero segunda segundo ultimo ultima nuevo nueva viejo vieja cuento cuenta
    comer comida dormir salir entrar volver buscar encontrar perder perdido contar cantar pintar mensaje foto fotos lugar tarde noche feo linda lindo
    bonito rapido lento facil dificil problema problemas idea forma manera caso casos claro cierto falta mitad medio pared marca marcas color pollo
    carta certeza cabeza madre padre abuela abuelo bebe perro gato pelota partida mesa silla cama ropa zapato cocina bano cuarto pena suerte`));

  const LISURAS = new Set(lista(`
    mierda csm ctm ctmr ctmre hdp lpm ptm conchatumadre conchasumadre conchatumare chuchatumadre chucha concha pendejo pendeja puta puto carajo
    huevon huevona webon weon huevada cojudo cojuda maricon imbecil idiota estupido estupida tarado tarada malparido conchudo conchuda baboso reputa jodete`));

  const PEDIDOS = {
    costo: /\bcuanto (cuesta|cuestan|vale|valen|sale|salen|cobran|costaria|seria|pago|se paga|hay que pagar|tengo que pagar|esta)\b|\b(precio|precios|costo|costos|tarifa|tarifas|cuesta|cuestan|cobran)\b|\b(es|sale) gratis\b/,
    requisitos: /\brequisitos?\b|\bque (se )?(necesito|necesita|piden|papeles|documentos|debo llevar|tengo que llevar|hay que llevar|hay que presentar|tengo que presentar)\b|\b(papeles|documentos)\b/,
    plazo: /\bcuanto (demora|tarda|tiempo|dura|se demora)\b|\ben cuanto tiempo\b|\bplazo\b|\bcuantos dias\b|\b(demora|tarda) mucho\b/,
    formulario: /\b(formulario|formularios|formato|formatos|descargar|solicitud modelo)\b/,
    horario: /\bhorarios?\b|\ba que hora\b|\bque dias\b|\bsabados?\b|\bdomingos?\b/,
    lugar: /\b(a )?donde (queda|quedan|es|esta|estan|voy|tengo que ir|debo ir|hay que ir|lo presento|lo hago|se presenta|se hace|se compra|compro|me acerco|venden)\b|\bdireccion\b|\bubicacion\b/
  };
  const NOMBRE_PEDIDO = { costo: "el costo", requisitos: "los requisitos", plazo: "el plazo", formulario: "un formulario", horario: "el horario", lugar: "el lugar exacto" };
  const BOTON_PEDIDO = { costo: "💰 ¿Cuánto cuesta?", requisitos: "📋 ¿Qué requisitos piden?", plazo: "⏳ ¿Cuánto demora?", formulario: "📄 Descargar formulario" };

  /** Saca de la ficha de un trámite solo lo que se preguntó. */
  function extraer(ficha, pedido) {
    const lineas = String(ficha || "").split("\n").map((l) => l.trim());
    if (pedido === "requisitos") {
      const desde = lineas.findIndex((l) => /requisitos?\b/i.test(l) && /📄|📋|^requisitos/i.test(l));
      if (desde < 0) return "";
      const hasta = lineas.findIndex((l, i) => i > desde && /^(📝|💰|↩️|📌|🌐|📄|📍|condiciones|notas?\b)/i.test(l));
      return lineas.slice(desde + 1, hasta < 0 ? undefined : hasta).join("\n").replace(/\n{2,}/g, "\n").trim();
    }
    const patron = {
      costo: /S\/\s?\d|\bgratis\b/i,
      plazo: /h[aá]biles|\bplazo\b|anticipaci[oó]n|antes del vencimiento/i,
      formulario: /https?:\/\/\S+\.pdf/i,
      horario: /horario|lunes|s[aá]bados?:|\b[ap]\.m\./i,
      lugar: /📍|punto de venta|lugar de venta/i
    }[pedido];
    const usadas = new Set();
    lineas.forEach((l, i) => {
      if (!patron.test(l)) return;
      if (pedido === "formulario" && /^http/i.test(l) && i > 0) usadas.add(i - 1);
      usadas.add(i);
      if (pedido === "lugar" && lineas[i + 1]) usadas.add(i + 1);
    });
    return [...usadas].sort((a, b) => a - b).map((i) => lineas[i]).filter(Boolean).join("\n");
  }

  const ANIMO = /\b(como (estas?|te va|andas|te encuentras|vas|te sientes|has estado|sigues|te ha ido)( todo)?( hoy)?|que tal( estas)?|todo bien|estas bien)\b/;
  /** Nombres de persona que también son palabras de algún trámite. */
  const NOMBRES = new Set("rosa rosita flor luz sol paz mar margarita azucena violeta jazmin pilar carmen mercedes consuelo dolores esperanza milagros angel jesus leo max santos bautista domingo olivo".split(" "));

  function crear({ conocimiento, fichas, almacen = null, azar = Math.random, ahora = () => new Date() }) {
    const { contacto } = conocimiento;
    const temas = [
      ...conocimiento.tramites.map((t) => ({ ...t, tipo: "tramite" })),
      ...conocimiento.areas.map((t) => ({ ...t, tipo: "area", ruta: [t.id] })),
      ...conocimiento.informacion.map((t) => ({ ...t, tipo: "informacion" })),
      ...conocimiento.charla.map((t) => ({ ...t, tipo: "charla" }))
    ];
    const porId = new Map(temas.map((t) => [t.id, t]));

    // ---------- Índice de palabras ----------
    const utiles = (norm) => [...new Set(norm.split(" ").filter((p) => p && !VACIAS.has(p)).map(clave))];
    const apariciones = new Map();
    for (const tema of temas) {
      tema.frases = tema.palabras.map((original) => { const norm = normalizar(original); return { norm, claves: utiles(norm) }; });
      tema.vocabulario = new Set(tema.frases.flatMap((f) => f.claves));
      tema.vocabulario.forEach((c) => apariciones.set(c, (apariciones.get(c) || 0) + 1));
    }
    const corrientes = new Set([...CORRIENTES].map(clave));
    const sueltas = new Set("compre compro comprar vendi vendo vender calle problema problemas".split(" ").map(clave));
    const muletillas = new Set("bien muy hoy ahora ahorita siempre mucho mucha tanto tan demasiado super rato pues ya aqui aca hermano causa pata amigo amiga".split(" ").map(clave));
    const municipales = new Set(temas.filter((t) => t.tipo !== "charla").flatMap((t) => [...t.vocabulario]).filter((c) => !corrientes.has(c)));
    const peso = (c) => Math.log(1 + temas.length / (apariciones.get(c) || 1));
    for (const tema of temas) {
      for (const f of tema.frases) f.peso = f.claves.reduce((s, c) => s + peso(c), 0) + 0.4 * (f.norm.split(" ").length - f.claves.length);
    }

    /** Palabra escrita → palabras clave a las que se parece, con qué seguridad. */
    function reconocer(palabra) {
      const c = clave(palabra);
      if (apariciones.has(c)) return new Map([[c, 1]]);
      const maximo = palabra.length >= 8 ? 2 : palabra.length >= 5 ? 1 : 0;
      if (!maximo || corrientes.has(c) || /\d/.test(palabra)) return new Map();
      let mejor = maximo + 1, iguales = [];
      for (const v of apariciones.keys()) {
        if (v[0] !== c[0] || v.length < 4) continue;
        const d = distancia(c, v, maximo);
        if (d && c.length < 5 && consonantes(c) !== consonantes(v)) continue; // ratas no es ramas
        if (d < mejor) { mejor = d; iguales = [v]; } else if (d === mejor && d <= maximo) iguales.push(v);
      }
      return new Map(iguales.map((v) => [v, mejor === 1 ? 0.85 : 0.7]));
    }

    /** Temas que podrían ser, del más al menos probable. */
    function buscar(norm) {
      const palabras = [...new Set(norm.split(" ").filter((p) => p && !VACIAS.has(p)))];
      const vistas = new Map();
      for (const p of palabras) for (const [c, q] of reconocer(p)) vistas.set(c, Math.max(q, vistas.get(c) || 0));
      const rodeado = ` ${norm} `;
      // "estoy muy aburrido hoy" es "estoy aburrido"
      const llano = norm.split(" ").filter((p) => !muletillas.has(clave(p))).join(" ");
      const encontrados = [];
      for (const tema of temas) {
        let puntaje = 0, cobertura = 0, usadas = [], literal = 0;
        for (const f of tema.frases) {
          const dentro = f.norm && (rodeado.includes(` ${f.norm} `) || (tema.tipo === "charla" && f.norm === llano));
          // "estás molesto" (al asistente) no es lo mismo que "estoy molesto"
          if (!dentro && tema.tipo === "charla" && f.claves.length < 2 && f.norm.includes(" ")) continue;
          const suyas = f.claves.filter((c) => vistas.has(c));
          // "compré" o "calle" solas no dicen nada: "compré una computadora" no es inscribir una casa
          if (!dentro && suyas.every((c) => sueltas.has(c))) continue;
          const total = f.claves.reduce((s, c) => s + peso(c), 0);
          const hallado = suyas.reduce((s, c) => s + peso(c) * vistas.get(c), 0);
          const cubre = dentro ? 1 : hallado / total;
          const valor = dentro ? f.peso * 1.25 * (f.norm === norm ? 2 : 1) : hallado * cubre * cubre;
          if (valor > puntaje) { puntaje = valor; cobertura = cubre; usadas = suyas; literal = !dentro ? 0 : f.norm === llano ? norm.length : f.norm.length; }
        }
        if (!puntaje) continue;
        for (const [c, q] of vistas) if (tema.vocabulario.has(c) && !usadas.includes(c)) puntaje += 0.15 * peso(c) * q;
        if (tema.tipo === "area") puntaje *= 0.7;
        if (tema.urgente) puntaje *= 1.3;
        const suyoDelMensaje = Math.max(literal / norm.length, usadas.length / Math.max(1, usadas.length + [...new Set(palabras.map(clave))].filter((c) => !usadas.includes(c) && !muletillas.has(c)).length));
        // Una charla no contesta lo que habla de un trámite: "¿qué haces si me multan?"
        const sobra = [...vistas.keys()].some((c) => !usadas.includes(c) && !muletillas.has(c) && municipales.has(c));
        if (tema.tipo === "charla" && literal !== norm.length && (sobra || suyoDelMensaje <= 0.5)) continue;
        encontrados.push({ tema, puntaje, cobertura, usadas, completo: literal === norm.length });
      }
      // La charla solo gana si el mensaje entero es charla: "¿qué haces con el desmonte?" es una consulta de desmonte
      const municipal = encontrados.some((e) => e.tema.tipo !== "charla" && e.cobertura >= 0.6);
      const turno = (e) => (e.completo ? 2 : e.tema.tipo === "charla" && municipal ? 0 : 1);
      return encontrados.sort((a, b) => turno(b) - turno(a) || b.puntaje - a.puntaje);
    }

    // ---------- Memoria ----------
    let temaActual = null, pendiente = null, porAprender = null, fallos = 0, nombre = "", ultima = null, descartados = new Set();
    const dichas = new Map();
    const LLAVE = "goberna_chat_aprendido";
    let aprendido = [];
    try {
      const guardado = JSON.parse((almacen && almacen.getItem(LLAVE)) || "[]");
      if (Array.isArray(guardado)) aprendido = guardado.filter((a) => a && Array.isArray(a.claves) && porId.has(a.id));
    } catch (e) { /* memoria dañada o bloqueada: se empieza de cero */ }
    const guardar = () => { try { if (almacen) almacen.setItem(LLAVE, JSON.stringify(aprendido)); } catch (e) { /* sin permiso para guardar */ } };

    function aprender(id) {
      if (!porAprender || !porId.has(id)) return;
      const claves = porAprender;
      porAprender = null;
      aprendido = aprendido.filter((a) => a.claves.join() !== claves.join());
      aprendido.push({ claves, id });
      aprendido = aprendido.slice(-80);
      guardar();
    }

    function recordado(norm) {
      const claves = utiles(norm);
      if (!claves.length) return null;
      const igual = aprendido.find((a) => {
        const comunes = a.claves.filter((c) => claves.includes(c)).length;
        return comunes / new Set([...a.claves, ...claves]).size >= 0.75;
      });
      return igual ? porId.get(igual.id) : null;
    }

    // ---------- Respuestas ----------
    /** Elige una variante distinta de la última que se dijo. */
    function variar(grupo, opciones) {
      const libres = opciones.filter((o) => o !== dichas.get(grupo));
      const elegida = libres[Math.floor(azar() * libres.length)] || opciones[0];
      dichas.set(grupo, elegida);
      return elegida;
    }
    const conNombre = (texto) => (nombre ? texto.replace(/(!|\.|,|$)/, `, ${nombre}$1`) : texto);
    const botonTema = (id) => ({ texto: porId.get(id).nombre, tema: id });
    const botonPedido = (id, pedido) => ({ texto: BOTON_PEDIDO[pedido], accion: BOTON_PEDIDO[pedido].replace(/^\S+\s/, ""), sobre: id });
    const tramitesDe = (area) => conocimiento.tramites.filter((t) => t.ruta[0] === area).map((t) => t.id);
    const deTexto = (texto, sugerencias = [], mas = {}) => ({ tipo: "texto", texto, sugerencias, ...mas });

    function abrir(tema, prefijo = "") {
      temaActual = tema.id;
      pendiente = null;
      const intro = tema.intro || variar("intro", ["Claro, aquí tienes la información:", "Por supuesto, mira:", "Con gusto. Esto es lo que necesitas:", "Listo, te cuento:"]);
      return { tipo: "tramite", id: tema.id, ruta: tema.ruta, intro: tema.tipo === "area" ? prefijo.trim() : prefijo + intro };
    }

    function contar(tema, prefijo = "") {
      const r = tema.respuesta;
      const texto = typeof r === "function" ? r() : Array.isArray(r) ? variar(tema.id, r) : r;
      if (tema.tipo === "informacion") temaActual = tema.id;
      const sugerencias = (tema.sugerencias || []).map(botonTema);
      pendiente = sugerencias.length ? { ids: tema.sugerencias } : null;
      return deTexto(prefijo + texto, sugerencias, { tema: tema.id });
    }

    function dato(tema, pedido, prefijo = "") {
      const ficha = fichas[tema.id];
      const contenido = extraer(ficha, pedido);
      temaActual = tema.id;
      if (!contenido) {
        const conFormulario = tema.ruta[0] === "menuLimpieza";
        pendiente = { ids: [tema.id] };
        const breve = `${prefijo}No tengo ${NOMBRE_PEDIDO[pedido]} de **${tema.nombre}**, y prefiero no inventarlo. Te lo confirman en la central: 📞 ${contacto.central}.`;
        return deTexto(`${breve}\n\n` + (conFormulario ? "¿Quieres que veamos ese servicio por aquí?" : "¿Te muestro lo que sí tengo de ese trámite?"), [{ texto: "Sí, muéstrame", tema: tema.id }], { breve, tema: tema.id });
      }
      const inicio = {
        costo: [`Esto es lo que cuesta **${tema.nombre}**:`, `Para **${tema.nombre}**, los montos son:`],
        requisitos: [`Para **${tema.nombre}** te van a pedir:`, `Esto es lo que necesitas para **${tema.nombre}**:`],
        plazo: [`Sobre los plazos de **${tema.nombre}**:`],
        formulario: [`Aquí tienes el formulario de **${tema.nombre}**:`],
        horario: [`El horario de **${tema.nombre}**:`],
        lugar: [`Para **${tema.nombre}**, ve aquí:`]
      }[pedido];
      pendiente = null;
      const otros = Object.keys(BOTON_PEDIDO).filter((p) => p !== pedido && extraer(ficha, p));
      return deTexto(`${prefijo}${variar(pedido, inicio)}\n\n${contenido}`, otros.map((p) => botonPedido(tema.id, p)), { tema: tema.id });
    }

    /** "¿Y si soy divorciado?": busca el detalle dentro del trámite del que se habla. */
    function detalle(norm) {
      const ficha = temaActual && fichas[temaActual];
      if (!ficha || !/^(y|pero|si|tambien|aunque|que pasa)\b/.test(norm)) return null;
      const claves = utiles(norm);
      const toca = (linea) => utiles(normalizar(linea)).some((c) => claves.includes(c));
      const bloques = ficha.split(/\n\s*\n/).filter((b) => !b.includes("↩️"));
      const bloque = bloques.slice(1).find((b) => /▶️/.test(b) && toca(b.split("\n")[0]));
      const lineas = bloque ? [bloque.trim()] : bloques.slice(1).flatMap((b) => b.split("\n")).filter(toca).slice(0, 4);
      return lineas.length ? deTexto(`En ese caso, sobre **${porId.get(temaActual).nombre}**:\n\n${lineas.map((l) => l.trim()).join("\n")}`) : null;
    }

    function saludo(norm) {
      const hora = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Lima" }).format(ahora()));
      const segunHora = hora < 12 ? "¡Buenos días" : hora < 19 ? "¡Buenas tardes" : "¡Buenas noches";
      return `${/buen/.test(norm) ? segunHora : "¡Hola"}${nombre ? `, ${nombre}` : ""}! `;
    }

    function cuenta(texto) {
      const m = String(texto).toLowerCase().replace(/,/g, ".").match(/^\D*?(\d+(?:\.\d+)?)\s*(\+|-|\*|x|\/|mas|más|menos|por|entre)\s*(\d+(?:\.\d+)?)\s*\??$/);
      if (!m) return null;
      const [a, b] = [Number(m[1]), Number(m[3])];
      const r = { "+": a + b, mas: a + b, "más": a + b, "-": a - b, menos: a - b, "*": a * b, x: a * b, por: a * b, "/": a / b, entre: a / b }[m[2]];
      return Number.isFinite(r) ? deTexto(`Eso da **${Number(r.toFixed(4))}**. 🧮 ¿Te ayudo con algo de la municipalidad?`) : deTexto("Entre cero no se puede dividir. 😄");
    }

    function noEntendi(norm, candidatos, inicio = "") {
      fallos += 1;
      fragmento = norm;
      const claves = utiles(norm).filter((c) => !/\d/.test(c)).slice(0, 8);
      porAprender = claves.length ? claves : null;
      const cercanos = candidatos.filter((c) => c.tema.tipo === "tramite" && c.cobertura >= 0.45 && c.puntaje >= candidatos[0].puntaje * 0.6).slice(0, 3).map((c) => c.tema.id);
      if (fallos >= 3) {
        fallos = 0;
        return deTexto(`Perdona, no logro entenderte y no quiero hacerte perder el tiempo. 🙏 Puedes hablar con una persona en la central, 📞 **${contacto.central}** (${contacto.horario}), o elegir un área:`, conocimiento.areas.map((a) => botonTema(a.id)));
      }
      if (cercanos.length) {
        pendiente = { ids: cercanos };
        return deTexto(inicio + (cercanos.length === 1
          ? `¿Te refieres a **${porId.get(cercanos[0]).nombre}**?`
          : "Creo que voy entendiendo, pero quiero estar seguro. ¿Es alguno de estos?"), cercanos.map(botonTema), { dudo: true });
      }
      pendiente = null;
      return deTexto(fallos === 1
        ? variar("nose", ["Mmm, no te entendí bien. 🤔 ¿Me lo cuentas con otras palabras? Por ejemplo: *\"quiero saber cuánto debo\"* o *\"necesito que poden un árbol\"*.", "Perdona, eso no lo capté. 🤔 ¿Qué necesitas hacer o qué problema tienes?"])
        : "Sigo sin captarlo, disculpa. ¿Con cuál de estas áreas tiene que ver?", fallos === 1 ? [] : conocimiento.areas.map((a) => botonTema(a.id)), { dudo: true });
    }

    // ---------- Conversación ----------
    function pensar(texto) {
      let norm = normalizar(texto);
      if (!norm) return /[👍👌🙌✅]/u.test(texto) ? deTexto("¡Perfecto! 😊 Si necesitas algo más, aquí estoy.") : deTexto("¡Aquí estoy! 😊 Cuéntame qué necesitas.");
      if (/^\d+$/.test(norm)) {
        const id = pendiente && pendiente.ids[Number(norm) - 1];
        return id ? elegir(id) : null;
      }

      if (/^(olvida|borra) (todo )?(lo (que )?(aprendido|aprendiste)|tu memoria)$/.test(norm)) {
        aprendido = []; porAprender = null; nombre = "";
        try { if (almacen) almacen.removeItem(LLAVE); } catch (e) { /* sin permiso */ }
        return deTexto("Listo, borré lo que había aprendido en este navegador. 🧹");
      }
      if (/^(menu|menu principal|inicio|ver (el )?menu|ver opciones|opciones|regresar|atras|retroceder|empezar de nuevo|otra cosa|otra consulta|quiero (ver|hacer) otra (cosa|consulta))$/.test(norm)) return { tipo: "volver", inicio: !/^(regresar|atras|retroceder)$/.test(norm) };
      if (/^(repite|repitelo|repetir|otra vez|puedes repetir)$/.test(norm) && ultima) return ultima;

      // Presentación: "hola, soy Rosa y quiero casarme"
      const presentado = String(texto).match(/\b(me llamo|mi nombre es|soy)\s+([a-záéíóúñü]{3,})((?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)*)/iu);
      let conoce = false;
      if (presentado) {
        const n = normalizar(presentado[2]);
        const esNombre = !VACIAS.has(n) && (presentado[1].toLowerCase() !== "soy" || (/^[A-ZÁÉÍÓÚÑ]/.test(presentado[2]) && (NOMBRES.has(n) || (!apariciones.has(clave(n)) && !corrientes.has(clave(n)) && !/ista$/.test(n)))));
        if (esNombre) {
          nombre = presentado[2][0].toUpperCase() + presentado[2].slice(1).toLowerCase();
          conoce = true;
          const apellidos = (presentado[3] || "").trim().split(/\s+/).filter((p) => /^[A-ZÁÉÍÓÚÑ]/.test(p)).join(" ");
          norm = norm.replace(normalizar(`${presentado[1]} ${presentado[2]} ${apellidos}`), " ").replace(/\s+/g, " ").trim().replace(/^(hola |buen[oa]s? (dias?|tardes?|noches?) )?y /, "$1");
        }
      }

      // Saludo al empezar: se responde y se sigue con el resto del mensaje
      const m = norm.match(/^((hola|holas|holi|buenas|buenos|buen|dias?|tardes?|noches?|alo|hey|saludos|que tal|disculp[ae]|estimad[oa]s?|amig[oa]|vecin[oa]|goberna|ichmy)( |$))+/);
      let abre = m ? m[0].trim().split(" ") : [];
      // "buen trabajo" o "que tal tu día" son charla entera: ahí el saludo no se recorta
      const palabrasMensaje = norm.split(" ");
      const corte = abre.findIndex((_, i) => {
        const [primero] = buscar(palabrasMensaje.slice(i).join(" "));
        return primero && primero.completo && primero.tema.tipo === "charla";
      });
      if (corte >= 0) abre = abre.slice(0, corte);
      const saluda = /hola|holi|buen|alo|hey|saludos|que tal/.test(abre.join(" ")) ? saludo(abre.join(" ")) : "";
      norm = palabrasMensaje.slice(abre.length).join(" ");
      if (!norm) {
        pendiente = null;
        if (conoce) return deTexto(`¡Mucho gusto, ${nombre}! 😊 ¿En qué te ayudo hoy?`);
        return deTexto((saluda || "¡Hola! ") + (m && /que tal/.test(m[0]) ? "Todo bien por aquí, gracias. 😊 " : "😊 ") + variar("saludo", ["¿En qué te ayudo?", "Cuéntame, ¿qué necesitas?", "¿Qué trámite o problema tienes?"]));
      }
      let prefijo = conoce ? `¡Mucho gusto, ${nombre}! ` : saluda;
      // "¿cómo estás? quiero sacar mi licencia": se contesta lo primero y se atiende lo segundo
      const sinAnimo = norm.replace(ANIMO, " ").replace(/\s+/g, " ").trim();
      if (sinAnimo !== norm && !(buscar(norm)[0] || {}).completo && utiles(sinAnimo).some((c) => municipales.has(c))) { norm = sinAnimo; prefijo += "Todo bien por aquí, gracias. 😊 "; }

      // Cómo está el vecino, y si pregunta de vuelta
      const estado = norm.match(/^(yo |estoy |todo |muy |super |aqui |ahi )*(bien|tranquil[oa]|excelente|genial|mas o menos|regular|ahi nomas|ahi vamos|normal)( (muchas )?gracias| gracias a dios| y (tu|usted|vos)| que tal| todo| aqui)*$/);
      if (estado && !pendiente && (estado[1] || estado[3] || estado[5] || /^(bien|mas o menos|regular|ahi)/.test(norm)) && norm !== "esta bien") {
        const bien = !/mas o menos|regular|ahi (nomas|vamos)/.test(norm);
        return deTexto(`${prefijo}${bien ? "¡Qué bueno! 😊" : "Bueno, ya mejorará el día. 🙂"}${/ y (tu|usted|vos)|que tal/.test(norm) ? " Yo también muy bien, gracias." : ""} ¿Te ayudo con algo hoy?`, [], { tema: "animo" });
      }
      if (/^(sabes |cual es |como es |dime )?(mi nombre|como me llamo|quien soy( yo)?)$/.test(norm)) return deTexto(nombre ? `Te llamas ${nombre}. 😊` : "Todavía no me lo has dicho. 😊 ¿Cómo te llamas?");

      // Respuesta a lo que preguntó el asistente
      const afirma = /^(si|sip|sii|claro|ok|okey|dale|ya|correcto|exacto|eso|eso mismo|aja|por supuesto|asi es|esta bien|bueno|perfecto|listo|entiendo|entendido|de acuerdo|vale|genial|excelente|normal|chevere)( (si|por favor|claro|eso|ese|esa|muestrame|gracias|quiero|esta bien|pues|entiendo|ya|listo|es))*$/.test(norm);
      if (afirma && !/gracias/.test(norm)) {
        if (pendiente && pendiente.ids.length === 1) return elegir(pendiente.ids[0]);
        if (pendiente) return deTexto("¿Cuál de ellos? Toca el que corresponda. 👇", pendiente.ids.map(botonTema));
        return deTexto(prefijo + variar("ok", ["Perfecto 👍 ¿Algo más en lo que te ayude?", "Muy bien. 😊 Si te queda alguna duda, pregúntame.", "Listo. Aquí sigo por si necesitas otra cosa."]));
      }
      const orden = norm.match(/^(el|la|lo) (primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|ultim[oa])$/);
      if (orden && pendiente) {
        const i = { p: 0, s: 1, t: 2, c: 3, u: pendiente.ids.length - 1 }[orden[2][0]];
        if (pendiente.ids[i]) return elegir(pendiente.ids[i]);
      }
      if (/^(no|nop|nel|ninguno|ninguna|ninguno de esos|no gracias|nada|nada mas|no nada|no quiero nada|no necesito nada|eso es todo|es todo|ya no|todo bien|eso seria todo)( (gracias|mas))*$/.test(norm) && !(pendiente && /^(no|nop|nel|ningun)/.test(norm) && !/gracias|nada/.test(norm))) {
        pendiente = null;
        return deTexto(conNombre("De acuerdo.") + " 😊 Cuando me necesites, escríbeme.", [], { despedida: true });
      }
      const corrige = norm.match(/^(no es eso|no era eso|no me refiero a eso|no me (entendiste|entiendes|estas entendiendo)|no entendiste|no es lo que (pregunte|busco|quiero)|te equivocaste|eso no|ningun[oa]( de es[oa]s)?|no|nop|nel)\b ?/);
      let previo = "";
      if (corrige) {
        const resto = norm.slice(corrige[0].length).replace(/^(yo |sino |lo que quiero es |me refiero a |era |es )+/, "").trim();
        const ids = pendiente ? pendiente.ids : [];
        const rechaza = !resto || /^(eso|no (es|era|me|ent)|te equ)/.test(corrige[1]) || /^\s*n(o|op|el)\s*[,.]/i.test(texto);
        if (rechaza) (pendiente ? ids : [temaActual]).forEach((id) => id && descartados.add(id));
        else descartados = new Set();
        if (!resto) {
          pendiente = null;
          const otros = ultimosCandidatos.filter((id) => !descartados.has(id) && !ids.includes(id)).slice(0, 3);
          if (otros.length) pendiente = { ids: otros };
          return deTexto("Perdona, te entendí mal. 🙏 " + (otros.length ? "¿Será alguno de estos?" : "¿Me lo explicas con un poco más de detalle?"), otros.map(botonTema));
        }
        if (rechaza) { norm = resto; previo = "Ah, ya te entiendo. "; }
      } else descartados = new Set();

      // Seguimiento de solicitudes
      if (/\b(tickets?|seguimiento)\b/.test(norm) || /\b(como va|en que (va|quedo|estado esta)|que paso con|estado de) (mi|la|el) (solicitud|pedido|reclamo|caso|tramite)\b/.test(norm)) {
        const codigo = String(texto).toUpperCase().match(/\bMCLR-[\d-]+\b|#[A-Z0-9]+|\b(?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{4,8}\b/);
        const suelto = norm.match(/\btickets? (?:es |numero |n |el )*#?(\d+)$/);
        return { tipo: "ticket", codigo: codigo ? codigo[0].replace("#", "") : suelto ? suelto[1] : "" };
      }

      // "¿qué debo llevar?" habla de requisitos, no de deudas
      const limpio = norm.replace(/\bdebo (?=(?!pagar)\w+(ar|er|ir)\b)/g, "");
      const vigentes = (t) => buscar(t).filter((c) => !descartados.has(c.tema.id));
      const esSegura = (c) => c && c.cobertura >= 0.6 && c.puntaje >= 1;
      let hallados = vigentes(limpio);
      // "tengo un problema" … "con mi vecino": la idea vino en dos mensajes
      if (fragmento && !esSegura(hallados[0])) {
        const juntos = vigentes(`${fragmento} ${limpio}`);
        if (esSegura(juntos[0])) hallados = juntos;
      }
      fragmento = "";
      const ofende = String(texto).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z*@$]+/).some((p) => {
        const w = p.replace(/s$/, "");
        if (LISURAS.has(w) || LISURAS.has(p)) return true;
        return /[*@$]/.test(w) && /[a-z]/.test(w) && w.length > 2 && [...LISURAS].some((l) => l.length === w.length && [...w].every((ch, i) => /[*@$]/.test(ch) || ch === l[i]));
      });
      const calma = ofende ? "Entiendo que esto molesta; vamos a verlo. " : "";
      const inicio = prefijo + previo + calma;

      const mejor = hallados[0];
      const segura = esSegura(mejor);
      const pedido = Object.keys(PEDIDOS).find((p) => PEDIDOS[p].test(norm));

      // Pregunta sobre el trámite del que ya se habla: "¿y cuánto cuesta?"
      const actual = temaActual && porId.get(temaActual);
      const soloPide = pedido && !utiles(norm.replace(new RegExp(PEDIDOS[pedido].source, "g"), " ")).some((c) => apariciones.has(c));
      if (soloPide && actual && actual.ruta) {
        if (actual.tipo === "area") {
          const ids = tramitesDe(actual.id).slice(0, 8);
          pendiente = { ids };
          return deTexto(`${inicio}¿De qué trámite de **${actual.nombre}** quieres saber ${NOMBRE_PEDIDO[pedido]}?`, ids.map(botonTema));
        }
        if (extraer(fichas[actual.id], pedido) || !["horario", "lugar", "formulario"].includes(pedido)) return dato(actual, pedido, inicio);
      }
      if (soloPide && !segura && ["horario", "lugar"].includes(pedido)) return contar(porId.get(pedido === "lugar" ? "direccion" : "horario"), inicio);
      if (soloPide && ["costo", "requisitos", "plazo"].includes(pedido) && !(segura && mejor.tema.tipo !== "charla")) {
        pendiente = null;
        return deTexto(`${inicio}¡Claro! ¿De qué trámite quieres saber ${NOMBRE_PEDIDO[pedido]}?`, conocimiento.areas.map((a) => botonTema(a.id)));
      }

      if (segura) {
        const { tema } = mejor;
        const enDetalle = tema.id !== temaActual && mejor.puntaje < 9 && detalle(norm);
        if (enDetalle) return enDetalle;
        fallos = 0;
        ultimosCandidatos = hallados.slice(1, 6).filter((c) => c.tema.tipo === "tramite").map((c) => c.tema.id);
        const rival = hallados[1];
        // Dos pedidos en un mismo mensaje: "poda y desmonte"
        const otro = tema.tipo === "tramite" && /\b(y|tambien|ademas)\b/.test(norm) && hallados.slice(1).find((c) => c.tema.tipo === "tramite" && c.cobertura >= 0.95
          && c.puntaje >= mejor.puntaje * 0.5 && !c.usadas.some((u) => mejor.usadas.includes(u) || tema.vocabulario.has(u)) && !mejor.usadas.some((u) => c.tema.vocabulario.has(u)));
        if (otro) {
          pendiente = { ids: [tema.id, otro.tema.id] };
          return deTexto(`${inicio}Veo dos temas ahí. ¿Con cuál empezamos?`, pendiente.ids.map(botonTema));
        }
        if (rival && rival.puntaje >= mejor.puntaje * 0.97 && rival.cobertura >= 0.6 && tema.ruta && rival.tema.ruta && tema.tipo === rival.tema.tipo) {
          pendiente = { ids: [tema.id, rival.tema.id] };
          return deTexto(`${inicio}Puede ser una de estas dos cosas, ¿cuál necesitas?`, pendiente.ids.map(botonTema));
        }
        if (tema.tipo === "tramite") return pedido && extraer(fichas[tema.id], pedido) ? dato(tema, pedido, inicio) : pedido === "costo" && tema.id !== "rentasEstadoCuenta" ? dato(tema, pedido, inicio) : abrir(tema, inicio);
        if (tema.tipo === "area") return abrir(tema, inicio);
        return contar(tema, inicio);
      }

      const sigue = detalle(norm);
      if (sigue) return sigue;
      const sabido = recordado(limpio);
      if (sabido) return abrir(sabido, inicio);

      if (ofende) return deTexto(variar("respeto", ["Lamento si algo te molestó. 🙏 Hablemos con respeto y vemos cómo resolverlo: ¿qué pasó?", "Entiendo la molestia. Cuéntame el problema, sin insultos, y te ayudo. 🤝"]));
      if (/\bgracias\b|\bagradec/.test(` ${norm}`) || /\bgracias\b/.test(normalizar(texto))) return deTexto(conNombre(variar("gracias", ["¡De nada!", "¡Con mucho gusto!", "¡Para eso estoy!"])) + " 😊 Si te surge otra duda, escríbeme.", [], { despedida: true });
      if (/\b(chau|chao|adios|bye|hasta (luego|pronto|manana)|nos vemos|me voy|cuidate)\b/.test(norm)) return deTexto(conNombre("¡Hasta luego!") + " 👋 Que te vaya muy bien.", [], { despedida: true });
      if (ANIMO.test(norm)) return deTexto(`${prefijo}${variar("animo", ["¡Muy bien, gracias por preguntar! 😊 ¿Y tú?", "Todo tranquilo por aquí, atendiendo vecinos. 😊 ¿Cómo estás tú?"])} Cuéntame si necesitas algo.`);
      if (/^(ja|je|ji|jo|xd|lol)+( |$)/.test(norm)) return deTexto("😄 ¡Qué bueno! ¿Te ayudo con algo?");
      if (/\b(sigues|estas|hay alguien) ahi\b/.test(norm)) return deTexto("Sí, aquí sigo. 😊 Dime.");
      if (/\b(no sirves|no ayudas|inutil|malo|mala|tonto|tonta|pesimo|no entiendes nada)\b/.test(norm)) return deTexto("Lamento no estar ayudándote como esperabas. 😔 Dime en una frase qué necesitas y lo intento de nuevo, o llama a la central: 📞 " + contacto.central + ".");
      if (/\b(molesto|molesta|harto|harta|fastidiad[oa]|indignad[oa]|colera|preocupad[oa]|desesperad[oa]|triste|mal|estresad[oa])\b/.test(norm)) return deTexto("Lamento que estés pasando por eso. 😔 Cuéntame qué ocurrió y vemos juntos qué se puede hacer.");
      if (/^(tengo |quiero hacer |quisiera hacer |necesito hacer |hay )?(un |una |algunas? |unas )?(problemas?|dudas?|consultas?|preguntas?|inconvenientes?)( .{0,12})?$/.test(norm)) {
        fragmento = norm;
        return deTexto(`${inicio}Claro, cuéntame con confianza. ¿Qué pasó o qué necesitas saber?`);
      }
      if (/\b(tramites?|informacion|requisitos?|gestion)\b/.test(norm) && !utiles(norm).some((c) => apariciones.has(c))) return deTexto(`${inicio}¡Claro! ¿Sobre qué tema? Escríbelo con tus palabras o elige un área:`, conocimiento.areas.map((a) => botonTema(a.id)));
      if (/\b(no entiendo|no entendi|explica|mas facil|no me quedo claro|confundid[oa])\b/.test(norm) && actual && fichas[actual.id]) {
        const partes = Object.keys(BOTON_PEDIDO).filter((p) => extraer(fichas[actual.id], p));
        return deTexto(`Vamos por partes. 😊 ¿Qué quieres que te aclare de **${actual.nombre}**?`, partes.map((p) => botonPedido(actual.id, p)));
      }
      if (/\bno (entiendo|entendi)\b/.test(norm)) return deTexto("No te preocupes, vamos paso a paso. 😊 ¿Qué querías hacer o qué te pidieron?");
      return cuenta(texto) || (inicio && !utiles(norm).length ? deTexto(`${inicio}😊 Cuéntame qué necesitas.`) : noEntendi(limpio, hallados, inicio));
    }
    let ultimosCandidatos = [], fragmento = "";

    /** El vecino tocó o confirmó una opción: si antes no se le entendió, se aprende su frase. */
    function elegir(id) {
      const tema = porId.get(id);
      if (!tema) return null;
      aprender(id);
      fallos = 0;
      return tema.ruta ? abrir(tema) : contar(tema);
    }

    return {
      /** Devuelve qué hacer: texto | tramite | ticket | volver, o null si es un número de menú. */
      responder(texto) {
        const r = pensar(texto);
        if (r && r.tipo !== "volver" && !r.dudo) ultima = r;
        return r;
      },
      elegir,
      /** La IA contestó lo que aquí no se entendió. */
      atendidoPorIA() { fallos = 0; pendiente = null; },
      notarTema(id) { if (porId.has(id)) temaActual = id; },
      reiniciar() { temaActual = null; pendiente = null; porAprender = null; fallos = 0; nombre = ""; ultima = null; ultimosCandidatos = []; fragmento = ""; descartados = new Set(); },
      // Ayudas para los formularios, donde lo escrito es un dato y no una consulta
      quiereCancelar: (texto) => /^(ya )?(cancelar|cancela|cancelalo|salir|dejalo|olvidalo|no quiero|ya no|ya no quiero|mejor no|mejor ya no|detener|parar)( (gracias|por favor|solicitud|la solicitud|todo))*$/.test(normalizar(texto)),
      pareceConsulta: (texto) => /[?¿]/.test(texto) || /^(hola|quiero|quisiera|necesito|como|cuanto|donde|cuando|que|por que|porque|puedo|ayuda)\b/.test(normalizar(texto)),
      pareceNombre: (texto) => /^[\p{L}'´.\- ]{2,80}$/u.test(texto.trim()) && !/^(hola|quiero|quisiera|necesito|como|cuanto|donde|cuando|que|puedo|ayuda|si|ok|no|ya|gracias)\b/.test(normalizar(texto))
    };
  }

  return { crear, normalizar, clave, distancia, extraer };
});
