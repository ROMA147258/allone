// Prueba el portal de punta a punta con un sistema de mentira. Ejecutar: npm test
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SISTEMAS } from '../sistemas.config.js';
import { crearApp } from '../src/app.js';
import { crearHash } from '../src/modules/acceso/clave.js';
import { crearEstaticos } from '../src/modules/portal/estaticos.js';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend');
const CLAVE = 'clave-de-prueba';
let falso, portal, puerto, recibidas = [], cortes = 0;

const escuchar = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));

/** Petición cruda: no normaliza la ruta como haría fetch, para poder probar rutas maliciosas. */
function pedir(ruta, { metodo = 'GET', cabeceras = {}, cuerpo } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: puerto, path: ruta, method: metodo, headers: cabeceras }, (res) => {
      let texto = '';
      res.setEncoding('utf8').on('data', (d) => { texto += d; }).on('end', () => resolve({ estado: res.statusCode, cabeceras: res.headers, texto }));
    });
    req.on('error', reject);
    req.end(cuerpo);
  });
}

const entrar = (clave, cabeceras = {}) => pedir('/portal/entrar', {
  metodo: 'POST', cabeceras: { 'content-type': 'application/json', ...cabeceras }, cuerpo: JSON.stringify({ usuario: 'admin', clave })
});

before(async () => {
  falso = http.createServer((req, res) => {
    recibidas.push(req);
    if (req.url === '/salto') return res.writeHead(302, { Location: '/otra' }).end();
    if (req.url === '/cortada' && (cortes += 1) === 1) return req.socket.destroy();
    if (req.url.startsWith('/api')) return res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' }).end('{"dato":1}');
    return res.writeHead(200, { 'Content-Type': 'text/html', ETag: 'x' }).end('<html><head lang="es"><title>á</title></head></html>');
  });
  const interno = await escuchar(falso);
  const env = { usuario: 'admin', claveHash: await crearHash(CLAVE), secreto: 'secreto', confiarEnProxy: false };
  const procesos = { puerto: (id) => (id === 'canchas' ? null : interno) };
  portal = http.createServer(crearApp({ env, sistemas: SISTEMAS, procesos, servirEstatico: crearEstaticos(FRONTEND) }));
  puerto = await escuchar(portal);
});
after(() => { portal.closeAllConnections(); portal.close(); falso.closeAllConnections(); falso.close(); });

test('un sistema público abre sin sesión y recibe el puente', async () => {
  const r = await pedir('/talleres/', { cabeceras: { accept: 'text/html' } });
  assert.equal(r.estado, 200);
  assert.match(r.texto, /<head lang="es"><script src="\/portal\/js\/puente\.js" data-base="\/talleres"/);
  assert.equal(r.cabeceras.etag, undefined);
});

test('cada página recibe el buscador general y el portal anuncia qué se puede hacer', async () => {
  const pagina = await pedir('/talleres/', { cabeceras: { accept: 'text/html' } });
  assert.match(pagina.texto, /\/portal\/js\/interaccion\.js/);
  assert.match(pagina.texto, /\/portal\/css\/interaccion\.css/);
  for (const archivo of ['/portal/js/interaccion.js', '/portal/css/interaccion.css', '/portal/css/capa.css']) {
    assert.equal((await pedir(archivo)).estado, 200, archivo);
  }
  const { sistemas } = JSON.parse((await pedir('/portal/sistemas')).texto);
  assert.ok(sistemas.find((s) => s.id === 'talleres').tareas.some((t) => t.ruta === 'menor.html'));
});

test('si el sistema corta una conexión guardada, la página se pide otra vez', async () => {
  await pedir('/talleres/'); // deja una conexión lista para reutilizar
  assert.equal((await pedir('/talleres/cortada')).estado, 200);
  assert.equal(cortes, 2);
});

test('lo privado exige sesión, también con mayúsculas y otros métodos', async () => {
  for (const ruta of ['/dashboard/', '/DASHBOARD/api/personal', '/dashboard-chat/api/solicitudes', '/talleres/admin', '/talleres/Admin.HTML',
    '/talleres/api/talleres/admin/inscripciones', '/talleres/API/Talleres/%61dmin/inscripciones', '/canchas/admin.html', '/canchas/src/login.js', '/canchas/admin.js']) {
    assert.equal((await pedir(ruta)).estado, 401, ruta);
  }
  assert.equal((await pedir('/dashboard-chat/api/solicitudes', { metodo: 'POST', cuerpo: '{}' })).estado, 401);
  const pagina = await pedir('/dashboard/x?y=1', { cabeceras: { accept: 'text/html' } });
  assert.equal(pagina.cabeceras.location, '/acceso?volver=%2Fdashboard%2Fx%3Fy%3D1');
});

test('rechaza rutas ambiguas y archivos que no deben verse', async () => {
  for (const ruta of ['/talleres//admin', '/talleres/x/../admin', '/talleres/%2e%2e/dashboard/', '/talleres/x%2f..%2fadmin', '/talleres/admin.html.',
    '/talleres/admin.html%20', '/talleres/admin.html::$DATA', '/talleres/..%5cadmin.html', '/talleres/%2561dmin', '/chatbot/.env', '/%00', '/%']) {
    assert.equal((await pedir(ruta)).estado, 400, ruta);
  }
  assert.equal((await pedir('/chatbot/Server.js')).estado, 404);
});

