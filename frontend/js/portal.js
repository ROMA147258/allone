// Pinta los servicios y el estado de la sesión.
const $ = (id) => document.getElementById(id);
const REVISION_MS = 4000;

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

function estado(sistema, sesion) {
  if (!sistema.disponible) return 'No disponible por ahora';
  return sistema.privado && !sesion ? 'Requiere iniciar sesión' : '';
}

function tarjeta(sistema, sesion) {
  const item = crear('li', sistema.privado ? 'interno' : 'servicio');
  if (!sistema.disponible) item.classList.add('apagado');

  const enlace = crear('a');
  if (sistema.disponible) enlace.href = sistema.url;
  else enlace.setAttribute('aria-disabled', 'true');

  if (!sistema.privado) {
    const foto = crear('img');
    Object.assign(foto, { src: `/portal/img/${sistema.id}.jpg`, alt: '', width: 800, height: 500 });
    enlace.append(foto);
  }
  const cuerpo = crear('div', 'cuerpo');
  cuerpo.append(crear('h3', '', sistema.nombre), crear('p', '', sistema.descripcion));
  const nota = estado(sistema, sesion);
  if (nota) cuerpo.append(crear('p', 'estado', nota));
  enlace.append(cuerpo);
  if (sistema.disponible) enlace.append(crear('span', 'accion', sistema.accion));
  item.append(enlace);
  return item;
}

function pintar({ sesion, sistemas }) {
  for (const [id, privado] of [['lista-publicos', false], ['lista-internos', true]]) {
    $(id).replaceChildren(...sistemas.filter((s) => s.privado === privado).map((s) => tarjeta(s, sesion)));
    $(id).removeAttribute('aria-busy');
  }
  $('entrar').hidden = sesion;
  $('salir').hidden = !sesion;
  $('nota-gestion').textContent = sesion ? 'Tu sesión está activa.' : 'Solo para personal autorizado.';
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
  }
  if (faltan) setTimeout(actualizar, REVISION_MS);
}

$('salir').addEventListener('click', async () => {
  await fetch('/portal/salir', { method: 'POST' }).catch(() => {});
  actualizar();
});
window.addEventListener('pageshow', (e) => { if (e.persisted) actualizar(); });
actualizar();
