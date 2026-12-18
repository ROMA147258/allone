/**
 * ============================================================================
 * MIDDLEWARE DE RATE LIMITING (Controles 11 y 12 del Blueprint Maestro)
 * Anti-Fuerza Bruta (15 req/min en login) y Anti-DoS Global (300 req/min).
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

class RateLimiter {
    constructor() {
        this.loginAttempts = new Map(); // ip -> { count, resetTime }
        this.globalRequests = new Map(); // ip -> { count, resetTime }

        // Limpieza periódica de memoria cada 2 minutos
        setInterval(() => this.cleanup(), 120000);
    }

    cleanup() {
        const now = Date.now();
        for (const [ip, data] of this.loginAttempts.entries()) {
            if (now > data.resetTime) this.loginAttempts.delete(ip);
        }
        for (const [ip, data] of this.globalRequests.entries()) {
            if (now > data.resetTime) this.globalRequests.delete(ip);
        }
    }

    getIp(req) {
        return req.headers['x-forwarded-for'] || 
               req.connection?.remoteAddress || 
               req.socket?.remoteAddress || 
               '127.0.0.1';
    }

    checkRateLimit(req, res, isLoginRoute = false) {
        const ip = this.getIp(req);
        const now = Date.now();
        const windowMs = 60 * 1000; // 1 minuto

        if (isLoginRoute) {
            const limit = 15; // 15 req/min en login
            let record = this.loginAttempts.get(ip);
            if (!record || now > record.resetTime) {
                record = { count: 1, resetTime: now + windowMs };
                this.loginAttempts.set(ip, record);
            } else {
                record.count++;
                if (record.count > limit) {
                    res.writeHead(429, { 
                        'Content-Type': 'application/json',
                        'Retry-After': Math.ceil((record.resetTime - now) / 1000)
                    });
                    res.end(JSON.stringify({
                        ok: false,
                        error: 'Demasiadas solicitudes de acceso. Intente nuevamente en un minuto.'
                    }));
                    return false;
                }
            }
        }

        // Límite global de la API (300 req/min)
        const globalLimit = 300;
        let globalRecord = this.globalRequests.get(ip);
        if (!globalRecord || now > globalRecord.resetTime) {
            globalRecord = { count: 1, resetTime: now + windowMs };
            this.globalRequests.set(ip, globalRecord);
        } else {
            globalRecord.count++;
            if (globalRecord.count > globalLimit) {
                res.writeHead(429, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    ok: false,
                    error: 'Límite de tasa de transferencia excedido. Intente más tarde.'
                }));
                return false;
            }
        }

        return true;
    }
}

const rateLimiterInstance = new RateLimiter();
module.exports = rateLimiterInstance;
