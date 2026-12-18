// bin/start.js — Arrancador local con pantalla de carga estilo hacker (estándar E:\GUIA\www_app)
import { spawn, exec } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHackerLoader } from './hackerLoader.js';
import { fetchBody, waitForHttp, isPortFree, pidOnPort, killTree, getLocalIp } from './lib/net.js';

// ── Configuración del proyecto ──────────────────────────────────────────
const TITLE = 'PORTAL GOBERNA · SERVIDOR LOCAL';
const PROJECT_REGEX = /Goberna \| Servicios en línea/i;
const SERVER = { port: 5200, path: '/', entry: 'backend/server.js' };
const SOURCE_DIR = 'backend/src';
// ────────────────────────────────────────────────────────────────────────

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const loader = createHackerLoader({ title: TITLE, sourceDir: path.join(ROOT, SOURCE_DIR) });
const logBuffer = [];
let srvProc = null;
const C = { w: '\x1b[97m', c: '\x1b[96m', g: '\x1b[90m', y: '\x1b[93m', r: '\x1b[0m' };

async function checkPort() {
  loader.step(`Escaneando puerto local :${SERVER.port}`);
  const res = await fetchBody(SERVER.port, SERVER.path);
  if (res.ok && PROJECT_REGEX.test(res.body)) return true;
  if (await isPortFree(SERVER.port)) return false;
  const pid = pidOnPort(SERVER.port);
  throw new Error(`El puerto :${SERVER.port} está ocupado por otro proceso (PID ${pid ?? '?'}).\n    Libéralo con: taskkill /pid ${pid ?? '<PID>'} /F`);
}

async function launch() {
  loader.step(`Levantando servidor local (${SERVER.entry}) en :${SERVER.port}`);
  srvProc = spawn(process.execPath, [SERVER.entry], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(SERVER.port), FORCE_COLOR: '1' }
  });
  let exited = false;
  srvProc.on('exit', () => { exited = true; });
  srvProc.stdout.on('data', (d) => logBuffer.push(d.toString()));
  srvProc.stderr.on('data', (d) => logBuffer.push(d.toString()));

  await waitForHttp(SERVER.port, SERVER.path, { attempts: 60, delay: 200, alive: () => !exited });
  loader.step(`Nodo local en línea :${SERVER.port}`);

  for (let i = 0; i < 60; i += 1) {
    const { sistemas } = JSON.parse((await fetchBody(SERVER.port, '/portal/sistemas')).body || '{"sistemas":[]}');
    const listos = sistemas.filter((s) => s.disponible).length;
    loader.step(`Sistemas en línea: ${listos} de ${sistemas.length}`);
    if (sistemas.length && listos === sistemas.length) return;
    await new Promise((r) => setTimeout(r, 500));
  }
}

function shutdown() {
  killTree(srvProc?.pid);
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function main() {
  loader.start();
  loader.step(`Verificando runtime Node.js ${process.version}`);
  const reuse = await checkPort();
  if (reuse) loader.step('El servidor de este proyecto ya estaba corriendo');
  else await launch();

  await loader.stop('ACCESO CONCEDIDO · SERVIDOR EN LÍNEA');

  const local = `http://localhost:${SERVER.port}`;
  console.log(`  ${C.w}LOCAL:${C.r}        ${C.c}${local}${C.r}`);
  console.log(`  ${C.w}WI-FI LOCAL:${C.r}  ${C.c}http://${getLocalIp()}:${SERVER.port}${C.r}`);
  const clave = logBuffer.join('').match(/CLAVE INICIAL.*→ (.*)/);
  if (clave) console.log(`\n  ${C.y}ACCESO AL PORTAL (anótalo, solo se muestra esta vez):${C.r}\n  ${C.w}${clave[1]}${C.r}`);
  if (process.env.NO_OPEN !== '1') exec(`start "" "${local}"`);
  if (reuse) {
    console.log(`\n  ${C.g}Ya estaba activo en otra ventana; esta puede cerrarse.${C.r}\n`);
    return;
  }

  console.log(`\n  ${C.g}Ctrl + C para detener el servidor. Logs en vivo:${C.r}\n`);
  process.stdout.write(logBuffer.join(''));
  srvProc.stdout.removeAllListeners('data');
  srvProc.stderr.removeAllListeners('data');
  srvProc.stdout.on('data', (d) => process.stdout.write(d));
  srvProc.stderr.on('data', (d) => process.stderr.write(d));
  srvProc.on('exit', (code) => {
    console.log(`\n[!] El servidor se detuvo (código ${code}).`);
    process.exit(code || 0);
  });
}

main().catch(async (err) => {
  await loader.stop('FALLO AL ARRANCAR', false);
  console.error(`${C.y}[!] ${err.message}${C.r}`);
  const tail = logBuffer.join('').split(/\r?\n/).filter(Boolean).slice(-25);
  if (tail.length) console.error(`\n${C.g}── últimas líneas del servidor ──${C.r}\n${tail.join('\n')}`);
  killTree(srvProc?.pid);
  process.exit(1);
});