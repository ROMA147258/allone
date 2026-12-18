/**
 * HELPER DE COMUNICACIÓN HTTP / HTTPS PARA PROVEEDORES DE IA
 * Comando C3 — Módulo Backend de Inteligencia Artificial
 */

const http = require('http');
const https = require('https');
const { URL } = require('url');

class HttpHelper {
    /**
     * Realiza una petición POST a cualquier endpoint HTTP (Local como OpenJarvis) o HTTPS (Nube como Gemini/OpenAI)
     */
    static postJson(urlString, payload, headers = {}, timeoutMs = 15000) {
        return new Promise((resolve, reject) => {
            const parsedUrl = new URL(urlString);
            const isHttps = parsedUrl.protocol === 'https:';
            const client = isHttps ? https : http;

            const postData = typeof payload === 'string' ? payload : JSON.stringify(payload);
            const defaultHeaders = {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData),
                ...headers
            };

            const options = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (isHttps ? 443 : 80),
                path: `${parsedUrl.pathname}${parsedUrl.search}`,
                method: 'POST',
                headers: defaultHeaders,
                timeout: timeoutMs
            };

            const req = client.request(options, (res) => {
                let body = '';
                res.setEncoding('utf8');
                res.on('data', chunk => { body += chunk; });
                res.on('end', () => {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        try {
                            resolve(JSON.parse(body));
                        } catch (e) {
                            reject(new Error(`Error parseando respuesta JSON (${e.message}): ${body.slice(0, 150)}`));
                        }
                    } else {
                        try {
                            const errJson = JSON.parse(body);
                            const errMsg = errJson?.error?.message || errJson?.message || `HTTP ${res.statusCode}`;
                            reject(new Error(errMsg));
                        } catch {
                            reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 150)}`));
                        }
                    }
                });
            });

            req.on('timeout', () => {
                req.destroy();
                reject(new Error(`Tiempo de espera agotado (${timeoutMs}ms) conectando a ${parsedUrl.hostname}`));
            });

            req.on('error', (err) => {
                reject(err);
            });

            req.write(postData);
            req.end();
        });
    }

    /**
     * Realiza un sondeo GET rápido (para chequear salud de OpenJarvis u Ollama local)
     */
    static getJson(urlString, timeoutMs = 1500) {
        return new Promise((resolve, reject) => {
            try {
                const parsedUrl = new URL(urlString);
                const isHttps = parsedUrl.protocol === 'https:';
                const client = isHttps ? https : http;

                const options = {
                    hostname: parsedUrl.hostname,
                    port: parsedUrl.port || (isHttps ? 443 : 80),
                    path: `${parsedUrl.pathname}${parsedUrl.search}`,
                    method: 'GET',
                    timeout: timeoutMs
                };

                const req = client.request(options, (res) => {
                    let body = '';
                    res.setEncoding('utf8');
                    res.on('data', chunk => { body += chunk; });
                    res.on('end', () => {
                        if (res.statusCode >= 200 && res.statusCode < 300) {
                            try {
                                resolve(JSON.parse(body));
                            } catch {
                                resolve({ raw: body });
                            }
                        } else {
                            reject(new Error(`HTTP ${res.statusCode}`));
                        }
                    });
                });

                req.on('timeout', () => {
                    req.destroy();
                    reject(new Error('Timeout comprobando servidor'));
                });

                req.on('error', (err) => reject(err));
                req.end();
            } catch (err) {
                reject(err);
            }
        });
    }

    /**
     * Limpia bloques markdown ```json ... ``` y extrae objetos JSON válidos
     */
    static cleanAndParseJson(text) {
        if (!text) return { reply: '', action: { type: 'none' } };
        let cleaned = text.trim();
        if (cleaned.startsWith('```json')) {
            cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
        } else if (cleaned.startsWith('```')) {
            cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
        }

        try {
            return JSON.parse(cleaned);
        } catch {
            const match = cleaned.match(/\{[\s\S]*\}/);
            if (match) {
                try {
                    return JSON.parse(match[0]);
                } catch {}
            }
            return { reply: text, action: { type: 'none' } };
        }
    }
}

module.exports = HttpHelper;
