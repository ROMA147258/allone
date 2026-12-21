// Reenvía la petición al sistema correspondiente y adapta la respuesta al enlace único.
import http from 'node:http';
import { pipeline } from 'node:stream';
import { gzipSync } from 'node:zlib';
import { sinCookiePortal } from '../acceso/sesion.js';
import { insertarPuente } from './html.js';

const DE_SALTO = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const agente = new http.Agent({ keepAlive: true, maxSockets: 64 });

export const pidePagina = (req) => req.method === 'GET' && /text\/html/.test(req.headers.accept || '');

function cabecerasIda(req, cliente) {
  const h = { ...req.headers };
  DE_SALTO.forEach((n) => delete h[n]);
  const cookie = sinCookiePortal(h.cookie);
  if (cookie) h.cookie = cookie; else delete h.cookie;
  if (pidePagina(req)) delete h['accept-encoding']; // el HTML debe llegar sin comprimir para poder insertarle el puente
  h['x-forwarded-for'] = cliente.ip;
  h['x-forwarded-proto'] = cliente.https ? 'https' : 'http';
  return h;
}

function cabecerasVuelta(respuesta, sistema, privado) {
  const h = { ...respuesta.headers };
  DE_SALTO.forEach((n) => delete h[n]);
  delete h['x-powered-by'];
  if (/^\/(?!\/)/.test(h.location || '') && !h.location.startsWith(`/${sistema.id}/`)) h.location = `/${sistema.id}${h.location}`;
  if (privado) { // que ningún caché intermedio guarde datos internos
    h['cache-control'] = h['cache-control'] ? h['cache-control'].replace(/\bpublic\b/i, 'private') : 'private, no-cache';
  }
  return h;
}

function enviarHtml(req, res, respuesta, cabeceras, sistema, privado) {
  const partes = [];
  respuesta.on('data', (d) => partes.push(d));
  respuesta.on('error', () => res.destroy());
  respuesta.on('end', () => {
    let cuerpo = Buffer.from(insertarPuente(Buffer.concat(partes).toString('utf8'), sistema, privado));
    ['etag', 'last-modified', 'accept-ranges'].forEach((n) => delete cabeceras[n]);
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      cuerpo = gzipSync(cuerpo);
      cabeceras['content-encoding'] = 'gzip';
      cabeceras.vary = 'Accept-Encoding';
    }
    cabeceras['content-length'] = cuerpo.length;
    res.writeHead(respuesta.statusCode, cabeceras);
    res.end(cuerpo);
  });
}

export function reenviar(req, res, opciones, repetida = false) {
  const { sistema, puerto, destino, privado, cliente, alFallar } = opciones;
  const red = typeof puerto === 'string' ? { socketPath: puerto } : { host: '127.0.0.1', port: puerto };
  const ida = http.request(
    { ...red, method: req.method, path: destino, headers: cabecerasIda(req, cliente), agent: agente, timeout: 120_000 },
    (respuesta) => {
      const cabeceras = cabecerasVuelta(respuesta, sistema, privado);
      const esHtml = /text\/html/i.test(cabeceras['content-type'] || '') && !cabeceras['content-encoding'];
      if (esHtml && req.method === 'GET' && respuesta.statusCode !== 304) {
        return enviarHtml(req, res, respuesta, cabeceras, sistema, privado);
      }
      res.writeHead(respuesta.statusCode, cabeceras);
      pipeline(respuesta, res, () => {});
    }
  );
  ida.on('timeout', () => ida.destroy(new Error('tiempo agotado')));
  ida.on('error', (e) => {
    if (res.destroyed) return; // la persona cerró la página
    // El sistema cerró una conexión guardada justo al reutilizarla: se pide otra vez, si repetir no cambia datos.
    if (!repetida && ida.reusedSocket && e.code === 'ECONNRESET' && !res.headersSent && ['GET', 'HEAD'].includes(req.method)) {
      reenviar(req, res, opciones, true);
      return;
    }
    console.error(`[portal] ${sistema.id}: ${e.message}`);
    if (res.headersSent) res.destroy(); else alFallar();
  });
  res.on('close', () => { if (!res.writableFinished) ida.destroy(); });
  if (repetida) ida.end(); else pipeline(req, ida, () => {});
}
