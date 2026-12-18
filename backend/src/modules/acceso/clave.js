// Hash de la clave del portal: scrypt con sal individual. Formato "sal.hash" en hexadecimal.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);

export async function crearHash(clave) {
  const sal = randomBytes(16);
  const hash = await derivar(clave, sal, 64);
  return `${sal.toString('hex')}.${hash.toString('hex')}`;
}

export async function claveCorrecta(clave, guardado) {
  const [sal, hash] = String(guardado).split('.').map((p) => Buffer.from(p, 'hex'));
  if (!sal?.length || hash?.length !== 64) return false;
  return timingSafeEqual(await derivar(clave, sal, 64), hash);
}
