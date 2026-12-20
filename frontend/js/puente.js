// Se inserta en las páginas de cada sistema para que convivan bajo un mismo enlace:
//   1. separa lo que cada uno guarda en el navegador (varios usan las mismas claves);
//   2. dirige sus llamadas "/api/..." a su propio prefijo;
//   3. añade los botones para volver al portal y para buscar en todo él;
//   4. marca la sesión como iniciada, si el sistema lo pide (el portal ya comprobó la clave);
//   5. pulsa el elemento inicial, si el sistema lo pide (el asistente abre su chat).
(function () {
  'use strict';
  var guion = document.currentScript;
  var base = guion.dataset.base;
  var prefijo = base.slice(1) + ':';

  function aislar(real) {
    function claves() {
      return Object.keys(real).filter(function (k) { return k.indexOf(prefijo) === 0; })
        .map(function (k) { return k.slice(prefijo.length); });
    }
    var api = {
      getItem: function (k) { return real.getItem(prefijo + k); },
      setItem: function (k, v) { real.setItem(prefijo + k, v); },
      removeItem: function (k) { real.removeItem(prefijo + k); },
      clear: function () { claves().forEach(api.removeItem); },
      key: function (i) { var k = claves()[i]; return k === undefined ? null : k; }
    };
    return new Proxy(api, {
      get: function (t, k) {
        if (k === 'length') return claves().length;
        if (typeof k === 'symbol' || k in t) return t[k];
        var v = t.getItem(k);
        return v === null ? undefined : v;
      },
      set: function (t, k, v) { t.setItem(k, v); return true; },
      deleteProperty: function (t, k) { t.removeItem(k); return true; },
      has: function (t, k) { return k in t || t.getItem(k) !== null; },
      ownKeys: claves,
      getOwnPropertyDescriptor: function (t, k) {
        var v = typeof k === 'string' ? t.getItem(k) : null;
        return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true };
      }
    });
  }

  ['localStorage', 'sessionStorage'].forEach(function (nombre) {
    try {
      Object.defineProperty(window, nombre, { value: aislar(window[nombre]), configurable: true });
    } catch (e) { /* el navegador tiene bloqueado el almacenamiento */ }
  });

  if (guion.dataset.marca) [window.localStorage, window.sessionStorage].forEach(function (a) { a.setItem(guion.dataset.marca, 'true'); });

  function corregir(direccion) {
    var u;
    try { u = new URL(direccion, document.baseURI); } catch (e) { return direccion; }
    var propia = u.pathname === base || u.pathname.indexOf(base + '/') === 0 || u.pathname.indexOf('/portal/') === 0;
    return u.origin !== location.origin || propia ? direccion : base + u.pathname + u.search + u.hash;
  }

  var fetchReal = window.fetch;
  window.fetch = function (pedido, opciones) {
    if (pedido instanceof Request) {
      var nueva = corregir(pedido.url);
      return fetchReal.call(window, nueva === pedido.url ? pedido : new Request(nueva, pedido), opciones);
    }
    return fetchReal.call(window, corregir(String(pedido)), opciones);
  };
  var abrirReal = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (metodo, direccion) {
    var args = Array.prototype.slice.call(arguments);
    args[1] = corregir(String(direccion));
    return abrirReal.apply(this, args);
  };

  function ponerBoton() {
    if (window.top !== window) return;
    var caja = document.createElement('div');
    caja.id = 'portal-volver';
    var raiz = caja.attachShadow({ mode: 'closed' });
    var estilo = document.createElement('style');
    estilo.textContent =
      'nav{position:fixed;left:0;bottom:80px;z-index:2147483000;display:grid;justify-items:start;font:600 14px/1 "IBM Plex Sans",system-ui,sans-serif}' +
      'nav.arriba{bottom:auto;top:6px}' +
      'a,button{display:flex;align-items:center;box-sizing:border-box;width:32px;height:44px;margin:0;padding:0 0 0 7px;overflow:hidden;white-space:nowrap;' +
      'background:#04213c;color:#fff;border:1px solid #f5af31;border-left:0;font:inherit;text-decoration:none;cursor:pointer}' +
      'a{border-radius:0 10px 0 0;border-bottom:0}button{border-radius:0 0 10px}' +
      'a:hover,button:hover{background:#f5af31;color:#04213c}a:focus-visible,button:focus-visible{outline:3px solid #f5af31;outline-offset:2px}' +
      'svg{flex:none;width:17px;height:17px}span{margin-left:9px;opacity:0}' +
      '@media(hover:hover){nav:hover :is(a,button),nav:focus-within :is(a,button){width:104px}nav:hover span,nav:focus-within span{opacity:1}}' +
      '@media(prefers-reduced-motion:no-preference){a,button{transition:width .2s cubic-bezier(.16,1,.3,1),background-color .15s}span{transition:opacity .15s}}' +
      // En el celular se aparta al bajar por la página y vuelve al subir
      '@media(hover:none){nav{transition:transform .25s}nav.fuera{transform:translateX(-100%)}}' +
      '@media(max-width:899px){nav.arriba button{display:none}nav.arriba a{border-bottom:1px solid #f5af31;border-radius:0 10px 10px 0}}' +
      '@media print{nav{display:none}}';
    var barra = document.createElement('nav');
    barra.setAttribute('aria-label', 'Portal');
    if ('arriba' in guion.dataset) barra.className = 'arriba';
    var dibujo = function (trazo) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + trazo + '</svg>';
    };
    barra.innerHTML = '<a href="/" aria-label="Volver al portal">' + dibujo('<path d="M20 12H5m6-7-7 7 7 7"/>') + '<span>Portal</span></a>' +
      '<button type="button" aria-label="Buscar en todo el portal (Ctrl+K)">' + dibujo('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>') + '<span>Buscar</span></button>';
    barra.lastChild.onclick = function (e) { e.stopPropagation(); window.Goberna.buscador(); };
    raiz.append(estilo, barra);
    var previo = 0;
    if (!barra.className) document.addEventListener('scroll', function (e) {
      var y = e.target === document ? window.scrollY : e.target.scrollTop;
      if (Math.abs(y - previo) < 8) return;
      barra.classList.toggle('fuera', y > previo && y > 40);
      previo = y;
    }, { capture: true, passive: true });
    document.body.appendChild(caja);
  }
  if (guion.dataset.clic) {
    window.addEventListener('load', function () {
      setTimeout(function () { // espera a que el sistema restaure su propio estado
        var elemento = document.querySelector(guion.dataset.clic);
        if (elemento) elemento.click();
      }, 400);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ponerBoton);
  else ponerBoton();
})();
