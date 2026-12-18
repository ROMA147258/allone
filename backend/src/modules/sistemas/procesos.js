// Arranca cada sistema en un puerto interno libre y lo vuelve a levantar si se cae.
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PRECARGA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'solo-local.cjs');
const ESPERA_MAX_MS = 30_000;

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const prueba = net.createServer();
    prueba.once('error', reject);
    prueba.listen(0, '127.0.0.1', () => {
      const { port } = prueba.address();
      prueba.close(() => resolve(port));
    });
  });
}

function responde(puerto) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port: puerto, path: '/', timeout: 2000 }, (res) => {
      res.resume();
      resolve(res.statusCode < 500);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

function entornoPara(puerto) {
  const heredado = Object.entries(process.env).filter(([k]) => !k.startsWith('PORTAL_'));
  return { ...Object.fromEntries(heredado), PORT: String(puerto), BACKEND_PORT: String(puerto) };
}

export function crearProcesos({ sistemas, carpetaApps, registrar = console.log }) {
  const estados = new Map(sistemas.map((s) => [s.id, { puerto: 0, listo: false, hijo: null, espera: 1000 }]));
  let cerrando = false;

  async function levantar(sistema) {
    const estado = estados.get(sistema.id);
    estado.puerto = await puertoLibre();
    if (cerrando) return;
    const hijo = spawn(process.execPath, ['--require', PRECARGA, sistema.entrada], {
      cwd: path.join(carpetaApps, sistema.id),
      env: entornoPara(estado.puerto),
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'], // el canal ipc avisa al sistema si el portal se cierra
      windowsHide: true
    });
    estado.hijo = hijo;
    const anotar = (d) => String(d).split(/\r?\n/).filter((l) => l.trim()).forEach((l) => registrar(`[${sistema.id}] ${l}`));
    hijo.stdout.on('data', anotar);
    hijo.stderr.on('data', anotar);
    hijo.on('error', (e) => registrar(`[${sistema.id}] no se pudo iniciar: ${e.message}`));
    hijo.on('close', (codigo) => {
      estado.listo = false;
      estado.hijo = null;
      if (cerrando) return;
      registrar(`[${sistema.id}] se detuvo (código ${codigo}). Reintento en ${estado.espera / 1000} s.`);
      setTimeout(() => levantar(sistema), estado.espera).unref();
      estado.espera = Math.min(estado.espera * 2, ESPERA_MAX_MS);
    });
    await esperarListo(estado, hijo);
  }

  async function esperarListo(estado, hijo) {
    for (let i = 0; i < 150 && estado.hijo === hijo && !cerrando; i += 1) {
      if (await responde(estado.puerto)) {
        estado.listo = estado.hijo === hijo;
        setTimeout(() => { if (estado.hijo === hijo) estado.espera = 1000; }, 60_000).unref();
        return;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  return {
    iniciar: () => Promise.all(sistemas.map(levantar)),
    puerto: (id) => (estados.get(id)?.listo ? estados.get(id).puerto : null),
    detener() {
      cerrando = true;
      for (const { hijo } of estados.values()) hijo?.kill();
    }
  };
}
