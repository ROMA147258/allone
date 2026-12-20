// Interacciones comunes a todo el portal. Se carga en el portal y, por medio del puente, en cada sistema.
//   Goberna.aviso(texto, 'ok' | 'mal')        mensaje breve que no detiene a la persona (reemplaza a alert)
//   Goberna.buscador()                        abre el buscador general (también con Ctrl+K)
//   Goberna.validar(campo, regla)             revisa el campo mientras se llena; regla(valor) devuelve el error o ''
//   Goberna.contar(elemento)                  anima una cifra cada vez que cambia
//   Goberna.iluminar(selector)                luz que sigue al puntero en las tarjetas
//   Goberna.activar(elemento, nombre, hacer)  vuelve pulsable un elemento, también con el teclado
(function () {
  'use strict';
  var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  var capa, raiz;

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }

  function prepararCapa() {
    if (raiz) return raiz;
    capa = crear('div');
    capa.id = 'goberna-capa';
    raiz = capa.attachShadow({ mode: 'open' });
    var estilo = crear('link');
    estilo.rel = 'stylesheet';
    estilo.href = '/portal/css/capa.css';
    raiz.append(estilo);
    capa.hidden = true; // sin estilos todavía: que no se vea a medio pintar
    estilo.onload = estilo.onerror = function () { capa.hidden = false; if (dialogo && dialogo.open) entrada.focus(); };
    document.body.append(capa);
    return raiz;
  }

  // ── Avisos ────────────────────────────────────────────────────────────────
  var avisos;
  function aviso(texto, tipo) {
    if (!avisos) {
      avisos = crear('div', 'avisos');
      avisos.setAttribute('role', 'status');
      prepararCapa().append(avisos);
    }
    var caja = crear('div', 'aviso ' + (tipo || ''));
    var cerrar = crear('button', '', '✕');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', 'Cerrar aviso');
    cerrar.onclick = function () { caja.remove(); };
    caja.append(crear('p', '', texto), cerrar);
    if (tipo === 'mal') caja.setAttribute('role', 'alert');
    while (avisos.children.length > 2) avisos.firstChild.remove();
    avisos.append(caja);
    setTimeout(function () { caja.remove(); }, Math.max(5000, texto.length * 80));
  }

  // ── Buscador general ──────────────────────────────────────────────────────
  var dialogo, entrada, lista, entradas = [], visibles = [], marcada = 0;
  var llano = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  function seccionesDeEstaPagina() {
    return Array.from(document.querySelectorAll('.nav-links a[data-target]')).map(function (a) {
      return { grupo: 'En esta página', texto: a.textContent.trim(), nota: 'Ir a la sección', claves: a.dataset.tooltip || '', hacer: function () { a.click(); } };
    });
  }

  function cargarEntradas() {
    entradas = seccionesDeEstaPagina();
    var sistemas = [];
    return fetch('/portal/sistemas').then(function (r) { return r.json(); }).then(function (datos) {
      datos.sistemas.filter(function (s) { return s.disponible; }).forEach(function (s) {
        var nota = s.privado && !datos.sesion ? 'Requiere iniciar sesión' : s.nombre;
        (s.tareas || []).forEach(function (t) {
          entradas.push({ grupo: 'Qué puedes hacer', texto: t.texto, nota: nota, claves: t.claves || '', url: s.url + t.ruta });
        });
        sistemas.push({ grupo: 'Sistemas', texto: s.nombre, nota: nota === s.nombre ? 'Abrir' : nota, claves: s.descripcion, url: s.url });
      });
      entradas = entradas.concat(sistemas);
    }).catch(function () { /* sin conexión: quedan las secciones de la página */ });
  }

  function marcar(i) {
    if (!visibles.length) return;
    marcada = (i + visibles.length) % visibles.length;
    raiz.querySelectorAll('.opcion').forEach(function (o, n) {
      o.setAttribute('aria-selected', String(n === marcada));
      if (n === marcada) { o.scrollIntoView({ block: 'nearest' }); entrada.setAttribute('aria-activedescendant', o.id); }
    });
  }

  function elegir(e) {
    dialogo.close();
    if (e.hacer) e.hacer(); else location.assign(e.url);
  }

  function pintar() {
    var palabras = llano(entrada.value).split(/\s+/).filter(Boolean);
    visibles = entradas.filter(function (e) {
      var texto = llano([e.texto, e.nota, e.claves].join(' '));
      return palabras.every(function (p) { return texto.includes(p); });
    });
    lista.replaceChildren();
    var grupo = '';
    visibles.forEach(function (e, i) {
      if (e.grupo !== grupo) { grupo = e.grupo; var t = crear('div', 'grupo', grupo); t.setAttribute('role', 'presentation'); lista.append(t); }
      var o = crear(e.url ? 'a' : 'div', 'opcion');
      if (e.url) { o.href = e.url; o.tabIndex = -1; }
      o.id = 'op-' + i;
      o.setAttribute('role', 'option');
      o.append(crear('span', '', e.texto), crear('small', '', e.nota));
      o.onpointermove = function () { if (marcada !== i) marcar(i); };
      o.onclick = function (ev) { if (ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); elegir(e); };
      lista.append(o);
    });
    if (!visibles.length) {
      entrada.removeAttribute('aria-activedescendant');
      lista.append(crear('p', 'nada', 'No encontramos “' + entrada.value + '”. Prueba con: cancha, taller, ticket o presupuesto.'));
    }
    marcar(0);
  }

  function buscador() {
    if (!dialogo) {
      dialogo = crear('dialog');
      dialogo.setAttribute('aria-label', 'Buscador general');
      var campo = crear('div', 'campo');
      campo.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
      entrada = crear('input');
      Object.assign(entrada, { type: 'text', placeholder: '¿Qué necesitas hacer?', autocomplete: 'off', spellcheck: false });
      [['role', 'combobox'], ['aria-expanded', 'true'], ['aria-controls', 'lista'], ['aria-label', '¿Qué necesitas hacer?']].forEach(function (a) { entrada.setAttribute(a[0], a[1]); });
      var cerrar = crear('button', '', 'Cerrar');
      cerrar.type = 'button';
      cerrar.onclick = function () { dialogo.close(); };
      campo.append(entrada, cerrar);
      lista = crear('div', 'lista');
      lista.id = 'lista';
      lista.setAttribute('role', 'listbox');
      dialogo.append(campo, lista);
      entrada.oninput = pintar;
      dialogo.onclick = function (e) { if (e.target === dialogo) dialogo.close(); };
      dialogo.onkeydown = function (e) {
        e.stopPropagation(); // los atajos de cada sistema no deben actuar mientras se busca
        if (e.key === 'ArrowDown') { e.preventDefault(); marcar(marcada + 1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); marcar(marcada - 1); }
        if (e.key === 'Enter' && e.target === entrada && visibles[marcada]) { e.preventDefault(); elegir(visibles[marcada]); }
      };
      prepararCapa().append(dialogo);
    }
    if (dialogo.open) return dialogo.close();
    entrada.value = '';
    dialogo.showModal();
    entrada.focus();
    cargarEntradas().then(pintar);
    return pintar();
  }

  window.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    buscador();
  }, true);

  // ── Validación mientras se llena ──────────────────────────────────────────
  var numero = 0;
  function validar(campo, regla) {
    if (!campo) return function () { return true; };
    var mensaje = crear('span', 'gx-mensaje');
    mensaje.id = 'gx-mensaje-' + (numero += 1);
    var padre = campo.closest('.input-group, .floating-group') || campo.parentElement;
    padre.append(mensaje);
    campo.setAttribute('aria-describedby', [campo.getAttribute('aria-describedby'), mensaje.id].filter(Boolean).join(' '));

    function revisar(mostrar) {
      var error = regla(campo.value.trim());
      var lleno = campo.value.trim() !== '';
      if (!error || mostrar) {
        mensaje.textContent = error;
        campo.classList.toggle('gx-mal', Boolean(error));
        padre.classList.toggle('gx-mal', Boolean(error));
        campo.setAttribute('aria-invalid', String(Boolean(error)));
      }
      campo.classList.toggle('gx-bien', !error && lleno);
      return !error;
    }
    // Mientras escribe solo se felicita o se corrige lo ya señalado; el error aparece al salir del campo.
    campo.addEventListener('input', function () { revisar(campo.classList.contains('gx-mal')); });
    campo.addEventListener('change', function () { revisar(true); });
    campo.addEventListener('blur', function () { if (campo.value.trim()) revisar(true); });
    return function () { return revisar(true); };
  }

  // ── Cifras que se cuentan ─────────────────────────────────────────────────
  function contar(el) {
    if (!el) return;
    var previo = 0, final = null;
    var observador = new MutationObserver(alCambiar);
    var vigilar = function () { observador.observe(el, { childList: true, characterData: true, subtree: true }); };
    function alCambiar() {
      var texto = el.textContent.trim();
      if (texto === final) return;
      final = texto;
      if (!/^\d{1,3}([,.]?\d{3})*$/.test(texto)) return;
      var meta = Number(texto.replace(/\D/g, '')), desde = previo;
      previo = meta;
      if (sinMovimiento.matches || document.hidden || desde === meta) return;
      var inicio = performance.now(), escrito = null;
      observador.disconnect();
      requestAnimationFrame(function paso(ahora) {
        if (escrito !== null && el.textContent !== escrito) { vigilar(); return alCambiar(); } // el sistema puso otra cifra
        var t = Math.min(1, (ahora - inicio) / 700);
        escrito = t < 1 ? Math.round(desde + (meta - desde) * (1 - Math.pow(1 - t, 3))).toLocaleString('en-US') : texto;
        el.textContent = escrito;
        if (t < 1) return requestAnimationFrame(paso);
        observador.takeRecords();
        return vigilar();
      });
    }
    vigilar();
    alCambiar();
  }

  // ── Tarjetas ──────────────────────────────────────────────────────────────
  function iluminar(selector) {
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.addEventListener('pointermove', function (e) {
      var tarjeta = e.target.closest && e.target.closest(selector);
      if (!tarjeta) return;
      if (!tarjeta.querySelector(':scope > .gx-luz')) {
        if (getComputedStyle(tarjeta).position === 'static') tarjeta.style.position = 'relative';
        var luz = crear('span', 'gx-luz');
        luz.setAttribute('aria-hidden', 'true');
        tarjeta.append(luz);
      }
      var caja = tarjeta.getBoundingClientRect();
      tarjeta.style.setProperty('--gx-x', e.clientX - caja.left + 'px');
      tarjeta.style.setProperty('--gx-y', e.clientY - caja.top + 'px');
    }, { passive: true });
  }

  function activar(el, nombre, hacer) {
    if (!el) return;
    el.classList.add('gx-enlace');
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', nombre);
    el.title = nombre;
    el.addEventListener('click', hacer);
    el.addEventListener('keydown', function (e) {
      if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hacer(e); }
    });
  }

  // La capa se prepara con la página: si sus estilos llegaran al abrir el buscador, se perderían las primeras letras.
  if (document.body) prepararCapa(); else document.addEventListener('DOMContentLoaded', prepararCapa);

  window.Goberna = { aviso: aviso, buscador: buscador, validar: validar, contar: contar, iluminar: iluminar, activar: activar };
})();
