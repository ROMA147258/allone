// Arranca cada sistema en un socket Unix (Linux) o puerto interno libre (Windows) y lo vuelve a levantar si se cae.
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PRECARGA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'solo-local.cjs');
const ESPERA_MAX_MS = 30_000;
const USAR_SOCKET = process.platform !== 'win32';

function puertoLibre(respaldo) {
  return new Promise((resolve) => {
    let terminado = false;
    const listo = (p) => { if (!terminado) { terminado = true; resolve(p); } };
    const prueba = net.createServer();
    const reloj = setTimeout(() => { try { prueba.close(); } catch {} listo(respaldo); }, 1500);
    prueba.once('error', () => { clearTimeout(reloj); listo(respaldo); });
    prueba.listen(0, '127.0.0.1', () => {
      clearTimeout(reloj);
      const dir = prueba.address();
      const port = dir && typeof dir === 'object' && dir.port ? dir.port : respaldo;
      prueba.close(() => listo(port));
    });
  });
}

function responde(destino) {
  return new Promise((resolve) => {
    const red = typeof destino === 'string' ? { socketPath: destino } : { host: '127.0.0.1', port: destino };
    const req = http.get({ ...red, path: '/', timeout: 2000 }, (res) => {
      res.resume();
      resolve(res.statusCode < 500);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

function entornoPara(puerto, socket) {
  const bloqueadas = /^(PORTAL_|LSAPI_|LSNODE_|LSPHP_|NODE_OPTIONS$)/;
  const heredado = Object.entries(process.env).filter(([k]) => !bloqueadas.test(k));
  const extra = socket ? { PORTAL_SOCKET: socket, PORT: '0', BACKEND_PORT: '0' } : { PORT: String(puerto), BACKEND_PORT: String(puerto) };
  return { ...Object.fromEntries(heredado), ...extra };
}

export function crearProcesos({ sistemas, carpetaApps, registrar = console.log }) {
  const estados = new Map(sistemas.map((s, i) => [s.id, { puerto: 0, respaldo: 41201 + i, listo: false, hijo: null, espera: 1000, avisos: [] }]));
  let cerrando = false;

  function marcarListo(estado, hijo, puerto) {
    if (estado.hijo !== hijo || cerrando) return;
    if (puerto) estado.puerto = puerto;
    estado.listo = true;
    estado.avisos.splice(0).forEach((fn) => fn(estado.puerto));
    setTimeout(() => { if (estado.hijo === hijo) estado.espera = 1000; }, 60_000).unref();
  }

  async function levantar(sistema) {
    const estado = estados.get(sistema.id);
    const socket = USAR_SOCKET ? path.join(os.tmpdir(), `g-${process.pid}-${sistema.id}.sock`) : '';
    if (socket) { try { fs.unlinkSync(socket); } catch {} }
    estado.puerto = socket || await puertoLibre(estado.respaldo);
    if (cerrando) return;
    const hijo = spawn(process.execPath, ['--require', PRECARGA, sistema.entrada], {
      cwd: path.join(carpetaApps, sistema.id),
      env: entornoPara(estado.puerto, socket),
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'], // el canal ipc avisa al sistema si el portal se cierra
      windowsHide: true
    });
    estado.hijo = hijo;
    const anotar = (d, fn = registrar) => String(d).split(/\r?\n/).filter((l) => l.trim()).forEach((l) => fn(`[${sistema.id}] ${l}`));
    hijo.stdout.on('data', (d) => anotar(d, registrar));
    hijo.stderr.on('data', (d) => anotar(d, console.error));
    hijo.on('message', (m) => { if (m?.listo && m.puerto) marcarListo(estado, hijo, m.puerto); });
    hijo.on('error', (e) => console.error(`[${sistema.id}] no se pudo iniciar: ${e.message}`));
    hijo.on('close', (codigo) => {
      estado.listo = false;
      estado.hijo = null;
      if (cerrando) return;
      console.error(`[${sistema.id}] se detuvo (código ${codigo}). Reintento en ${estado.espera / 1000} s.`);
      setTimeout(() => levantar(sistema), estado.espera).unref();
      estado.espera = Math.min(estado.espera * 2, ESPERA_MAX_MS);
    });
    await esperarListo(estado, hijo);
  }

  async function esperarListo(estado, hijo) {
    for (let i = 0; i < 150 && estado.hijo === hijo && !estado.listo && !cerrando; i += 1) {
      if (await responde(estado.puerto)) {
        marcarListo(estado, hijo);
        return;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  function esperar(id, ms = 5000) {
    const estado = estados.get(id);
    if (!estado) return Promise.resolve(null);
    if (estado.listo) return Promise.resolve(estado.puerto);
    return new Promise((resolve) => {
      const fin = (p) => { clearTimeout(reloj); resolve(p); };
      const reloj = setTimeout(() => {
        estado.avisos = estado.avisos.filter((fn) => fn !== fin);
        resolve(estado.listo ? estado.puerto : null);
      }, ms);
      estado.avisos.push(fin);
    });
  }

  return {
    iniciar: () => Promise.all(sistemas.map(levantar)),
    puerto: (id) => (estados.get(id)?.listo ? estados.get(id).puerto : null),
    esperar,
    esperarTodos: (ms = 3500) => Promise.all(sistemas.map((s) => esperar(s.id, ms))),
    detener() {
      cerrando = true;
      for (const estado of estados.values()) {
        estado.hijo?.kill();
        if (typeof estado.puerto === 'string') { try { fs.unlinkSync(estado.puerto); } catch {} }
      }
    }
  };
}
