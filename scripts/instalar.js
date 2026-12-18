// Instala en paralelo las dependencias de los sistemas que las necesitan.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../apps');
const CARPETAS = ['talleres', 'canchas', 'dashboard/backend'];
const faltan = CARPETAS.filter((c) => !fs.existsSync(path.join(APPS, c, 'node_modules')));

function npm(orden, carpeta) {
  return new Promise((resolve) => {
    const p = spawn(`npm ${orden} --no-fund --no-audit --prefer-offline`, {
      cwd: path.join(APPS, carpeta), shell: true, stdio: ['ignore', 'ignore', 'pipe']
    });
    let error = '';
    p.stderr.on('data', (d) => { error = (error + d).slice(-1500); });
    p.on('close', (codigo) => resolve({ ok: codigo === 0, error }));
  });
}

const resultados = await Promise.all(faltan.map(async (carpeta) => {
  let r = await npm('ci', carpeta);
  if (!r.ok) r = await npm('install', carpeta); // el package-lock de canchas está desfasado
  console.log(r.ok ? `[ OK ] ${carpeta}` : `[ FALLO ] ${carpeta}\n${r.error}`);
  return r.ok;
}));
process.exitCode = resultados.every(Boolean) ? 0 : 1;
