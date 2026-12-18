// app.js - Orquestador modular del servidor HTTP
const { URL } = require('url');
const rateLimiter = require('./interfaces/middlewares/rateLimitMiddleware');
const { serveStatic } = require('./core/http/staticServer');
const authCtrl = require('./modules/auth/auth.controller');
const solicitudesCtrl = require('./modules/solicitudes/solicitudes.controller');
const encuestasCtrl = require('./modules/encuestas/encuestas.controller');
const mediaCtrl = require('./modules/media/media.controller');
const telemetriaCtrl = require('./modules/telemetria/telemetria.controller');
const syncCtrl = require('./modules/sync/sync.controller');

function handleRequest(req, res) {
  try {
    // Cabeceras de seguridad y CORS (Control 18 del Blueprint Maestro)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // Enrutamiento de API REST
    if (pathname.startsWith('/api/')) {
      const isLogin = pathname === '/api/login';
      if (!rateLimiter.checkRateLimit(req, res, isLogin)) return;

      if (pathname === '/api/login' && req.method === 'POST') {
        return authCtrl.handleLogin(req, res);
      }
      if (pathname === '/api/solicitudes' || pathname === '/api/data') {
        if (req.method === 'GET') return solicitudesCtrl.handleGet(req, res);
        if (req.method === 'POST') return solicitudesCtrl.handlePost(req, res);
      }
      if (pathname === '/api/solicitudes/exists') {
        return solicitudesCtrl.handleCheckExists(req, res, parsedUrl);
      }
      if (pathname === '/api/sync-sheets' || pathname === '/api/sync') {
        return syncCtrl.handleSyncSheets(req, res);
      }
      if (pathname === '/api/encuestas') {
        return encuestasCtrl.handleEncuestas(req, res);
      }
      if (pathname === '/api/foto-proxy') {
        return mediaCtrl.handleFotoProxy(req, res, parsedUrl);
      }
      if (pathname === '/api/diagnostics') {
        return telemetriaCtrl.handleDiagnostics(req, res);
      }
      if (pathname === '/api/telemetria') {
        return telemetriaCtrl.handleTelemetria(req, res);
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Endpoint no encontrado' }));
      return;
    }

    // Servir frontend desacoplado
    serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[HTTP Request Error]:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Error interno del servidor' }));
    }
  }
}

module.exports = { handleRequest };
