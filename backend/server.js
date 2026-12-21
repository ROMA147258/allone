// Punto de entrada: levanta los sistemas y abre el portal en un solo puerto.
import http from 'node:http';
import path from 'node:path';
import { cargarEnv, RAIZ } from './src/core/env.js';
import { crearApp } from './src/app.js';
import { crearEstaticos } from './src/modules/portal/estaticos.js';
import { crearProcesos } from './src/modules/sistemas/procesos.js';
import { SISTEMAS } from './sistemas.config.js';

async function iniciar() {
  const env = await cargarEnv();
  const procesos = crearProcesos({ sistemas: SISTEMAS, carpetaApps: path.join(RAIZ, 'apps') });
  const servirEstatico = crearEstaticos(path.join(RAIZ, 'frontend'));
  const servidor = http.createServer(crearApp({ env, sistemas: SISTEMAS, procesos, servirEstatico }));

  servidor.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `[portal] El puerto ${env.puerto} ya está en uso.` : e);
    procesos.detener();
    process.exit(1);
  });

  let iniciados = false;
  const arrancarHijos = () => {
    if (iniciados) return;
    iniciados = true;
    procesos.iniciar();
  };

  servidor.listen(env.puerto, () => {
    console.log(`[portal] Abierto en http://localhost:${env.puerto}`);
    if (env.claveInicial) {
      console.log(`[portal] CLAVE INICIAL (se muestra una sola vez) → usuario: ${env.usuario}  contraseña: ${env.claveInicial}`);
    }
    arrancarHijos();
  });

  // En LiteSpeed (lsnode.js) el callback de listen() puede no dispararse al interceptar el socket.
  setTimeout(arrancarHijos, 500).unref();

  for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(senal, () => { procesos.detener(); process.exit(0); });
  }
}

iniciar().catch((e) => {
  console.error('[portal] Error al iniciar:', e);
  process.exit(1);
});
