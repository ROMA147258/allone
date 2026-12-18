/**
 * APLICACIÓN PRINCIPAL BACKEND & SERVIDOR WEB
 * Comando C3 — Módulo Backend
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const config = require('./config/env');
const apiRouter = require('./routes/apiRouter');
const TelemetryAlertService = require('./services/telemetryAlertService');

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf'
};

class App {
    constructor() {
        this.server = http.createServer(this.handleRequest.bind(this));
    }

    async handleRequest(req, res) {
        try {
            // 1. Delegar a API Router si es una petición /api
            const handledByApi = await apiRouter.handleRequest(req, res);
            if (handledByApi) return;

            // 2. Servir Archivos Estáticos del Frontend
            this.serveStatic(req, res);
        } catch (fatalError) {
            console.error('[App] Error no controlado:', fatalError);
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Error interno del servidor C3: ' + fatalError.message);
        }
    }

    serveStatic(req, res) {
        const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        let pathname = parsedUrl.pathname;

        if (pathname === '/' || pathname === '') {
            pathname = '/index.html';
        }

        const projectRoot = path.resolve(__dirname, '..');
        const frontendRoot = path.join(projectRoot, 'frontend');
        let targetFile = path.join(frontendRoot, pathname);

        // Blindaje contra Path Traversal (Anti-Directory Traversal)
        const safePath = path.normalize(targetFile);
        if (!safePath.startsWith(frontendRoot)) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Acceso denegado: Ruta no autorizada.');
            return;
        }

        // Si no se encuentra directo, buscar en subcarpetas css o js
        if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
            const fileName = path.basename(pathname);
            const candidates = [
                path.join(frontendRoot, fileName),
                path.join(frontendRoot, 'css', fileName),
                path.join(frontendRoot, 'js', fileName)
            ];

            for (const c of candidates) {
                if (fs.existsSync(c) && fs.statSync(c).isFile()) {
                    targetFile = c;
                    break;
                }
            }
        }

        if (!targetFile) {
            const { applySecurityHeaders } = require('./middlewares/securityHeaders');
            applySecurityHeaders(req, res);
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html lang="es">
                <head>
                    <meta charset="UTF-8">
                    <title>404 — Archivo no encontrado | Comando C3</title>
                    <style>
                        body { font-family: system-ui, sans-serif; background: #060913; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
                        .card { background: #111827; border: 1px solid rgba(255,255,255,0.1); padding: 32px; border-radius: 16px; text-align: center; max-width: 420px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
                        h1 { color: #60a5fa; font-size: 28px; margin: 0 0 10px; }
                        p { color: #94a3b8; font-size: 14px; line-height: 1.5; margin-bottom: 20px; }
                        a { background: #2563eb; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; display: inline-block; }
                    </style>
                </head>
                <body>
                    <div class="card">
                        <h1>Recurso no encontrado</h1>
                        <p>No se pudo localizar el archivo <code>${pathname}</code> en la estructura del proyecto.</p>
                        <a href="/index.html">Ir al Mando Central</a>
                    </div>
                </body>
                </html>
            `);
            return;
        }

        const ext = path.extname(targetFile).toLowerCase();
        const contentType = mimeTypes[ext] || 'application/octet-stream';
        const { applySecurityHeaders } = require('./middlewares/securityHeaders');

        fs.readFile(targetFile, (err, content) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Error al leer el archivo solicitado.');
                return;
            }

            applySecurityHeaders(req, res);

            // Cabeceras HTTP de Caché Inmutable para Assets Estáticos (Blueprint Maestro 5.18, 6.11)
            if (['.css', '.js', '.woff2', '.woff', '.ttf', '.svg', '.png', '.jpg'].includes(ext)) {
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else if (ext === '.html') {
                res.setHeader('Cache-Control', 'no-cache, must-revalidate');
            }

            const acceptEncoding = (req.headers['accept-encoding'] || '').toLowerCase();
            const isCompressible = ['.js', '.css', '.html', '.json', '.svg'].includes(ext);

            if (isCompressible && acceptEncoding.includes('gzip') && content.length > 1024) {
                zlib.gzip(content, (errGzip, compressed) => {
                    if (errGzip || !compressed) {
                        res.writeHead(200, { 'Content-Type': contentType });
                        res.end(content);
                        return;
                    }
                    res.setHeader('Content-Encoding', 'gzip');
                    res.setHeader('Vary', 'Accept-Encoding');
                    res.writeHead(200, { 'Content-Type': contentType });
                    res.end(compressed);
                });
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content);
            }
        });
    }

    start() {
        this.server.listen(config.port, '0.0.0.0', () => {
            const TelemetryAlertService = require('./services/telemetryAlertService');
            TelemetryAlertService.printStartupReport(config.port, config.nodeEnv);
        });
    }
}

module.exports = new App();
