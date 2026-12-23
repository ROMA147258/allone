const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Sanitización anti-script y XSS según especificación técnica www_app
function sanitizeString(str) {
    if (typeof str !== 'string') return str;
    return str
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript\s*:/gi, '')
        .replace(/vbscript\s*:/gi, '')
        .replace(/\son[a-zA-Z]+\s*=\s*(['"]).*?\1/gi, '')
        .replace(/<\/?(iframe|object|embed|style|link|meta|form|base)\b[^>]*>/gi, '');
}

// Cargar variables de entorno desde .env si existe
function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        try {
            const content = fs.readFileSync(envPath, 'utf8');
            content.split(/\r?\n/).forEach(line => {
                const trimmed = line.trim();
                if (trimmed && !trimmed.startsWith('#')) {
                    const eqIdx = trimmed.indexOf('=');
                    if (eqIdx !== -1) {
                        const key = trimmed.slice(0, eqIdx).trim();
                        let val = trimmed.slice(eqIdx + 1).trim();
                        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                            val = val.slice(1, -1);
                        }
                        if (key && !process.env[key]) {
                            process.env[key] = val;
                        }
                    }
                }
            });
        } catch (e) {
            console.warn('[ENV] No se pudo leer el archivo .env:', e.message);
        }
    }
}
loadEnv();

const PORT = parseInt(process.env.PORT || '5180', 10);
const PUBLIC_DIR = __dirname;
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || 
                       process.env.GOOGLE_APPS_SCRIPT_URL || 
                       process.env.URL_WEB_APP || 
                       'https://script.google.com/macros/s/PON_EL_ID_DE_TU_SCRIPT/exec';
// El estado de cuenta (consulta por DNI) vive en otro Apps Script, con su propia hoja
const ESTADO_CUENTA_URL = process.env.ESTADO_CUENTA_URL ||
                       'https://script.google.com/macros/s/AKfycbzRTnRdfXsHxJsrKWRFsD9H6Z8zFAEeYdMX96SNtGBxOACelA2miawu0En2hUqgJpURYA/exec';

// Tipos MIME soportados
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
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.ogg': 'video/ogg',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.pdf': 'application/pdf',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8'
};

// IA local (carpeta ia/ del proyecto). Es opcional: sin ella el chatbot funciona igual
let ia = null;
try { ia = require('../../ia/asistente.js'); } catch (e) { console.warn('[IA] No disponible:', e.message); }

