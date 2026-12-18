// bin/tunnel.js — Enlace público temporal con Cloudflare Tunnel
import { spawn, exec, execSync } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHackerLoader } from './hackerLoader.js';
import { descargarCloudflared } from './lib/cloudflared.js';
import { fetchBody, waitForHttp, findFreePort, killTree, getLocalIp } from './lib/net.js';

// ── Configuración del proyecto ──────────────────────────────────────────
const TITLE = 'PORTAL GOBERNA · ENLACE PÚBLICO';
const PROJECT_REGEX = /Goberna \| Servicios en línea/i;
const SERVER = { port: 5200, path: '/', cwd: '.', entry: 'backend/server.js' };
const SOURCE_DIR = 'backend/src';
const CONECTAR_MS = 30_000;      // espera a que un túnel quede conectado
const PUBLICAR_MS = 1_200_000;   // Cloudflare ha tardado entre 1 y 10 minutos en publicar un enlace, y alguno no llega
const RESERVA_MS = [0, 150_000, 300_000, 600_000]; // cuándo se pide cada enlace: gana el primero que funcione
const ACIERTOS = 3;              // veces seguidas que debe abrir (al principio puede cortarse)
// ────────────────────────────────────────────────────────────────────────

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN_DIR = path.join(ROOT_DIR, 'bin');
const CLOUDFLARED_BIN = path.join(BIN_DIR, 'cloudflared.exe');
const loader = createHackerLoader({ title: TITLE, sourceDir: path.join(ROOT_DIR, SOURCE_DIR) });
const childProcs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function copyToClipboard(text) {
  try {
    const clip = spawn('clip', [], { stdio: ['pipe', 'ignore', 'ignore'] });
    clip.stdin.write(text);
    clip.stdin.end();
    return true;
  } catch {
    return false;
  }
}

async function isThisProject(svc) {
  const res = await fetchBody(svc.port, svc.path);
  return res.ok && PROJECT_REGEX.test(res.body);
}

async function ensureServer() {
  loader.step(`Escaneando puerto local :${SERVER.port}`);
  if (await isThisProject(SERVER)) {
    loader.step(`Servidor ya activo en :${SERVER.port} · reutilizando`);
    return SERVER.port;
  }

  const port = await findFreePort(SERVER.port);
  loader.step(`Levantando servidor local en :${port}`);
  const proc = spawn(process.execPath, [SERVER.entry], {
    cwd: path.join(ROOT_DIR, SERVER.cwd),
    stdio: ['ignore', 'ignore', 'pipe'],
    env: { ...process.env, PORT: String(port) }
  });
  let exited = false;
  proc.on('exit', () => { exited = true; });
  childProcs.push(proc);

  await waitForHttp(port, SERVER.path, { attempts: 60, delay: 200, alive: () => !exited });
  loader.step(`Servidor local comprometido :${port}`);
  return port;
}

/** IP con la que Cloudflare publicó el enlace, o null. Pregunta por HTTPS para que el DNS del operador no recuerde un "no existe". */
async function ipPublicada(hostname) {
  const preguntar = async (servicio) => {
    const r = await fetch(`${servicio}?name=${hostname}&type=A`, {
      headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(4000)
    });
    const ip = (await r.json()).Answer?.find((a) => a.type === 1)?.data;
    if (!ip) throw new Error('sin publicar');
    return ip;
  };
  return Promise.any(['https://1.1.1.1/dns-query', 'https://dns.google/resolve'].map(preguntar)).catch(() => null);
}

