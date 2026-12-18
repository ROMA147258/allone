/**
 * CONFIGURACIÓN Y CARGADOR DE VARIABLES DE ENTORNO
 * Comando C3 — Módulo Backend
 */

const fs = require('fs');
const path = require('path');

// Parser nativo de .env (cero dependencias externas requeridas)
function loadEnv() {
    const backendEnvPath = path.resolve(__dirname, '../.env');
    const rootEnvPath = path.resolve(__dirname, '../../.env');
    const envPath = fs.existsSync(backendEnvPath) ? backendEnvPath : (fs.existsSync(rootEnvPath) ? rootEnvPath : null);
    if (envPath && fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf-8');
        envContent.split(/\r?\n/).forEach(line => {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
                const eqIndex = trimmed.indexOf('=');
                if (eqIndex > 0) {
                    const key = trimmed.substring(0, eqIndex).trim();
                    let val = trimmed.substring(eqIndex + 1).trim();
                    // Remover comillas si existen
                    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.slice(1, -1);
                    }
                    if (process.env[key] === undefined) {
                        process.env[key] = val;
                    }
                }
            }
        });
    }
}

loadEnv();

const config = {
    port: parseInt(process.env.BACKEND_PORT || process.env.PORT || '5190', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigin: process.env.CORS_ORIGIN || '*',
    jwtSecret: process.env.JWT_SECRET || 'c3_super_secure_jwt_secret_firmas_2026_!master',
    adminMasterKey: process.env.ADMIN_MASTER_KEY || 'TuClaveMaestraAdmin#2026!Secure',
    databaseUrl: process.env.DATABASE_URL || '',
    
    // Origen de Datos
    dataSource: (process.env.DATA_SOURCE || 'google_sheets').toLowerCase(),
    
    // Google Sheets / Apps Script (Protegido en .env)
    googleAppScriptUrl: process.env.GOOGLE_APP_SCRIPT_URL || '',
    googleHojaClave: process.env.GOOGLE_HOJA_CLAVE || '',
    // Se antepone a los parámetros de cada consulta a la hoja: `${url}?${googleParamClave}action=...`
    googleParamClave: process.env.GOOGLE_HOJA_CLAVE ? `api_key=${encodeURIComponent(process.env.GOOGLE_HOJA_CLAVE)}&` : '',
    googleSheetId: process.env.GOOGLE_SHEET_ID || '',
    googleApiKey: process.env.GOOGLE_API_KEY || '',
    
    // Base de Datos SQL
    db: {
        dialect: process.env.DB_DIALECT || 'mysql',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        name: process.env.DB_NAME || 'c3_personal_db',
        user: process.env.DB_USER || 'data',
        password: process.env.DB_PASSWORD || 'PON_TU_CLAVE_EN_ENV',
        ssl: process.env.DB_SSL === 'true'
    },
    
    // Cache
    cache: {
        enabled: process.env.CACHE_ENABLED !== 'false',
        ttlMs: parseInt(process.env.CACHE_TTL_SECONDS || '60', 10) * 1000
    },
    
    // Directorio de Frontend
    frontendDir: path.resolve(__dirname, '../../frontend')
};

module.exports = config;
