// Configuración del portal. En el primer arranque crea el .env con una clave aleatoria.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { crearHash } from '../modules/acceso/clave.js';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const RUTA_ENV = path.join(RAIZ, '.env');

function leerArchivo() {
  if (!fs.existsSync(RUTA_ENV)) return {};
  const lineas = fs.readFileSync(RUTA_ENV, 'utf8').split(/\r?\n/);
  return Object.fromEntries(
    lineas.filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()])
  );
}

export function guardarEnv(cambios) {
  const valores = { PORT: '5200', PORTAL_USUARIO: 'admin', PORTAL_TRUST_PROXY: '0', ...leerArchivo(), ...cambios };
  const texto = Object.entries(valores).map(([k, v]) => `${k}=${v}`).join('\n');
  fs.writeFileSync(RUTA_ENV, `${texto}\n`, { mode: 0o600 });
}

export async function cargarEnv() {
  const valores = { ...leerArchivo(), ...process.env };
  let claveInicial = null;

  if (!valores.PORTAL_CLAVE_HASH || !valores.PORTAL_SECRETO) {
    const nuevos = { PORTAL_SECRETO: valores.PORTAL_SECRETO || randomBytes(32).toString('hex') };
    if (!valores.PORTAL_CLAVE_HASH) {
      claveInicial = randomBytes(9).toString('base64url');
      nuevos.PORTAL_CLAVE_HASH = await crearHash(claveInicial);
    }
    guardarEnv(nuevos);
    Object.assign(valores, nuevos);
  }

  const puertoBruto = valores.PORT ? String(valores.PORT).trim() : '';
  return Object.freeze({
    puerto: puertoBruto ? (/^\d+$/.test(puertoBruto) ? Number(puertoBruto) : puertoBruto) : 5200,
    usuario: valores.PORTAL_USUARIO || 'admin',
    claveHash: valores.PORTAL_CLAVE_HASH,
    secreto: valores.PORTAL_SECRETO,
    confiarEnProxy: valores.PORTAL_TRUST_PROXY === '1',
    claveInicial
  });
}
