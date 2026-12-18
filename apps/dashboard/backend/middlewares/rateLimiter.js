/**
 * MIDDLEWARE DE CONTROL DE FLUJO Y RATE LIMITING SILENCIOSO
 * Blueprint Maestro: Secciones 5.11, 5.12
 * 
 * Doble Rate Limiting en memoria:
 * - Límite Global: 300 req/min por IP
 * - Límite en Login: 15 req/min por IP
 */

class InMemoryRateLimiter {
    constructor(windowMs = 60000, maxRequests = 300) {
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
        this.requests = new Map(); // ip -> { count, resetTime }

        // Limpieza periódica de IPs expiradas sin bloquear el event loop de Node
        setInterval(() => this._cleanup(), 30000).unref();
    }

    _cleanup() {
        const now = Date.now();
        for (const [ip, data] of this.requests.entries()) {
            if (now > data.resetTime) {
                this.requests.delete(ip);
            }
        }
    }

    getClientIp(req) {
        return req.headers['cf-connecting-ip'] ||
               req.headers['x-real-ip'] ||
               req.headers['x-forwarded-for']?.split(',')[0].trim() ||
               req.socket?.remoteAddress ||
               '127.0.0.1';
    }

    checkLimit(req, res) {
        const ip = this.getClientIp(req);
        const now = Date.now();
        let clientData = this.requests.get(ip);

        if (!clientData || now > clientData.resetTime) {
            clientData = {
                count: 1,
                resetTime: now + this.windowMs
            };
            this.requests.set(ip, clientData);
            return true;
        }

        clientData.count++;
        if (clientData.count > this.maxRequests) {
            const retryAfterSec = Math.ceil((clientData.resetTime - now) / 1000);
            res.setHeader('Retry-After', retryAfterSec);
            res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                message: 'Límite de solicitudes excedido. Intente nuevamente en unos instantes.'
            }));
            return false;
        }

        return true;
    }
}

const globalLimiter = new InMemoryRateLimiter(60000, 300); // 300 req/min
const authLimiter = new InMemoryRateLimiter(60000, 15);    // 15 req/min para login

module.exports = {
    globalLimiter,
    authLimiter,
    InMemoryRateLimiter
};
