/**
 * MIDDLEWARE DE CABECERAS HTTP DE SEGURIDAD (SECURITY HEADERS)
 * Blueprint Maestro: Sección 5.18
 */

function applySecurityHeaders(req, res) {
    // 0. Eliminar cabeceras que delatan tecnología, lenguaje o servidor (Anti-Fingerprinting)
    res.removeHeader('X-Powered-By');
    res.removeHeader('Server');
    res.removeHeader('x-nextjs-cache');

    // 1. Blindaje contra MIME-sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // 2. Blindaje contra Clickjacking
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    
    // 3. Protección contra Cross-Site Scripting (XSS)
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // 4. Política de Referencia
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // 5. Enrutamiento HTTPS forzado (HSTS) - Solo para conexiones HTTPS reales o a través de proxys/túneles HTTPS
    const isHttps = req.socket && req.socket.encrypted;
    const isProxyHttps = req.headers && (req.headers['x-forwarded-proto'] === 'https' || req.headers['cf-visitor']?.includes('https'));
    if (isHttps || isProxyHttps) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    
    // 6. Directiva anti-indexación para endpoints privados
    if (req.url.startsWith('/api') || req.url.includes('login') || req.url.includes('settings')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }

    // 7. Política de Permisos de Dispositivo (Permissions-Policy)
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

    // 8. Content-Security-Policy (CSP) totalmente permisiva para visualizaciones y túneles
    res.setHeader(
        'Content-Security-Policy',
        "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; " +
        "script-src * 'self' 'unsafe-inline' 'unsafe-eval' blob: data: https: http:; " +
        "style-src * 'self' 'unsafe-inline' blob: data: https: http:; " +
        "font-src * 'self' data: blob: https: http:; " +
        "img-src * 'self' data: blob: http: https:; " +
        "connect-src * 'self' http: https: ws: wss:;"
    );
}

module.exports = { applySecurityHeaders };
