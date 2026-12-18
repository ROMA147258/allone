// Sesión sin estado: cookie firmada con HMAC. Cambiar la clave invalida todas las sesiones.
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'portal_sesion';
const DURACION_S = 8 * 60 * 60;

export function crearSesiones({ secreto, claveHash }) {
  const firmar = (dato) => createHmac('sha256', `${secreto}:${claveHash}`).update(dato).digest();

  function emitir(ahora = Date.now()) {
    const vence = String(Math.floor(ahora / 1000) + DURACION_S);
    return `${vence}.${firmar(vence).toString('base64url')}`;
  }

  function valida(req, ahora = Date.now()) {
    const valor = leerCookie(req.headers.cookie);
    if (!valor) return false;
    const [vence, firma = ''] = valor.split('.');
    if (!/^\d{10}$/.test(vence) || Number(vence) * 1000 <= ahora) return false;
    const recibida = Buffer.from(firma, 'base64url');
    const esperada = firmar(vence);
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  }

  const atributos = (segura) => `Path=/; HttpOnly; SameSite=Lax${segura ? '; Secure' : ''}`;
  return {
    valida,
    cookieNueva: (segura) => `${COOKIE}=${emitir()}; Max-Age=${DURACION_S}; ${atributos(segura)}`,
    cookieVacia: (segura) => `${COOKIE}=; Max-Age=0; ${atributos(segura)}`
  };
}

function leerCookie(cabecera = '') {
  const par = cabecera.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return par ? par.slice(COOKIE.length + 1) : '';
}

/** Quita la cookie del portal antes de reenviar la petición: los sistemas no deben verla. */
export function sinCookiePortal(cabecera = '') {
  return cabecera.split(';').map((c) => c.trim()).filter((c) => c && !c.startsWith(`${COOKIE}=`)).join('; ');
}
