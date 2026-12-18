// bin/lib/net.js — Utilidades de red compartidas por start.js y tunnel.js.
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const VIRTUAL_NIC = /vmware|virtualbox|vbox|vethernet|hyper-v|wsl|docker|loopback|tailscale|zerotier|vpn/i;

/** IP de la red real (Wi-Fi / Ethernet), ignorando adaptadores virtuales (VMware, WSL, Docker...). */
export function getLocalIp() {
  const candidates = [];
  for (const [name, ifaces] of Object.entries(os.networkInterfaces())) {
    for (const iface of ifaces || []) {
      if (iface.family === 'IPv4' && !iface.internal) candidates.push({ name, address: iface.address });
    }
  }
  const real = candidates.filter((c) => !VIRTUAL_NIC.test(c.name));
  const pick = real.find((c) => /wi-?fi|wlan|ethernet|eth|en\d/i.test(c.name)) || real[0] || candidates[0];
  return pick ? pick.address : '127.0.0.1';
}

/** GET a localhost:port (IPv4 o IPv6) — devuelve estado, cuerpo, bytes, latencia y código de error real. */
export function fetchBody(port, urlPath = '/') {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const done = (r) => resolve({ ms: Date.now() - t0, ...r });
    const req = http.get(`http://localhost:${port}${urlPath}`, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk.toString(); });
      res.on('end', () => done({ ok: true, status: res.statusCode, body, bytes: Buffer.byteLength(body) }));
    });
    req.on('error', (err) => done({ ok: false, status: 0, body: '', error: err.code || err.message }));
    req.setTimeout(1500, () => { req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })); });
  });
}

/** Espera hasta que el puerto responda HTTP. `tick` recibe el estado real de cada intento. */
export async function waitForHttp(port, urlPath = '/', { attempts = 120, delay = 500, tick = () => {}, alive = () => true } = {}) {
  for (let i = 1; i <= attempts; i += 1) {
    if (!alive()) throw new Error('el proceso terminó antes de responder');
    const res = await fetchBody(port, urlPath);
    if (res.ok) return res;
    tick(`intento ${i}/${attempts} · ${res.error}`);
    await new Promise((r) => setTimeout(r, delay));
  }
  throw new Error(`sin respuesta HTTP en :${port}${urlPath}`);
}

/** Dual-stack: sin host explícito detecta también IPv6 (:::puerto). */
function canListen(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port);
  });
}

/** true si alguien acepta conexiones en host:port. */
function isListening(host, port) {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port });
    const done = (v) => { sock.destroy(); resolve(v); };
    sock.once('connect', () => done(true));
    sock.once('error', () => done(false));
    sock.setTimeout(500, () => done(false));
  });
}

/** Libre solo si nadie escucha en IPv4 ni IPv6 y además se puede abrir (Windows permite :: aunque ::1 esté tomado). */
export async function isPortFree(port) {
  if (await isListening('127.0.0.1', port)) return false;
  if (await isListening('::1', port)) return false;
  return canListen(port);
}

export async function findFreePort(startPort) {
  for (let p = startPort; p < startPort + 40; p += 1) {
    if (await isPortFree(p)) return p;
  }
  throw new Error(`no hay puerto libre desde ${startPort}`);
}

/** PID que escucha en el puerto (Windows, vía netstat). null si no se puede determinar. */
export function pidOnPort(port) {
  try {
    const rows = execSync('netstat -ano -p tcp', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/);
    const row = rows.find((r) => /LISTEN/i.test(r) && new RegExp(`[:.]${port}\\s`).test(r));
    return row ? row.trim().split(/\s+/).pop() : null;
  } catch { return null; }
}

/** true si el PID existe y es un proceso node.exe (Windows reutiliza PIDs para otros programas). */
function isNodePid(pid) {
  try {
    const out = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return /^"node\.exe"/im.test(out);
  } catch { return false; }
}

/**
 * Borra candados de Vite huérfanos (quedan al cerrar con taskkill /F y bloquean el siguiente arranque
 * con "Found another Vite dev process"). Solo borra los que no pertenecen a un node.exe vivo.
 */
export function clearStaleViteLocks(webDir) {
  const lockDir = path.join(webDir, 'node_modules', '.vite', 'lock');
  let files = [];
  try { files = fs.readdirSync(lockDir).filter((f) => f.endsWith('.json')); } catch { return; }
  for (const file of files) {
    const lockPath = path.join(lockDir, file);
    try {
      const { pid } = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
      if (!pid || !isNodePid(pid)) fs.unlinkSync(lockPath);
    } catch { try { fs.unlinkSync(lockPath); } catch {} }
  }
}

/** Mata un proceso y todo su árbol (npm → concurrently → node/vite). */
export function killTree(pid) {
  if (!pid) return;
  try { execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' }); } catch {}
}
