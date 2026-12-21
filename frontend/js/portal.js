// Pinta los servicios y el estado de la sesión.
const $ = (id) => document.getElementById(id);
const REVISION_MS = 4000;
function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

// Dibujo de cada sistema (trazos sobre una cuadrícula de 24). Si llega uno nuevo, usa el genérico.
const ICONOS = {
  talleres: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  canchas: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M12 4.5v15M2.5 9.5h3v5h-3M21.5 9.5h-3v5h3"/><circle cx="12" cy="12" r="2.5"/>',
  chatbot: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  'dashboard-chat': '<path d="M12 21c-4.5-5-7-8.3-7-11.5a7 7 0 0 1 14 0c0 3.2-2.5 6.5-7 11.5z"/><circle cx="12" cy="9.5" r="2.5"/>',
  dashboard: '<path d="M3 21h18M6 21v-7M11 21V5M16 21v-10M20.5 21v-4"/>',
  generico: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'
};

function estado(sistema, sesion) {
  if (!sistema.disponible) return ['No disponible', 'fuera'];
  if (!sistema.privado) return ['Acceso libre', ''];
  return sesion ? ['Sesión activa', ''] : ['Requiere sesión', 'llave'];
}

// Captura real de cada sistema (frontend/img/<id>.jpg, 800×500).
const IMAGENES = {
  talleres: { src: '/portal/img/talleres.jpg', width: 800, height: 500 },
  canchas: { src: '/portal/img/canchas.jpg', width: 800, height: 500 },
  chatbot: { src: '/portal/img/chatbot.jpg', width: 800, height: 500 },
  'dashboard-chat': { src: '/portal/img/dashboard-chat.jpg', width: 800, height: 500 },
  dashboard: { src: '/portal/img/dashboard.jpg', width: 800, height: 500 }
};

function tarjeta(sistema, sesion) {
  const item = crear('li', sistema.disponible ? 'tarjeta' : 'tarjeta apagado');
  const figura = crear(sistema.disponible ? 'a' : 'div', 'figura'); // repite el botón principal: fuera del teclado y del lector
  figura.setAttribute('aria-hidden', 'true');
  if (sistema.disponible) { figura.href = sistema.url; figura.tabIndex = -1; figura.dataset.texto = sistema.nombre; }
  if (IMAGENES[sistema.id]) {
    const marco = crear('span', 'marco');
    const imagen = crear('img');
    Object.assign(imagen, IMAGENES[sistema.id], { alt: '', loading: 'lazy' });
    marco.append(imagen);
    figura.append(marco);
  }
  const [nota, clase] = estado(sistema, sesion);
  const cuerpo = crear('div', 'cuerpo');
  const encabezado = crear('div', 'encabezado');
  const insignia = crear('span', 'insignia');
  insignia.setAttribute('aria-hidden', 'true');
  insignia.innerHTML = `<svg viewBox="0 0 24 24">${ICONOS[sistema.id] || ICONOS.generico}</svg>`;
  encabezado.append(insignia, crear('span', `pildora ${clase}`, nota));
  const datos = crear('div');
  datos.append(crear('h3', '', sistema.nombre), crear('p', '', sistema.descripcion));
  cuerpo.append(encabezado, datos);
  item.append(figura, cuerpo);
  if (!sistema.disponible) {
    cuerpo.append(crear('p', 'espera', 'Se está iniciando o está en mantenimiento. Aparecerá aquí en cuanto vuelva.'));
    return item;
  }

  const tareas = crear('ul', 'tareas');
  tareas.append(...sistema.tareas.map((t) => {
    const enlace = crear('a', '', t.texto);
    enlace.href = sistema.url + t.ruta;
    const li = crear('li');
    li.append(enlace);
    return li;
  }));
  const abrir = crear('a', 'boton', sistema.accion);
  abrir.href = sistema.url;
  abrir.dataset.texto = sistema.nombre;
  if (sistema.privado) abrir.setAttribute('aria-label', `${sistema.accion} ${sistema.nombre}`);
  cuerpo.append(tareas, abrir);
  return item;
}

// Las tarjetas entran al asomar en pantalla.
const alAsomar = 'IntersectionObserver' in window && new IntersectionObserver((vistas) => {
  for (const v of vistas) {
    if (!v.isIntersecting) continue;
    v.target.classList.remove('porver');
    alAsomar.unobserve(v.target);
  }
}, { rootMargin: '0px 0px -8% 0px' });

