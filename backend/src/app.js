// Puerta de entrada única: portal, login y reparto hacia cada sistema.
import { CONTACTO } from '../sistemas.config.js';
import { crearAcceso } from './modules/acceso/acceso.controller.js';
import { crearControlIntentos } from './modules/acceso/intentos.js';
import { crearSesiones } from './modules/acceso/sesion.js';
import { analizarRuta, nivelAcceso, ubicarSistema } from './modules/sistemas/ruta.js';
import { pidePagina, reenviar } from './modules/sistemas/proxy.js';
import { datosCliente, json, redirigir } from './core/respuesta.js';

export function crearApp({ env, sistemas, procesos, servirEstatico }) {
  const sesiones = crearSesiones(env);
  const acceso = crearAcceso({ env, sesiones, intentos: crearControlIntentos() });

  async function listar(req, res) {
    if (procesos.esperarTodos && sistemas.every((s) => procesos.puerto(s.id) === null)) {
      await procesos.esperarTodos(3500);
    }
    const lista = sistemas.map(({ id, nombre, descripcion, accion, tareas = [], privado = false }) => (
      { id, nombre, descripcion, accion, tareas, privado, url: `/${id}/`, disponible: procesos.puerto(id) !== null }
    ));
    json(res, 200, { sesion: sesiones.valida(req), sistemas: lista, contacto: CONTACTO });
  }

  async function atenderSistema(req, res, { sistema, interna, comparable }, consulta, cliente) {
    if (!interna) return redirigir(res, `/${sistema.id}/${consulta}`);
    if (req.method === 'GET' && sistema.loginPropio?.test(comparable)) { // clave única: solo existe el login del portal
      if (sistema.panel && !vieneDe(req, `/${sistema.id}${sistema.panel}`)) return redirigir(res, `/${sistema.id}${sistema.panel}`);
      res.setHeader('Set-Cookie', sesiones.cookieVacia(cliente.https));
      return redirigir(res, `/acceso?volver=${encodeURIComponent(`/${sistema.id}/`)}`);
    }
    const nivel = nivelAcceso(sistema, comparable);
    if (nivel === 'bloqueado') return json(res, 404, { error: 'No encontrado.' });
    if (nivel === 'privado' && !sesiones.valida(req)) {
      if (pidePagina(req)) return redirigir(res, `/acceso?volver=${encodeURIComponent(`/${sistema.id}${interna}${consulta}`)}`);
      return json(res, 401, { error: 'Inicia sesión para continuar.' });
    }
    const alFallar = () => (pidePagina(req)
      ? servirEstatico(req, res, '/no-disponible', 503)
      : json(res, 503, { error: 'Este servicio no está disponible en este momento.' }));
    const puerto = procesos.puerto(sistema.id) ?? (procesos.esperar ? await procesos.esperar(sistema.id, 5000) : null);
    if (!puerto) return alFallar();
    return reenviar(req, res, { sistema, puerto, destino: interna + consulta, privado: nivel === 'privado', cliente, alFallar });
  }

  function vieneDe(req, pagina) {
    try {
      const referer = new URL(req.headers.referer);
      return referer.host === req.headers.host && referer.pathname === pagina;
    } catch { return false; }
  }

  /** Una página de un sistema pidió "/api/..." sin su prefijo: se la devuelve a su sistema. */
  function rescatar(req, res) {
    let origen = null;
    try {
      const referer = new URL(req.headers.referer);
      if (referer.host === req.headers.host) origen = analizarRuta(referer.pathname);
    } catch { /* sin referer */ }
    const hallado = origen && ubicarSistema(sistemas, origen);
    return hallado ? redirigir(res, `/${hallado.sistema.id}${req.url}`, 307) : json(res, 404, { error: 'No encontrado.' });
  }

  return async function atender(req, res) {
    try {
      const ruta = analizarRuta(req.url);
      if (!ruta) return json(res, 400, { error: 'Dirección no válida.' });
      const cliente = datosCliente(req, env.confiarEnProxy);
      const hallado = ubicarSistema(sistemas, ruta);
      if (hallado) return await atenderSistema(req, res, hallado, ruta.consulta, cliente);

      const clave = `${req.method} ${ruta.cruda}`;
      if (clave === 'GET /portal/sistemas') return await listar(req, res);
      if (clave === 'POST /portal/entrar') return await acceso.entrar(req, res, cliente);
      if (clave === 'POST /portal/salir') return acceso.salir(req, res, cliente);
      if (['GET', 'HEAD'].includes(req.method) && servirEstatico(req, res, ruta.cruda)) return undefined;
      return rescatar(req, res);
    } catch (e) {
      console.error('[portal]', e);
      return res.headersSent ? res.destroy() : json(res, 500, { error: 'Algo salió mal. Inténtalo de nuevo.' });
    }
  };
}
