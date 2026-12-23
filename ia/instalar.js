// Descarga lo que falte (motor y modelo) dentro de esta carpeta. No instala nada en Windows. Se puede repetir sin riesgo.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ia = require('./asistente.js');

const VERSION = 'v0.40.25';
const ZIP = path.join(__dirname, 'motor.zip');
const correr = (programa, args, opciones = {}) => {
  const r = spawnSync(programa, args, { stdio: 'inherit', ...opciones });
  if (r.status !== 0) throw new Error(`Falló: ${path.basename(programa)} ${args[0]}`);
};

(async () => {
  if (!fs.existsSync(ia.MOTOR)) {
    if (process.platform !== 'win32') throw new Error('En Linux o Mac, descarga Ollama de https://ollama.com y descomprímelo en ia/motor.');
    console.log('Descargando el motor (1.8 GB)...');
    correr('curl.exe', ['-L', '--fail', '--retry', '3', '-C', '-', '-o', ZIP, `https://github.com/ollama/ollama/releases/download/${VERSION}/ollama-windows-amd64.zip`]);
    fs.mkdirSync(path.dirname(ia.MOTOR), { recursive: true });
    correr(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', ZIP, '-C', path.dirname(ia.MOTOR)]);
    fs.unlinkSync(ZIP);
  }
  fs.mkdirSync(ia.MODELOS, { recursive: true });
  if (!(await ia.encender())) throw new Error('El motor no arrancó.');
  console.log(`Descargando o revisando el modelo ${ia.config.modelo}...`);
  const bajar = () => correr(ia.MOTOR, ['pull', ia.config.modelo], { env: { ...process.env, OLLAMA_HOST: `127.0.0.1:${ia.config.puerto}` } });
  for (let intento = 1; ; intento += 1) { // si se corta internet, sigue donde quedó
    try { bajar(); break; } catch (e) { if (intento === 5) throw e; console.log('Se cortó la descarga. Reintentando...'); }
  }
  console.log('\nListo. Pruébala con probar_ia.bat; el chatbot la usará la próxima vez que se encienda.');
  process.exit(0);
})().catch((e) => { console.error(`\n[ FALLO ] ${e.message}`); process.exit(1); });