// --- Presentación: avanza sola; la barra de cada pestaña marca el tiempo (7 s, en portal.css) ---
const laminas = [...document.querySelectorAll('.lamina')];
const portada = document.querySelector('.portada');
const pestanas = $('pestanas');
let catalogo = [];
let actual = 0;

function mostrar(n) {
  actual = (n + laminas.length) % laminas.length;
  laminas.forEach((l, i) => l.classList.toggle('activa', i === actual));
  [...pestanas.children].forEach((b, i) => b.setAttribute('aria-current', String(i === actual)));
  const boton = pestanas.children[actual];
  if (boton && pestanas.scrollWidth > pestanas.clientWidth) { // en pantallas angostas la pestaña activa queda a la vista
    pestanas.scrollTo({ left: boton.offsetLeft - (pestanas.clientWidth - boton.offsetWidth) / 2, behavior: 'smooth' });
  }
  const sistema = catalogo.find((s) => s.id === laminas[actual].dataset.id);
  if (!sistema) return;
  $('l-nombre').textContent = sistema.nombre;
  $('l-texto').textContent = sistema.disponible ? sistema.descripcion : 'No disponible por ahora';
  $('l-enlace').textContent = sistema.accion;
  $('l-enlace').href = sistema.url;
  $('l-enlace').hidden = !sistema.disponible;
}

function pintarPresentacion(sistemas) {
  catalogo = sistemas;
  if (!pestanas.children.length) {
    pestanas.append(...laminas.map((l, i) => {
      const boton = crear('button');
      boton.type = 'button';
      boton.append(crear('i'), crear('span', '', sistemas.find((s) => s.id === l.dataset.id)?.nombre));
      boton.addEventListener('click', () => mostrar(i));
      return boton;
    }));
  }
  mostrar(actual);
}
pestanas.addEventListener('animationend', () => mostrar(actual + 1));
pestanas.addEventListener('keydown', (e) => {
  const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!paso) return;
  e.preventDefault();
  mostrar(actual + paso);
  pestanas.children[actual].focus({ preventScroll: true });
});
$('pausa').addEventListener('click', () => {
  const detenida = portada.classList.toggle('detenida');
  $('pausa').setAttribute('aria-label', detenida ? 'Reanudar la presentación' : 'Pausar la presentación');
});
$('anterior').addEventListener('click', () => mostrar(actual - 1));
$('siguiente').addEventListener('click', () => mostrar(actual + 1));
laminas[0].classList.add('activa');

// Deslizar con el dedo sobre la presentación cambia de sistema.
let toque = null;
const zona = document.querySelector('.laminas');
zona.addEventListener('pointerdown', (e) => { toque = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }; });
zona.addEventListener('pointercancel', () => { toque = null; });
zona.addEventListener('pointerup', (e) => {
  if (!toque) return;
  const dx = e.clientX - toque.x;
  const dy = e.clientY - toque.y;
  toque = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) mostrar(actual + (dx < 0 ? 1 : -1));
});

// Lo último que se abrió desde aquí queda guardado en este navegador y encabeza los accesos rápidos.
const RECIENTE = 'goberna.reciente';
function leerReciente() {
  try {
    const r = JSON.parse(localStorage.getItem(RECIENTE));
    return r && typeof r.texto === 'string' && typeof r.href === 'string' ? r : null;
  } catch { return null; }
}
document.addEventListener('click', (e) => {
  const enlace = e.target.closest?.('.tareas a, .cuerpo > .boton, .figura[href], .rapidos a');
  if (!enlace) return;
  const texto = enlace.dataset.texto || enlace.textContent;
  try { localStorage.setItem(RECIENTE, JSON.stringify({ texto, href: enlace.getAttribute('href') })); } catch { /* navegación privada: no se guarda */ }
});

