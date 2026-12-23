// ================= CONVERSACIÓN POR VOZ =================
// El vecino habla, el asistente contesta en voz alta y vuelve a escuchar solo, sin tocar nada entre turnos.
// Lo dicho entra por el mismo camino que lo escrito (sendMessage). Usa la voz del navegador: no necesita claves.
// Las funciones de texto se prueban con: npm test
(function (raizGlobal, crear) {
  if (typeof module === "object" && module.exports) module.exports = crear();
  else {
    raizGlobal.VozTexto = crear();
    raizGlobal.VozChat = raizGlobal.VozTexto.conectar(raizGlobal);
  }
})(typeof self !== "undefined" ? self : this, function () {
  const MAX_LEIDO = 520;
  const MAX_TROZO = 180; // Chrome corta las frases habladas muy largas

  // ---------- Texto ----------
  const simple = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();

  /** Deja el texto como se diría en voz alta: sin emojis, viñetas, asteriscos ni direcciones web. */
  function paraLeer(texto) {
    return String(texto || "")
      .replace(/https?:\/\/\S+|www\.\S+/gi, "el enlace que ves en pantalla")
      .replace(/S\/\.?\s*(\d[\d.,]*\d|\d)/g, "$1 soles")
      .replace(/\bN[°º]\s*/g, "número ")
      .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\u20E3✔✓]/gu, "")
      .replace(/[*_#"“”«»]/g, "")
      .replace(/[ \t]*[|•·→][ \t]*/g, ", ")
      .split(/\n+/).map((l) => l.replace(/^[\s,\-–—]+|[\s,]+$/g, "")).filter(Boolean)
      .map((l) => (/[.:;!?…]$/.test(l) ? l : l + "."))
      .join(" ").replace(/\s+/g, " ").trim();
  }

  /** Divide en frases cortas; si es muy largo, avisa que el resto está en pantalla. */
  function enTrozos(texto, maximo = MAX_LEIDO) {
    const frases = (texto.match(/.+?(?:[.:;!?…]+(?=\s|$)|$)/g) || []).map((f) => f.trim()).filter(Boolean);
    const trozos = [];
    let total = 0;
    for (const frase of frases) {
      if (total && total + frase.length > maximo) {
        trozos.push("El resto lo tienes en pantalla.");
        break;
      }
      total += frase.length;
      let actual = "";
      for (const palabra of frase.split(" ")) {
        if (actual && actual.length + palabra.length + 1 > MAX_TROZO) { trozos.push(actual); actual = ""; }
        actual += (actual ? " " : "") + palabra;
      }
      if (actual) trozos.push(actual);
    }
    return trozos;
  }

  const NUMEROS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
  const ORDINALES = { primera: 1, primero: 1, segunda: 2, segundo: 2, tercera: 3, tercero: 3, cuarta: 4, cuarto: 4, quinta: 5, quinto: 5, sexta: 6, sexto: 6, septima: 7, septimo: 7, octava: 8, octavo: 8 };

  /** Número suelto dicho en voz alta ("tres", "la segunda", "cinco estrellas"); null si dice algo más. */
  function numeroDicho(dicho) {
    const t = simple(dicho).replace(/^(el|la)\s+/, "").replace(/^(opcion|numero)\s+/, "").replace(/\s+(opcion|estrellas?)$/, "");
    if (/^\d$/.test(t)) return Number(t);
    if (t === "un" || t === "una") return 1;
    if (Object.hasOwn(ORDINALES, t)) return ORDINALES[t];
    const n = NUMEROS.indexOf(t);
    return n < 0 ? null : n;
  }

  /** Posición de la opción que eligió el vecino, por su nombre o por su número; -1 si no eligió ninguna. */
  function elegirOpcion(dicho, nombres) {
    const t = simple(dicho);
    if (!t || !nombres.length) return -1;
    const porNombre = nombres.findIndex((n) => simple(n) === t);
    if (porNombre >= 0) return porNombre;
    if (/^(la )?ultima( opcion)?$/.test(t)) return nombres.length - 1;
    const n = numeroDicho(dicho);
    return n && n <= nombres.length ? n - 1 : -1;
  }

  const quiereTerminar = (dicho) =>
    /^(terminar|termina|finalizar|finaliza|cerrar|apagar|apaga|salir de|deten|detener) (la |el )?(conversacion|voz|microfono|modo voz)( por voz)?$/.test(simple(dicho));
  const quiereRepetir = (dicho) =>
    /^(por favor )?(repite|repitelo|repetir|repiteme|puedes repetir|puede repetir|otra vez|como dijiste|no te escuche|no escuche)( por favor)?$/.test(simple(dicho));

  // ---------- Navegador ----------
  function conectar(ventana) {
    const documento = ventana.document;
    const Reconocedor = ventana.SpeechRecognition || ventana.webkitSpeechRecognition;
    const sintesis = ventana.speechSynthesis;
    const ESTADOS = {
      escuchando: ["Te escucho…", "Toca el círculo cuando termines de hablar"],
      pensando: ["Un momento…", ""],
      hablando: ["Respondiendo…", "Toca el círculo para interrumpir"],
      pausado: ["En pausa", "Toca el círculo para hablar"]
    };
    const ver = (id) => documento.getElementById(id);

    let activa = false;
    let estado = "pausado";
    let reconocedor = null;
    let dicho = "";
    let silencios = 0;
    let cola = [];
    let hablando = null;
    let ultimaRespuesta = [];
    let opciones = [];
    let espera = null;

    function mostrar(nuevo, titulo, ayuda) {
      estado = nuevo;
      const panel = ver("chat-voz");
      if (!panel) return;
      panel.dataset.estado = nuevo;
      ver("chat-voz-estado").textContent = titulo || ESTADOS[nuevo][0];
      ver("chat-voz-ayuda").textContent = ayuda || ESTADOS[nuevo][1];
    }

    function programar(accion, ms) {
      clearTimeout(espera);
      espera = setTimeout(() => { if (activa) accion(); }, ms);
    }

    // ---------- Hablar ----------
    function mejorVoz() {
      const voces = sintesis.getVoices().filter((v) => /^es\b/i.test(v.lang));
      const puntos = (v) => {
        const lugar = ["es-pe", "es-mx", "es-us", "es-419", "es-co"].indexOf(v.lang.toLowerCase().replace("_", "-"));
        return (/natural|online|google|neural/i.test(v.name) ? 10 : 0) + (lugar < 0 ? 0 : 6 - lugar);
      };
      return voces.sort((a, b) => puntos(b) - puntos(a))[0] || null;
    }

    function callar() {
      cola = [];
      if (hablando) { clearTimeout(hablando.limite); hablando = null; }
      if (sintesis) sintesis.cancel();
    }

    function decirSiguiente() {
      if (hablando) return;
      const texto = cola.shift();
      if (texto === undefined) { if (activa) alCallar(); return; }
      if (!sintesis) { cola = []; if (activa) alCallar(); return; }
      if (activa) mostrar("hablando");

      const frase = new ventana.SpeechSynthesisUtterance(texto);
      const voz = mejorVoz();
      if (voz) frase.voice = voz;
      frase.lang = voz ? voz.lang : "es-PE";
      const turno = { frase };
      const seguir = () => {
        if (hablando !== turno) return;
        clearTimeout(turno.limite);
        hablando = null;
        decirSiguiente();
      };
      frase.onend = seguir;
      frase.onerror = seguir;
      // Algunos navegadores no avisan al terminar: sin este límite la conversación se quedaría esperando
      turno.limite = setTimeout(() => { if (hablando === turno) { sintesis.cancel(); seguir(); } }, 5000 + texto.length * 130);
      hablando = turno;
      sintesis.speak(frase);
    }

    function decir(trozos) {
      cola.push(...trozos);
      decirSiguiente();
    }

    // Una respuesta puede venir en varios mensajes: se escucha cuando el asistente ya no está escribiendo
    function alCallar() {
      programar(() => {
        if (hablando || cola.length) return;
        if (documento.querySelector("#chat-box .typing-wrapper")) return alCallar();
        escuchar();
      }, 700);
    }

    // ---------- Escuchar ----------
    function soltarReconocedor() {
      const r = reconocedor;
      reconocedor = null;
      if (r) { try { r.abort(); } catch (e) { /* ya estaba detenido */ } }
    }

    function pausar(titulo, ayuda) {
      clearTimeout(espera);
      callar();
      soltarReconocedor();
      mostrar("pausado", titulo, ayuda);
    }

    function escuchar() {
      if (!activa || reconocedor) return;
      clearTimeout(espera);
      dicho = "";
      ver("chat-voz-texto").textContent = "";
      const r = new Reconocedor();
      reconocedor = r;
      r.lang = "es-PE";
      r.interimResults = true;
      r.continuous = false;
      r.onresult = (e) => {
        if (reconocedor !== r) return;
        dicho = Array.from(e.results, (x) => x[0].transcript).join("").trim();
        ver("chat-voz-texto").textContent = dicho;
      };
      r.onerror = (e) => {
        if (reconocedor !== r) return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          pausar("Micrófono bloqueado", "Permite el micrófono en tu navegador y toca el círculo");
        } else if (e.error === "audio-capture") {
          pausar("No encuentro un micrófono", "Conéctalo y toca el círculo");
        } else if (e.error === "network") {
          pausar("Sin conexión de voz", "Revisa tu internet o vuelve a escribir");
        }
      };
      r.onend = () => {
        if (reconocedor !== r) return;
        reconocedor = null;
        if (dicho) { silencios = 0; atender(dicho); return; }
        // Alguien que piensa un poco no debe perder el turno, pero el micrófono no queda abierto sin fin
        if (++silencios < 2) programar(escuchar, 250);
        else pausar("¿Sigues ahí?", "Toca el círculo cuando quieras hablar");
      };
      try {
        r.start();
        mostrar("escuchando");
      } catch (e) {
        pausar("No pude abrir el micrófono");
      }
    }

    function atender(texto) {
      if (quiereTerminar(texto)) return terminar();
      if (quiereRepetir(texto) && ultimaRespuesta.length) return decir(ultimaRespuesta);

      mostrar("pensando");
      const elegida = opciones[elegirOpcion(texto, opciones.map((o) => o.nombre))];
      const numero = numeroDicho(texto);
      opciones = [];
      ultimaRespuesta = [];
      if (elegida) {
        elegida.elegir();
        if (elegida.gracias) return decir([elegida.gracias]);
      } else {
        ver("message").value = numero === null ? texto : String(numero);
        ventana.sendMessage();
      }
      programar(alCallar, 15000); // si no llega respuesta, se devuelve el turno
    }

    // ---------- Mensajes del asistente ----------
    /** Lo llama el chat por cada mensaje nuevo del asistente. menu: configuración del menú, si el mensaje es uno. */
    function mensajeDelBot(burbuja, menu) {
      if (!activa && !ventana.chatVoiceEnabled) return;
      const trozos = [];
      const estrellas = burbuja.querySelectorAll(".csat-btn[data-estrellas]");
      let nuevas = [];
      if (estrellas.length) {
        trozos.push(...enTrozos(paraLeer(burbuja.querySelector(".csat-title").textContent)), "Dime un número del uno al cinco.");
        nuevas = Array.from(estrellas, (b) => ({ nombre: b.title, elegir: () => b.click(), gracias: "¡Gracias por tu calificación!" }));
      } else {
        const cuerpo = burbuja.querySelector(".message-body");
        // El botón de ubicación no está a la vista mientras se conversa: se pide solo la dirección
        const pideUbicacion = activa && burbuja.querySelector(".badge-pin-prompt");
        trozos.push(...(pideUbicacion ? ["Dime tu dirección."] : enTrozos(paraLeer(cuerpo ? cuerpo.innerText : burbuja.innerText))));
        const botones = burbuja.querySelectorAll(".inline-option-btn");
        nuevas = botones.length
          ? Array.from(botones, (b) => ({ nombre: b.textContent.trim(), elegir: () => b.click() }))
          : ((menu && menu.options) || []).map((o) => ({ nombre: o.text, elegir: () => ventana.seleccionarOpcion(menu.key, o.text, o.action) }));
        const nombres = nuevas.map((o) => paraLeer(o.nombre).replace(/\.$/, "")).filter((n) => !/^(volver|menu principal)$/.test(simple(n)));
        if (activa && nombres.length) {
          trozos.push(`Puedes decir: ${nombres.slice(0, 5).join(", ")}${nombres.length > 5 ? ", o ver más opciones en pantalla" : ""}.`);
        }
      }
      if (nuevas.length) opciones = nuevas;
      if (!activa) { callar(); decir(trozos); return; }
      ultimaRespuesta = ultimaRespuesta.concat(trozos);
      if (estado === "pausado") return;
      if (reconocedor) {
        if (dicho) return; // no se interrumpe a quien ya está hablando
        soltarReconocedor();
      }
      clearTimeout(espera);
      decir(trozos);
    }

    // ---------- Control ----------
    function iniciar() {
      if (activa || !Reconocedor) return;
      const dictado = ver("chat-mic-btn");
      if (dictado && dictado.classList.contains("recording")) ventana.toggleGrabacionVoz();
      if (ventana.cerrarBottomSheet) ventana.cerrarBottomSheet();
      activa = true;
      silencios = 0;
      opciones = [];
      ultimaRespuesta = [];
      ver("chat-widget").classList.add("chat-conversando");
      ver("chat-voz-texto").textContent = "";
      callar();
      decir(["Hola, te escucho. ¿En qué te ayudo?"]);
      ver("chat-voz-orbe").focus({ preventScroll: true });
    }

    function terminar() {
      if (!activa) return;
      pausar();
      activa = false;
      ver("chat-widget").classList.remove("chat-conversando");
    }

    /** Toque en el círculo: interrumpe, da por terminado el turno o vuelve a escuchar. */
    function tocar() {
      if (!activa) return;
      silencios = 0;
      if (estado === "hablando") { callar(); escuchar(); }
      else if (estado === "escuchando" && reconocedor) {
        if (dicho) { try { reconocedor.stop(); } catch (e) { /* ya estaba detenido */ } }
        else pausar();
      } else if (estado === "pausado") escuchar();
    }

    documento.addEventListener("DOMContentLoaded", () => {
      if (Reconocedor) ver("chat-widget").classList.add("chat-con-voz");
      if (sintesis) sintesis.getVoices(); // la lista de voces se carga la primera vez que se pide
    });
    // Con la página oculta no se deja el micrófono abierto
    documento.addEventListener("visibilitychange", () => { if (activa && documento.hidden) pausar(); });
    ventana.addEventListener("pagehide", terminar);

    return {
      iniciar, terminar, tocar, mensajeDelBot,
      // Lectura suelta (panel de accesibilidad): no debe cortar una conversación en curso
      callar: () => { if (!activa) callar(); },
      leer: (texto) => { if (!activa) { callar(); decir(enTrozos(paraLeer(texto))); } },
      get activa() { return activa; }
    };
  }

  return { paraLeer, enTrozos, numeroDicho, elegirOpcion, quiereTerminar, quiereRepetir, conectar };
});