function responde(url, ip) {
  return new Promise((resolve) => {
    const req = https.get(url, {
      timeout: 4000,
      lookup: (_h, opts, cb) => (opts.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4))
    }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

/** Termina con true cuando el enlace abre varias veces seguidas; con false si se acaba el tiempo o el túnel se cierra. */
async function esperarPublicado({ url, proc }, seguir) {
  let aciertos = 0;
  while (seguir() && proc.exitCode === null) {
    const ip = await ipPublicada(new URL(url).hostname);
    aciertos = ip && await responde(url, ip) ? aciertos + 1 : 0;
    if (aciertos >= ACIERTOS) return true;
    await sleep(2000);
  }
  return false;
}

/** Abre un túnel y espera a que quede conectado. Devuelve { proc, url } o { motivo }. */
function conectar(port) {
  return new Promise((resolve) => {
    // Si el programa está dañado se borra, para que la próxima vez se descargue de nuevo.
    const danado = () => {
      try { fs.rmSync(CLOUDFLARED_BIN, { force: true }); } catch { /* en uso */ }
      resolve({ motivo: 'El programa de Cloudflare estaba dañado y se borró. Vuelve a abrir crear_link_temporal.bat para descargarlo.', definitivo: true });
    };
    let proc;
    try {
      proc = spawn(
        CLOUDFLARED_BIN,
        ['tunnel', '--url', `http://127.0.0.1:${port}`, '--protocol', 'http2', '--no-autoupdate'],
        { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
      );
    } catch {
      danado();
      return;
    }
    childProcs.push(proc);
    let registro = '';
    const fallar = (motivo, definitivo = false) => {
      clearTimeout(limite);
      killTree(proc.pid);
      resolve({ motivo, definitivo });
    };
    const limite = setTimeout(() => fallar('Cloudflare no respondió a tiempo.'), CONECTAR_MS);
    const leer = (d) => {
      registro = (registro + d.toString()).slice(-8000);
      if (/429 Too Many Requests|error code: 1015/i.test(registro)) {
        fallar('Cloudflare recibió demasiados pedidos de enlace desde tu conexión. Espera unos minutos y vuelve a probar.', true);
        return;
      }
      const url = registro.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/i)?.[0];
      if (url && /Registered tunnel connection/i.test(registro)) {
        clearTimeout(limite);
        resolve({ proc, url: `${url}/` });
      }
    };
    proc.stdout.on('data', leer);
    proc.stderr.on('data', leer);
    proc.on('error', () => { clearTimeout(limite); danado(); });
    proc.on('exit', () => fallar('El programa de Cloudflare se cerró antes de conectar.'));
  });
}

/** Pide un enlace y, si tarda, otros de reserva sin soltar los anteriores. Se queda con el primero que funcione. */
async function abrirTunel(port) {
  const inicio = Date.now();
  let ganador = null;
  let fallo = null;
  const seguir = () => !ganador && !fallo && Date.now() - inicio < PUBLICAR_MS;
  const motivos = [];

  const probar = async (espera, i) => {
    while (seguir() && Date.now() - inicio < espera) await sleep(500);
    if (!seguir()) return;
    loader.step(i ? `Pidiendo a Cloudflare un enlace de reserva (${i + 1} de ${RESERVA_MS.length})` : 'Conectando túnel cifrado Cloudflare');
    const tunel = await conectar(port);
    if (!tunel.url) {
      motivos.push(tunel.motivo);
      if (tunel.definitivo && !i) fallo = tunel.motivo; // sin ningún enlace en marcha no tiene sentido esperar
      return;
    }
    if (await esperarPublicado(tunel, seguir) && !ganador) ganador = tunel;
    else killTree(tunel.proc.pid);
  };

  const contar = async () => {
    for (let aviso = 30_000; seguir(); await sleep(500)) {
      if (Date.now() - inicio < aviso) continue;
      loader.step(`Cloudflare está publicando el enlace (puede tardar 10 minutos o más, no cierres): ${Math.floor(aviso / 60_000)} min ${(aviso / 1000) % 60} s`);
      aviso += 30_000;
    }
  };

  await Promise.all([...RESERVA_MS.map(probar), contar()]);
  if (ganador) return ganador;
  throw new Error(fallo || (motivos.length === RESERVA_MS.length && motivos[0])
    || `Cloudflare creó los enlaces pero ninguno llegó a funcionar en ${PUBLICAR_MS / 60_000} minutos. Prueba de nuevo más tarde.`);
}

const cleanup = () => { childProcs.forEach((p) => killTree(p.pid)); process.exit(0); };
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

async function main() {
  if (!fs.existsSync(path.join(ROOT_DIR, '.env'))) {
    throw new Error('Ejecuta primero arrancar_servidor.bat para crear tu usuario y contraseña.');
  }
  loader.start();
  const port = await ensureServer();

  if (!fs.existsSync(CLOUDFLARED_BIN)) {
    try {
      await descargarCloudflared(CLOUDFLARED_BIN, (texto) => loader.step(texto));
    } catch (e) {
      throw new Error(`No se pudo descargar el programa de Cloudflare (${e.message}). Revisa tu conexión y vuelve a probar.`);
    }
  }
  const tunnel = await abrirTunel(port);
  try { execSync('ipconfig /flushdns', { stdio: 'ignore' }); } catch { /* no es imprescindible */ }

  await loader.stop(`ACCESO CONCEDIDO · ENLACE PÚBLICO ACTIVO (Cloudflare)`);
  copyToClipboard(tunnel.url);
  console.log(`  \x1b[97mENLACE PÚBLICO:\x1b[0m \x1b[92m\x1b[1m${tunnel.url}\x1b[0m`);
  console.log(`  \x1b[97mWI-FI LOCAL:\x1b[0m    \x1b[96mhttp://${getLocalIp()}:${port}/\x1b[0m`);
  console.log(`  \x1b[97mESTA PC:\x1b[0m        \x1b[96mhttp://localhost:${port}/\x1b[0m`);
  console.log('\n  \x1b[90m(Copiado al portapapeles) No cierres esta ventana: si la cierras, el enlace deja de funcionar.\x1b[0m\n');
  if (process.env.NO_OPEN !== '1') exec(`start "" "${tunnel.url}"`);

  tunnel.proc.on('exit', () => {
    console.log('\n[!] El túnel se cerró. Vuelve a ejecutar crear_link_temporal.bat para generar uno nuevo.');
    cleanup();
  });
}

main().catch(async (err) => {
  await loader.stop('FALLO EN LA CONEXIÓN', false);
  console.error(`[!] Error: ${err.message}`);
  childProcs.forEach((p) => killTree(p.pid));
  process.exit(1);
});