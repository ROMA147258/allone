// POST /portal/entrar y POST /portal/salir
import { timingSafeEqual, createHash } from 'node:crypto';
import { claveCorrecta } from './clave.js';
import { json, leerJson } from '../../core/respuesta.js';

const huella = (texto) => createHash('sha256').update(texto).digest();

export function crearAcceso({ env, sesiones, intentos }) {
  async function entrar(req, res, cliente) {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) {
      return json(res, 415, { error: 'Solicitud no válida.' });
    }
    if (intentos.bloqueada(cliente.ip)) {
      return json(res, 429, { error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' });
    }
    const { usuario, clave } = await leerJson(req);
    if (typeof usuario !== 'string' || typeof clave !== 'string' || clave.length > 200) {
      return json(res, 400, { error: 'Escribe tu usuario y tu contraseña.' });
    }
    intentos.registrarIntento(cliente.ip); // antes de calcular el hash, para contar también los simultáneos
    const claveOk = await claveCorrecta(clave, env.claveHash);
    const usuarioOk = timingSafeEqual(huella(usuario.trim().toLowerCase()), huella(env.usuario.toLowerCase()));
    if (!claveOk || !usuarioOk) {
      return json(res, 401, { error: 'El usuario o la contraseña no coinciden.' });
    }
    intentos.olvidar(cliente.ip);
    res.setHeader('Set-Cookie', sesiones.cookieNueva(cliente.https));
    return json(res, 200, { ok: true });
  }

  function salir(req, res, cliente) {
    res.setHeader('Set-Cookie', sesiones.cookieVacia(cliente.https));
    return json(res, 200, { ok: true });
  }

  return { entrar, salir };
}