test('la sesión da acceso y no se puede falsificar', async () => {
  const r = await entrar(CLAVE);
  assert.equal(r.estado, 200);
  const galleta = r.cabeceras['set-cookie'][0];
  assert.match(galleta, /HttpOnly; SameSite=Lax/);
  const cookie = galleta.split(';')[0];
  recibidas = [];
  const ok = await pedir('/dashboard/api/x', { cabeceras: { cookie: `a=1; ${cookie}` } });
  assert.equal(ok.estado, 200);
  assert.equal(ok.cabeceras['cache-control'], 'private, max-age=60');
  assert.equal(recibidas[0].headers.cookie, 'a=1', 'la cookie del portal no llega al sistema');
  const [vence, firma] = cookie.split('=')[1].split('.');
  for (const mala of [`${Number(vence) + 100}.${firma}`, `${vence}.AAAA`, vence, '']) {
    assert.equal((await pedir('/dashboard/api/x', { cabeceras: { cookie: `portal_sesion=${mala}` } })).estado, 401);
  }
});

test('la clave del portal es la única: el login propio de cada sistema lleva al del portal', async () => {
  const cookie = (await entrar(CLAVE)).cabeceras['set-cookie'][0].split(';')[0];
  for (const id of ['dashboard', 'dashboard-chat']) {
    const r = await pedir(`/${id}/login.html`, { cabeceras: { cookie, accept: 'text/html' } });
    assert.deepEqual([r.estado, r.cabeceras.location], [302, `/acceso?volver=%2F${id}%2F`]);
    assert.match(r.cabeceras['set-cookie'][0], /^portal_sesion=; Max-Age=0/);
    assert.match((await pedir(`/${id}/`, { cabeceras: { cookie, accept: 'text/html' } })).texto, /data-marca="isLoggedIn"/);
  }
  assert.doesNotMatch((await pedir('/talleres/', { cabeceras: { accept: 'text/html' } })).texto, /data-marca/);
});

test('el administrador de Canchas usa la clave del portal', async () => {
  const deVisita = await pedir('/canchas/login.html', { cabeceras: { accept: 'text/html' } });
  assert.deepEqual([deVisita.estado, deVisita.cabeceras.location, deVisita.cabeceras['set-cookie']], [302, '/canchas/admin.html', undefined]);
  const sinSesion = await pedir('/canchas/admin.html', { cabeceras: { accept: 'text/html' } });
  assert.equal(sinSesion.cabeceras.location, '/acceso?volver=%2Fcanchas%2Fadmin.html');
  const alSalir = await pedir('/canchas/login.html', { cabeceras: { host: 'sitio', referer: 'http://sitio/canchas/admin.html' } });
  assert.equal(alSalir.cabeceras.location, '/acceso?volver=%2Fcanchas%2F');
  assert.match(alSalir.cabeceras['set-cookie'][0], /Max-Age=0/);
});

test('adapta redirecciones y rescata llamadas sin prefijo', async () => {
  assert.equal((await pedir('/talleres')).cabeceras.location, '/talleres/');
  assert.equal((await pedir('/talleres/salto')).cabeceras.location, '/talleres/otra');
  const r = await pedir('/api/foto?id=1', { cabeceras: { host: 'sitio', referer: 'http://sitio/dashboard-chat/index.html' } });
  assert.deepEqual([r.estado, r.cabeceras.location], [307, '/dashboard-chat/api/foto?id=1']);
  assert.equal((await pedir('/api/foto', { cabeceras: { host: 'sitio', referer: 'http://otro/talleres/' } })).estado, 404);
});

test('avisa si un sistema está caído', async () => {
  assert.equal((await pedir('/canchas/')).estado, 503);
  assert.match((await pedir('/canchas/', { cabeceras: { accept: 'text/html' } })).texto, /no está disponible/);
});

test('bloquea la fuerza bruta por visitante', async () => {
  const atacante = { 'x-forwarded-for': '1.1.1.1, 9.9.9.9' };
  for (let i = 0; i < 8; i += 1) assert.equal((await entrar('mala', atacante)).estado, 401);
  assert.equal((await entrar(CLAVE, atacante)).estado, 429);
  assert.equal((await entrar(CLAVE, { 'x-forwarded-for': '9.9.9.9, 2.2.2.2' })).estado, 200);
});

test('la página para instituciones se sirve y solo usa archivos que existen', async () => {
  const r = await pedir('/vitrina');
  assert.equal(r.estado, 200);
  assert.match(r.cabeceras['content-security-policy'], /default-src 'self'/);
  const propios = [...r.texto.matchAll(/(?:src|href)="(\/portal\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(propios.length > 5);
  for (const ruta of propios) assert.equal((await pedir(ruta)).estado, 200, ruta);
  const { contacto } = JSON.parse((await pedir('/portal/sistemas')).texto);
  assert.deepEqual(Object.keys(contacto).sort(), ['correo', 'whatsapp']);
});
