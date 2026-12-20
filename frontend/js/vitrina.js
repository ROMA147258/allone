// Página para instituciones: demostraciones y mensaje de propuesta.
const $ = (id) => document.getElementById(id);

function boton(texto, alPulsar, elegido = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.setAttribute('aria-pressed', String(elegido));
  b.addEventListener('click', () => {
    for (const otro of b.parentElement.children) otro.setAttribute('aria-pressed', String(otro === b));
    alPulsar();
  });
  return b;
}

// --- Talleres (nombres y edades del sistema real; edad máxima 99 = sin límite) ---
const TALLERES = [
  ['Baby fútbol', 3, 5], ['Vóley', 5, 99], ['Baile moderno', 5, 99], ['Fútbol', 6, 99], ['Mini rescatista', 6, 12], ['Manualidades', 7, 10],
  ['Preparación de arqueros', 7, 99], ['Reporteros kids', 7, 12], ['Coro infantil', 8, 99], ['Trenza', 13, 99], ['Baile y zumba', 14, 99], ['Oratoria', 14, 99],
  ['Francés básico', 14, 99], ['Maquillaje', 14, 99], ['Repostería', 14, 99], ['Tejido', 16, 99], ['Corte de cabello', 17, 99], ['Carpintería', 18, 99], ['Barman', 18, 99]
];
function verTalleres() {
  const edad = Number($('edad').value);
  // Primero los pensados para esa edad: los de rango más corto y más cercano
  const lista = TALLERES.filter(([, desde, hasta]) => edad >= desde && edad <= hasta).sort((a, b) => a[2] - b[2] || b[1] - a[1]);
  $('r-edad').textContent = `${edad} años`;
  const textos = lista.slice(0, 3).map(([nombre]) => nombre);
  if (lista.length > 3) textos.push(`y ${lista.length - 3} más`);
  $('r-talleres').replaceChildren(...textos.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
}
$('edad').addEventListener('input', verTalleres);
verTalleres();

// --- Canchas (precios del grass sintético) ---
const turno = (hora) => { $('r-canchas').textContent = `Turno de ${hora}:00 a ${hora + 1}:00. Pagas S/ ${hora >= 17 ? 60 : 40}.`; };
$('turnos').append(...[9, 11, 15, 17, 19, 21].map((h) => boton(`${h}:00`, () => turno(h), h === 19)));
turno(19);

// --- Asistente ---
const RESPUESTAS = {
  Limpieza: 'Dime qué hay que recoger y en qué calle. Puedes adjuntar una foto. Te daré un número de ticket.',
  Rentas: 'Puedo orientarte sobre deudas, beneficios y formatos. ¿Qué necesitas?',
  'Registro civil': '¿Matrimonio, divorcio o edictos? Te digo los requisitos paso a paso.',
  'Mi ticket': 'Escribe tu número de ticket y te digo cómo va tu solicitud.'
};
$('temas').append(...Object.entries(RESPUESTAS).map(([tema, texto]) => boton(tema, () => { $('r-chat').textContent = texto; })));

// --- Centro de comando ---
const cola = ['recojo de desmonte', 'poda de árbol', 'corte de grass', 'limpieza de techo', 'venta de troncos'];
const cuenta = { pendientes: 5, camino: 2, resueltas: 8 };
$('atender').addEventListener('click', () => {
  const hecha = cola.shift();
  if (hecha) { cuenta.pendientes -= 1; cuenta.camino += 1; } else if (cuenta.camino) { cuenta.camino -= 1; cuenta.resueltas += 1; } else {
    cola.push('recojo de desmonte', 'poda de árbol', 'corte de grass', 'limpieza de techo', 'venta de troncos');
    Object.assign(cuenta, { pendientes: 5, camino: 2, resueltas: 8 });
  }
  for (const k in cuenta) $(`n-${k}`).textContent = cuenta[k];
  $('r-comando').textContent = cola.length ? `${hecha ? `Cuadrilla en camino: ${hecha}. ` : ''}Siguiente: ${cola[0]}` : cuenta.camino ? 'Nada pendiente. Falta cerrar lo que está en camino.' : 'Todo resuelto.';
  $('atender').textContent = cola.length ? 'Atender la siguiente' : cuenta.camino ? 'Marcar como resuelta' : 'Empezar de nuevo';
});

// --- Control presupuestal ---
const AREAS = [['Limpieza', 82, 400], ['Obras', 54, 900], ['Seguridad', 88, 500], ['Deportes', 37, 150]];
const verArea = ([nombre, gasto, total]) => { $('r-areas').textContent = `${nombre}: gastó S/\u00a0${Math.round(total * gasto / 100)} mil de S/ ${total} mil (${gasto}\u00a0%).`; };
$('areas').append(...AREAS.map((area, i) => {
  const b = boton(area[0], () => verArea(area), i === 1);
  const barra = document.createElement('i');
  b.append(barra);
  requestAnimationFrame(() => requestAnimationFrame(() => barra.style.setProperty('--gasto', `${area[1]}%`)));
  return b;
}));
verArea(AREAS[1]);

// --- Propuesta ---
const SISTEMAS = ['Talleres', 'Canchas', 'Asistente virtual', 'Centro de comando', 'Control presupuestal'];
let contacto = { whatsapp: '', correo: '' };
$('opciones').append(...SISTEMAS.map((nombre) => {
  const etiqueta = document.createElement('label');
  const casilla = Object.assign(document.createElement('input'), { type: 'checkbox', value: nombre, checked: true });
  etiqueta.append(casilla, nombre);
  return etiqueta;
}));
function escribir() {
  const elegidos = [...$('opciones').querySelectorAll(':checked')].map((c) => c.value);
  const entidad = $('entidad').value.trim();
  const hay = elegidos.length > 0;
  const texto = hay
    ? `Hola${entidad ? `, escribo de ${entidad}` : ''}. Nos interesa:\n\n${elegidos.map((s) => `• ${s}`).join('\n')}\n\n¿Podemos coordinar una demostración y recibir una propuesta?`
    : 'Marca al menos un sistema para escribir tu mensaje.';
  $('mensaje').textContent = texto;
  $('copiar').disabled = !hay;
  $('por-whatsapp').hidden = !hay || !contacto.whatsapp;
  $('por-correo').hidden = !hay || !contacto.correo;
  $('por-whatsapp').href = `https://wa.me/${contacto.whatsapp}?text=${encodeURIComponent(texto)}`;
  $('por-correo').href = `mailto:${contacto.correo}?subject=${encodeURIComponent('Propuesta de sistemas Goberna')}&body=${encodeURIComponent(texto)}`;
}
$('pedido').addEventListener('input', escribir);
$('pedido').addEventListener('submit', (e) => e.preventDefault());
$('copiar').addEventListener('click', async () => {
  const copio = await navigator.clipboard.writeText($('mensaje').textContent).then(() => true, () => false);
  window.Goberna.aviso(copio ? 'Mensaje copiado. Pégalo en tu correo o WhatsApp.' : 'No se pudo copiar. Selecciona el texto y cópialo.', copio ? 'ok' : 'mal');
});
escribir();
fetch('/portal/sistemas').then((r) => r.json()).then((d) => { contacto = { ...contacto, ...d.contacto }; escribir(); }).catch(() => { /* queda el botón de copiar */ });
