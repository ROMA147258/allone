// Se inserta en las páginas de cada sistema para que convivan bajo un mismo enlace:
//   1. separa lo que cada uno guarda en el navegador (varios usan las mismas claves);
//   2. dirige sus llamadas "/api/..." a su propio prefijo;
//   3. añade el botón para volver al portal;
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
      'a{position:fixed;left:0;bottom:80px;z-index:2147483000;display:flex;align-items:center;min-height:48px;padding:0 12px 0 10px;' +
      'border-radius:0 10px 10px 0;background:#04213c;color:#fff;border:1px solid #f5af31;border-left:0;' +
      'font:600 14px/1 "IBM Plex Sans",system-ui,sans-serif;text-decoration:none}' +
      'a:hover{background:#f5af31;color:#04213c}a:focus-visible{outline:3px solid #f5af31;outline-offset:3px}' +
      'a.arriba{bottom:auto;top:16px}' +
      'span{margin-left:8px}@media(max-width:700px){a{padding:0 10px}span{display:none}}@media print{a{display:none}}';
    var enlace = document.createElement('a');
    enlace.href = '/';
    if ('arriba' in guion.dataset) enlace.className = 'arriba';
    enlace.setAttribute('aria-label', 'Volver al portal');
    enlace.textContent = '←';
    var texto = document.createElement('span');
    texto.textContent = 'Portal';
    enlace.appendChild(texto);
    raiz.append(estilo, enlace);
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