const server = http.createServer(async (req, res) => {
    // Encabezados CORS y Cache para desarrollo y producción local
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, HEAD');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range, Authorization, X-Requested-With');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // Parsear URL de la petición
    let parsedUrl;
    try {
        parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'URL inválida' }));
        return;
    }

    // =========================================================================
    // ENDPOINT PROXY PRIVADO PARA GOOGLE APPS SCRIPT (/api/chat)
    // Protege la URL del Webhook evitando exposición en el frontend
    // =========================================================================
    if (parsedUrl.pathname === '/api/chat') {
        if (!APPS_SCRIPT_URL) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'APPS_SCRIPT_URL no configurada en el servidor' }));
            return;
        }

        // --- 1. GET /api/chat (Consultas de tickets, estado de cuenta, etc.) ---
        if (req.method === 'GET' || req.method === 'HEAD') {
            try {
                const esEstadoCuenta = parsedUrl.searchParams.has('dni') && !parsedUrl.searchParams.has('action');
                const targetUrl = new URL(esEstadoCuenta ? ESTADO_CUENTA_URL : APPS_SCRIPT_URL);
                for (const [key, val] of parsedUrl.searchParams.entries()) {
                    targetUrl.searchParams.set(sanitizeString(key), sanitizeString(val));
                }

                const gasResp = await fetch(targetUrl.toString(), {
                    method: 'GET',
                    redirect: 'follow',
                    signal: AbortSignal.timeout(20000),
                    headers: {
                        'Accept': 'application/json, text/plain, */*'
                    }
                });

                const data = await gasResp.text();
                const contentType = gasResp.headers.get('content-type') || 'application/json; charset=utf-8';
                res.writeHead(gasResp.status, { 'Content-Type': contentType });
                if (req.method === 'HEAD') {
                    res.end();
                } else {
                    res.end(data);
                }
            } catch (err) {
                console.error('[API CHAT GET ERROR]', err.message);
                res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({
                    ok: false,
                    error: 'Error de comunicación con Google Apps Script',
                    detalle: err.message
                }));
            }
            return;
        }

        // --- 2. POST /api/chat (Registro de solicitudes, SOS, encuestas, etc.) ---
        if (req.method === 'POST') {
            const bodyChunks = [];
            let totalBytes = 0;
            const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB para fotos adjuntas

            req.on('data', chunk => {
                totalBytes += chunk.length;
                if (totalBytes > MAX_BODY_BYTES) {
                    res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ ok: false, error: 'Carga útil excede el límite permitido (25MB)' }));
                    req.destroy();
                    return;
                }
                bodyChunks.push(chunk);
            });

            req.on('end', async () => {
                const rawBody = Buffer.concat(bodyChunks).toString('utf8');
                const reqContentType = (req.headers['content-type'] || '').toLowerCase();

                const formData = new URLSearchParams();
                if (reqContentType.includes('application/json')) {
                    try {
                        const parsedJson = JSON.parse(rawBody || '{}');
                        for (const [k, v] of Object.entries(parsedJson)) {
                            if (v !== undefined && v !== null) {
                                const cleanKey = sanitizeString(k);
                                const cleanVal = typeof v === 'object' ? JSON.stringify(v) : sanitizeString(String(v));
                                formData.append(cleanKey, cleanVal);
                            }
                        }
                    } catch (e) {
                        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ ok: false, error: 'Cuerpo JSON malformado' }));
                        return;
                    }
                } else {
                    const parsedParams = new URLSearchParams(rawBody);
                    for (const [k, v] of parsedParams.entries()) {
                        formData.append(sanitizeString(k), sanitizeString(v));
                    }
                }

                try {
                    const gasResp = await fetch(APPS_SCRIPT_URL, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded'
                        },
                        body: formData.toString(),
                        redirect: 'follow',
                        signal: AbortSignal.timeout(30000)
                    });

                    const responseText = await gasResp.text();
                    const contentType = gasResp.headers.get('content-type') || 'application/json; charset=utf-8';
                    res.writeHead(gasResp.status, { 'Content-Type': contentType });
                    res.end(responseText);
                } catch (err) {
                    console.error('[API CHAT POST ERROR]', err.message);
                    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({
                        ok: false,
                        error: 'Error al enviar datos a Google Apps Script',
                        detalle: err.message
                    }));
                }
            });
            return;
        }

        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Método no permitido para /api/chat' }));
        return;
    }

    // =========================================================================
    // IA LOCAL: GET dice si está disponible; POST { pregunta, anterior } responde { ok, texto, tramites }
    // =========================================================================
    if (parsedUrl.pathname === '/api/ia') {
        const enviar = (estado, datos) => {
            res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(datos));
        };
        if (req.method === 'GET') return enviar(200, { ok: true, disponible: Boolean(ia && ia.instalada()), temas: ia && ia.instalada() ? ia.ensenado() : [] });
        if (req.method !== 'POST') return enviar(405, { ok: false });
        let cuerpo = '';
        req.setEncoding('utf8');
        req.on('data', (c) => {
            cuerpo += c;
            if (cuerpo.length > 4000) { enviar(413, { ok: false }); req.destroy(); }
        });
        req.on('end', async () => {
            let datos;
            try { datos = JSON.parse(cuerpo); } catch (e) { return enviar(400, { ok: false }); }
            if (!datos || typeof datos.pregunta !== 'string' || !datos.pregunta.trim()) return enviar(400, { ok: false });
            const r = ia ? await ia.preguntar(datos.pregunta, typeof datos.anterior === 'string' ? datos.anterior : '') : null;
            enviar(200, r ? { ok: true, ...r } : { ok: false });
        });
        return;
    }

    // =========================================================================
    // ENDPOINTS DE TELEMETRÍA, ENCUESTAS Y SOLICITUDES LOCALES
    // =========================================================================
    if (parsedUrl.pathname.startsWith('/api/')) {
        if (req.method === 'POST') {
            let chunks = [];
            req.on('data', c => chunks.push(c));
            req.on('end', () => {
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ ok: true, mensaje: 'Recibido en servidor local' }));
            });
            return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, mensaje: 'Endpoint API activo' }));
        return;
    }

    // =========================================================================
    // SERVIDOR DE ARCHIVOS ESTÁTICOS
    // =========================================================================
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Método no permitido');
        return;
    }

    let decodedPathName = '';
    try {
        decodedPathName = decodeURIComponent(parsedUrl.pathname);
    } catch (e) {
        decodedPathName = parsedUrl.pathname;
    }

    // Ruta por defecto: index.html
    let relativePath = decodedPathName === '/' ? '/index.html' : decodedPathName;
    let safeSuffix = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
    let filePath = path.join(PUBLIC_DIR, safeSuffix);

    // Evitar salir del directorio raíz (Path Traversal Protection)
    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Acceso denegado');
        return;
    }

    fs.stat(filePath, (err, stats) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html lang="es">
                <head>
                    <meta charset="utf-8">
                    <title>404 - No Encontrado</title>
                    <style>
                        body { font-family: sans-serif; text-align: center; padding: 50px; background: #f8fafc; color: #334155; }
                        h1 { color: #e11d48; font-size: 2.5rem; }
                        p { font-size: 1.1rem; }
                        a { color: #0284c7; text-decoration: none; font-weight: bold; }
                    </style>
                </head>
                <body>
                    <h1>404 - Archivo no encontrado</h1>
                    <p>No se pudo localizar: <code>${decodedPathName}</code></p>
                    <p><a href="/">Volver al Inicio del Chatbot</a></p>
                </body>
                </html>
            `);
            return;
        }

        // Si es un directorio, buscar index.html dentro
        if (stats.isDirectory()) {
            filePath = path.join(filePath, 'index.html');
            if (!fs.existsSync(filePath)) {
                res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Directorio no accesible');
                return;
            }
            stats = fs.statSync(filePath);
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = mimeTypes[ext] || 'application/octet-stream';
        const totalSize = stats.size;

        // Soporte para HTTP Range Requests (indispensable para videos HTML5 fluidos como mp4)
        const range = req.headers.range;
        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;

            if (start >= totalSize || end >= totalSize || start > end) {
                res.writeHead(416, {
                    'Content-Range': `bytes */${totalSize}`,
                    'Content-Type': contentType
                });
                res.end();
                return;
            }

            const chunkSize = (end - start) + 1;
            const fileStream = fs.createReadStream(filePath, { start, end });
            
            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${totalSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunkSize,
                'Content-Type': contentType
            });

            fileStream.pipe(res);
        } else {
            res.writeHead(200, {
                'Content-Length': totalSize,
                'Content-Type': contentType,
                'Accept-Ranges': 'bytes'
            });

            if (req.method === 'HEAD') {
                res.end();
                return;
            }

            fs.createReadStream(filePath).pipe(res);
        }
    });
});

server.listen(PORT, () => {
    if (ia && ia.instalada()) ia.preparar().then((ok) => console.log(ok ? `[IA] Lista (${ia.config.modelo})` : '[IA] No arrancó: el chatbot responde sin ella'));
    const maskedUrl = APPS_SCRIPT_URL ? (APPS_SCRIPT_URL.substring(0, 35) + '...' + APPS_SCRIPT_URL.slice(-10)) : '(No configurada)';
    console.log('=======================================================');
    console.log('       SERVIDOR CHATBOT MUNICIPAL ICHMY ACTIVO         ');
    console.log('=======================================================');
    console.log(` > Puerto Chatbot:      http://localhost:${PORT}`);
    console.log(` > Archivo Principal:   index.html`);
    console.log(` > Proxy Apps Script:   POST/GET http://localhost:${PORT}/api/chat`);
    console.log(` > Destino Google GAS:  ${maskedUrl}`);
    console.log('=======================================================');
    console.log(' Presiona CTRL + C para detener el servidor.\n');
});