function pintarRapidos(sistemas) {
  const chip = (texto, href, clase) => {
    const enlace = crear('a', clase, texto);
    enlace.href = href;
    enlace.dataset.texto = texto;
    const li = crear('li');
    li.append(enlace);
    return li;
  };
  const reciente = leerReciente();
  const vigente = reciente && sistemas.some((s) => s.disponible && reciente.href.startsWith(s.url));
  const enlaces = sistemas.filter((s) => s.disponible && !s.privado && s.tareas.length)
    .map((s) => ({ texto: s.tareas[0].texto, href: s.url + s.tareas[0].ruta }))
    .filter((t) => !vigente || t.href !== reciente.href)
    .map((t) => chip(t.texto, t.href));
  if (vigente) {
    const primero = chip(reciente.texto, reciente.href, 'reciente');
    primero.firstChild.prepend(crear('span', 'oculto', 'Continuar donde lo dejaste: '));
    enlaces.unshift(primero);
  }
  $('rapidos').querySelector('ul').replaceChildren(...enlaces);
  $('rapidos').hidden = !enlaces.length;
}

function pintarEstado(sistemas) {
  const listos = sistemas.filter((s) => s.disponible).length;
  $('enlinea').dataset.estado = listos === sistemas.length ? 'bien' : 'parcial';
  $('enlinea').lastElementChild.textContent = listos === sistemas.length
    ? `${listos} sistemas en línea`
    : `${listos} de ${sistemas.length} sistemas en línea`;
}

function pintar({ sesion, sistemas }) {
  pintarPresentacion(sistemas);
  pintarRapidos(sistemas);
  pintarEstado(sistemas);
  for (const [id, privado] of [['lista-publicos', false], ['lista-internos', true]]) {
    const tarjetas = sistemas.filter((s) => Boolean(s.privado) === privado).map((s) => tarjeta(s, sesion));
    const primera = $(id).hasAttribute('aria-busy');
    $(id).replaceChildren(...tarjetas);
    $(id).removeAttribute('aria-busy');
    if (primera && alAsomar) tarjetas.forEach((t) => { t.classList.add('porver'); alAsomar.observe(t); });
  }
  if ($('entrar')) $('entrar').hidden = sesion;
  $('salir').hidden = !sesion;
  if ($('entrar-gestion')) $('entrar-gestion').hidden = sesion;
  $('nota-gestion').textContent = sesion ? 'Tu sesión está activa: entra directo a cualquiera de los dos.' : 'Una sola clave abre los dos sistemas.';
}

let anterior = '';
async function actualizar() {
  let faltan = true;
  try {
    const r = await fetch('/portal/sistemas');
    if (!r.ok) throw new Error(String(r.status));
    const datos = await r.json();
    const firma = JSON.stringify(datos);
    if (firma !== anterior) pintar(datos); // solo repinta si algo cambió, para no perder el foco del teclado
    anterior = firma;
    faltan = datos.sistemas.some((s) => !s.disponible);
    $('aviso').hidden = true;
  } catch {
    $('aviso').textContent = 'No pudimos cargar los servicios. Revisa tu conexión; seguiremos intentando.';
    $('aviso').hidden = false;
    $('enlinea').dataset.estado = 'mal';
    $('enlinea').lastElementChild.textContent = 'Sin conexión con el portal';
  }
  if (faltan) setTimeout(actualizar, REVISION_MS);
}

$('buscar').addEventListener('click', () => window.Goberna.buscador());
$('buscar-barra').addEventListener('click', () => window.Goberna.buscador());
window.Goberna.iluminar('.tarjeta:not(.apagado)');

$('salir').addEventListener('click', async () => {
  const salio = await fetch('/portal/salir', { method: 'POST' }).then((r) => r.ok, () => false);
  window.Goberna.aviso(salio ? 'Cerraste sesión en todos los sistemas.' : 'No se pudo cerrar la sesión. Revisa tu conexión.', salio ? 'ok' : 'mal');
  actualizar();
});
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  anterior = ''; // al volver con "atrás" se repinta: los accesos rápidos muestran lo recién abierto
  actualizar();
});

// El menú marca la sección que se está leyendo.
if ('IntersectionObserver' in window) {
  const espia = new IntersectionObserver((vistas) => {
    for (const v of vistas) {
      const enlace = document.querySelector(`.atajos a[href="#${v.target.id}"]`);
      if (v.isIntersecting) enlace.setAttribute('aria-current', 'true'); else enlace.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('.directorio').forEach((s) => espia.observe(s));
}

// Botón para volver arriba: aparece al bajar más de una pantalla.
const alDesplazar = () => { $('arriba').hidden = window.scrollY < window.innerHeight; };
window.addEventListener('scroll', alDesplazar, { passive: true });
$('arriba').addEventListener('click', () => { window.scrollTo({ top: 0 }); $('titulo').focus({ preventScroll: true }); });
alDesplazar();
actualizar();
