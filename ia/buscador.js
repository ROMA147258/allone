// Reúne la información municipal y elige los textos que tratan de lo que preguntó el vecino.
// Fuentes: las fichas y respuestas del chatbot (apps/chatbot) y los archivos .md de ia/conocimiento.
const fs = require('fs');
const path = require('path');

const CHAT = path.join(__dirname, '..', 'apps', 'chatbot');
const CARPETA = path.join(__dirname, 'conocimiento');
const { normalizar, clave } = require(path.join(CHAT, 'Cerebro.js'));

const VACIAS = new Set(('a al algo como con cual cuando cuanto cuanta de del desde donde e el ella en es esa ese eso esta este esto estoy ha hay he hola la las le les lo los '
  + 'mas me mi mis muy necesito ni no nos o para pero por porque puede puedo que quien quiero quisiera se ser si sin sobre son soy su sus tambien te tengo tiene tu '
  + 'un una unas unos usted va voy y ya yo favor gracias hacer hago saber informacion municipalidad').split(' ').map(clave));
const claves = (texto) => normalizar(texto).split(' ').filter((p) => p.length > 1).map(clave).filter((c) => !VACIAS.has(c));

/** Texto de una ficha sin emojis, asteriscos ni instrucciones del menú. */
function limpiar(texto) {
  return String(texto).replace(/<[^>]+>/g, ' ')
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\u20E3✔]/gu, '').replace(/\*/g, '')
    .split('\n').map((l) => l.trim()).filter((l) => l && !/^(escribe|toca|elige|selecciona)\b/i.test(l)).join('\n');
}

function leerExtras() {
  let archivos = [];
  try { archivos = fs.readdirSync(CARPETA).filter((f) => f.endsWith('.md')); } catch { return []; }
  return archivos.flatMap((f) => fs.readFileSync(path.join(CARPETA, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '')
    .split(/^## +/m).slice(1).map((s) => {
      const [titulo, ...resto] = s.split(/\r?\n/);
      return { titulo: titulo.trim(), texto: resto.join('\n').trim(), frases: '', extra: true };
    }).filter((s) => s.texto));
}

function leerChatbot() {
  const conocimiento = require(path.join(CHAT, 'Palabras clave.js'));
  const pagina = {};
  new Function('window', fs.readFileSync(path.join(CHAT, 'Muestra opciones.js'), 'utf8'))(pagina);
  return {
    contacto: conocimiento.contacto,
    textos: [
      ...conocimiento.tramites.map((t) => ({ id: t.id, titulo: t.nombre, texto: limpiar(pagina.chatMenus[t.id]), frases: t.palabras.join(' ') })),
      ...conocimiento.informacion.map((t) => ({ titulo: t.palabras[0], texto: limpiar(t.respuesta), frases: t.palabras.join(' ') }))
    ]
  };
}

function indexar(textos) {
  const apariciones = new Map();
  for (const t of textos) {
    t.enTitulo = new Set(claves(t.titulo));
    t.enFrases = new Set(claves(t.frases));
    t.enTexto = new Set(claves(t.texto));
    for (const c of new Set([...t.enTitulo, ...t.enFrases, ...t.enTexto])) apariciones.set(c, (apariciones.get(c) || 0) + 1);
  }
  return { textos, peso: (c) => Math.log(1 + textos.length / (apariciones.get(c) || textos.length)) };
}

const chatbot = leerChatbot();
let indice = null;
let version = '';

function actual() {
  let v = '';
  try { v = fs.readdirSync(CARPETA).map((f) => f + fs.statSync(path.join(CARPETA, f)).mtimeMs).join('|'); } catch { /* sin carpeta */ }
  if (!indice || v !== version) { indice = indexar([...chatbot.textos, ...leerExtras()]); version = v; }
  return indice;
}

/** Textos relacionados con la pregunta, del más al menos cercano, sin pasar de `maximo` letras. */
function buscar(pregunta, maximo = 1200) {
  const { textos, peso } = actual();
  const pedidas = [...new Set(claves(pregunta))];
  const cubiertas = new Set(); // lo ya explicado pesa menos: así entran los dos asuntos de "escombros y arbitrios"
  const puntaje = (t) => pedidas.reduce((s, c) => s + peso(c) * (cubiertas.has(c) ? 0.4 : 1)
    * (t.enTitulo.has(c) ? 2 : t.enFrases.has(c) ? 1.5 : t.enTexto.has(c) ? 0.7 : 0), 0) * (t.extra ? 1.3 : t.id ? 1.15 : 1);

  const elegidos = [];
  let restantes = textos;
  let primero = 0;
  let libre = maximo;
  while (elegidos.length < 2 && libre >= 150) {
    const [mejor] = restantes.map((t) => ({ t, puntos: puntaje(t) })).sort((a, b) => b.puntos - a.puntos);
    if (!mejor || !mejor.puntos || mejor.puntos < primero * 0.35) break;
    const { t } = mejor;
    primero = primero || mejor.puntos;
    const texto = t.texto.length > libre ? t.texto.slice(0, libre).replace(/\n[^\n]*$/, '') : t.texto;
    elegidos.push({ id: t.id, titulo: t.titulo, texto });
    libre -= texto.length;
    pedidas.forEach((c) => { if (t.enTitulo.has(c) || t.enFrases.has(c)) cubiertas.add(c); });
    restantes = restantes.filter((x) => x !== t);
  }
  return elegidos;
}

const GENERICAS = new Set('horario atencion servicio requisito permiso costo precio municipal distrito tramite vecino nuevo'.split(' ').map(clave));

/** Palabras de los títulos enseñados en ia/conocimiento: con ellas el chat sabe cuándo ofrecer la IA. */
const ensenado = () => [...new Set(actual().textos.filter((t) => t.extra).flatMap((t) => [...t.enTitulo]))]
  .filter((c) => !GENERICAS.has(c));

module.exports = { buscar, ensenado, contacto: chatbot.contacto, total: () => actual().textos.length };
