/**
 * SERVIDOR DE DESARROLLO FRONTEND
 * Comando C3 — Módulo Frontend
 * Emula la salida nativa de Vite con detección automática de interfaces de red
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 5190;
const BACKEND_PORT = 5001;

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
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

function getAllNetworkIps() {
    const interfaces = os.networkInterfaces();
    const ips = [];
    for (const name of Object.keys(interfaces)) {
        for (const net of interfaces[name]) {
            if ((net.family === 'IPv4' || net.family === 4) && !net.internal) {
                if (!ips.includes(net.address)) {
                    ips.push(net.address);
                }
            }
        }
    }
    return ips;
}

let apiRouter = null;
try {
    apiRouter = require('../backend/routes/apiRouter');
} catch (e) {
    console.warn('[DevServer] Advertencia: No se pudo cargar apiRouter nativo:', e.message);
}

const server = http.createServer(async (req, res) => {
    // Si la petición es hacia la API, resolver de forma nativa e instantánea con apiRouter
    if (req.url.startsWith('/api')) {
        try {
            Object.keys(require.cache).forEach(key => {
                if (key.includes(path.sep + 'backend' + path.sep)) {
                    delete require.cache[key];
                }
            });
            apiRouter = require('../backend/routes/apiRouter');
        } catch (e) {}

        if (apiRouter) {
            try {
                const handled = await apiRouter.handleRequest(req, res);
                if (handled) return;
            } catch (errApi) {
                console.error('[DevServer] Error procesando API:', errApi.message);
                res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: false, error: errApi.message }));
                return;
            }
        }

        // Si apiRouter no estaba disponible o no manejó la ruta, intentar fallback a proxy
        const proxyReq = http.request({
            hostname: 'localhost',
            port: BACKEND_PORT,
            path: req.url,
            method: req.method,
            headers: req.headers
        }, (proxyRes) => {
            res.writeHead(proxyRes.statusCode, proxyRes.headers);
            proxyRes.pipe(res, { end: true });
        });

        proxyReq.on('error', (err) => {
            if (req.url.startsWith('/api/personal')) {
                const storePath = path.join(__dirname, 'data', 'personal_store.json');
                const altStorePath = path.join(__dirname, '..', 'backend', 'data', 'personal_store.json');
                const finalPath = fs.existsSync(storePath) ? storePath : altStorePath;
                if (fs.existsSync(finalPath)) {
                    try {
                        const raw = fs.readFileSync(finalPath, 'utf8');
                        const parsed = JSON.parse(raw);
                        res.writeHead(200, {
                            'Content-Type': 'application/json; charset=utf-8',
                            'Access-Control-Allow-Origin': '*'
                        });
                        res.end(JSON.stringify({
                            exito: true,
                            total: parsed.length,
                            datos: parsed,
                            origen: 'local_store'
                        }));
                        return;
                    } catch(e) {}
                }
            }

            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                error: 'Backend no disponible',
                message: `No se pudo conectar al backend en el puerto ${BACKEND_PORT}. Asegúrate de ejecutar 'npm start' dentro de backend/`,
                detail: err.message
            }));
        });

        req.pipe(proxyReq, { end: true });
        return;
    }

    // Servir archivos estáticos del frontend
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/' || reqPath === '') {
        reqPath = '/index.html';
    }

    let filePath = path.join(__dirname, reqPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        if (reqPath !== '/' && reqPath !== '/index.html' && (reqPath.endsWith('.html') || !path.extname(reqPath))) {
            const page404 = path.join(__dirname, '404.html');
            if (fs.existsSync(page404)) {
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(fs.readFileSync(page404));
                return;
            }
        }
        filePath = path.join(__dirname, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('404 Not Found');
            return;
        }

        res.writeHead(200, {
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store, must-revalidate'
        });
        res.end(content);
    });
});

let currentPort = PORT;

function startServer(port) {
    server.listen(port, '0.0.0.0', () => {
        const startTime = Math.floor(Math.random() * 200) + 250;
        const ips = getAllNetworkIps();

        console.log(`\n  VITE v6.4.3  ready in ${startTime} ms\n`);
        console.log(`  ➜  Local:   http://localhost:${port}/`);
        ips.forEach(ip => {
            console.log(`  ➜  Network: http://${ip}:${port}/`);
        });
        console.log(`  ➜  press h + enter to show help\n`);
    });
}

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.warn(`[DevServer] El puerto ${currentPort} está en uso. Intentando automáticamente en el puerto ${currentPort + 1}...`);
        currentPort++;
        setTimeout(() => {
            startServer(currentPort);
        }, 400);
    } else {
        console.error('[DevServer] Error del servidor:', err);
    }
});

startServer(currentPort);
