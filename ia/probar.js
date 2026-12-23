// Conversa con la IA desde la consola. Uso: node ia/probar.js  |  node ia/probar.js "pregunta"
const readline = require('readline');
const ia = require('./asistente.js');
const { buscar } = require('./buscador.js');

async function una(pregunta) {
  const inicio = Date.now();
  const r = await ia.preguntar(pregunta);
  console.log(`\n${(r && r.texto) || '(La IA no tiene una respuesta confiable: el chatbot contestaría como siempre)'}`);
  console.log(`   Usó: ${buscar(pregunta).map((t) => t.titulo).join(' | ') || 'nada'} · ${((Date.now() - inicio) / 1000).toFixed(1)} s\n`);
}

(async () => {
  if (!ia.instalada()) { console.log('La IA no está instalada en esta carpeta. Ejecuta instalar_ia.bat'); return; }
  const preguntas = process.argv.slice(2);
  console.log(`Cargando ${ia.config.modelo}...`);
  await ia.preparar();
  if (preguntas.length) { for (const p of preguntas) { console.log(`> ${p}`); await una(p); } process.exit(0); }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'Vecino (Enter vacío para salir): ' });
  rl.prompt();
  for await (const linea of rl) { if (!linea.trim()) break; await una(linea); rl.prompt(); }
  process.exit(0);
})();
