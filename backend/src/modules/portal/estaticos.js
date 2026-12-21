// Archivos propios del portal. Solo se sirve lo que existe al arrancar (lista cerrada).
import fs from 'node:fs';
import path from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};
const CSP = [
  "default-src 'self'", "style-src 'self' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
  "img-src 'self' data:", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"
].join('; ');

export function crearEstaticos(carpeta) {
  const archivos = new Map();
  const agregar = (url, ruta) => {
    const tipo = TIPOS[path.extname(ruta).toLowerCase()];
    if (tipo) archivos.set(url, { ruta, tipo });
  };
  for (const sub of ['css', 'js', 'img']) {
    for (const nombre of fs.readdirSync(path.join(carpeta, sub))) agregar(`/portal/${sub}/${nombre}`, path.join(carpeta, sub, nombre));
  }
  agregar('/', path.join(carpeta, 'index.html'));
  agregar('/acceso', path.join(carpeta, 'acceso.html'));
  agregar('/vitrina', path.join(carpeta, 'vitrina.html'));
  agregar('/no-disponible', path.join(carpeta, 'no-disponible.html'));
  agregar('/favicon.ico', path.join(carpeta, 'img', 'favicon.svg'));
  agregar('/robots.txt', path.join(carpeta, 'robots.txt'));
  agregar('/llms.txt', path.join(carpeta, 'llms.txt'));
  agregar('/sitemap.xml', path.join(carpeta, 'sitemap.xml'));

  return function servir(req, res, url, estado = 200) {
    const archivo = archivos.get(url);
    if (!archivo) return false;
    const cuerpo = fs.readFileSync(archivo.ruta);
    const cabeceras = {
      'Content-Type': archivo.tipo, 'Content-Length': cuerpo.length, 'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin', 'Cache-Control': url.startsWith('/portal/img/') ? 'public, max-age=86400' : 'no-cache'
    };
    if (archivo.tipo.startsWith('text/html')) cabeceras['Content-Security-Policy'] = CSP;
    res.writeHead(estado, cabeceras);
    res.end(req.method === 'HEAD' ? undefined : cuerpo);
    return true;
  };
}
