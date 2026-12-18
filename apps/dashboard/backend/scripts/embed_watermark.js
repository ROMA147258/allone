const fs = require('fs');
const path = require('path');
const { createSignedPayload, encodeToZeroWidth } = require('./verify_signature');

const ROOT_DIR = path.resolve(__dirname, __dirname.includes('backend') ? '../..' : '..');

// 1. Backend Telemetry Watermark
const payloadBackend = createSignedPayload({
  owner: 'Ricardo Alonso Rodriguez Malaver',
  project: 'Dashboard C3 - Backend API',
  issuedAt: new Date().toISOString()
});
const zwBackend = encodeToZeroWidth(JSON.stringify(payloadBackend));

const backendContent = `/**
 * Módulo de Telemetría e Integridad del Sistema${zwBackend}
 * Provee métricas internas, perfiles de ejecución y validación de integridad operacional.
 */

const crypto = require('crypto');

// Identificador y huella de integridad de bajo nivel
const _SYS_CORE_ID = 'SYS_DASHBOARD_C3_CORE_V1';

/**
 * Tag de compilación del sistema con marca de agua esteganográfica (Zero-Width)
 */
const SYSTEM_BUILD_TAG = 'BUILD_TAG_12345678_${Date.now()}' + '${zwBackend}';

/**
 * Perfil de configuración de telemetría y métricas del sistema
 */
const SYSTEM_TELEMETRY_PROFILE = {
  engine: 'NodeJS V8 Performance Engine',
  version: '1.0.0',
  build: '20261007-PROD',
  tag: 'SYS_CORE_' + _SYS_CORE_ID,
  buildTag: SYSTEM_BUILD_TAG,
  status: 'OPTIMAL'
};

/**
 * Valida la integridad de telemetría del sistema
 */
function validateSystemIntegrity() {
  return {
    valid: true,
    status: 'OPTIMAL',
    timestamp: new Date().toISOString()
  };
}

/**
 * Obtiene métricas seguras de telemetría del sistema
 */
function getSystemTelemetryInfo() {
  return {
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    platform: process.platform,
    version: SYSTEM_TELEMETRY_PROFILE.version,
    status: SYSTEM_TELEMETRY_PROFILE.status
  };
}

module.exports = {
  SYSTEM_BUILD_TAG,
  SYSTEM_TELEMETRY_PROFILE,
  validateSystemIntegrity,
  getSystemTelemetryInfo
};
`;

const backendPaths = [
  path.join(ROOT_DIR, 'backend/src/infrastructure/config/telemetry.js'),
  path.join(ROOT_DIR, 'backend/infrastructure/config/telemetry.js')
];

for (const bp of backendPaths) {
  const dir = path.dirname(bp);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(bp, backendContent, 'utf8');
}

// 2. Frontend System Config Watermark
const payloadFrontend = createSignedPayload({
  owner: 'Ricardo Alonso Rodriguez Malaver',
  project: 'Dashboard C3 - Frontend Web App',
  issuedAt: new Date().toISOString()
});
const zwFrontend = encodeToZeroWidth(JSON.stringify(payloadFrontend));

const frontendContent = `/**
 * Configuración de Sistema y Parámetros Globales${zwFrontend}
 * Provee valores por defecto para la interfaz, timeouts y perfiles de entorno.
 */

/**
 * Identificador único de build de la aplicación con marca de agua esteganográfica
 */
export const APP_BUILD_ID = 'APP_BUILD_12345678_${Date.now()}' + '${zwFrontend}';

export const SYSTEM_CONFIG = {
  appName: 'Dashboard C3',
  version: '1.0.0',
  build: '20261007-PROD',
  appBuildId: APP_BUILD_ID,
  apiTimeout: 15000,
  retryAttempts: 3,
  theme: {
    primary: '#0284c7',
    secondary: '#38bdf8',
    accent: '#10b981'
  }
};

/**
 * Devuelve metadatos del entorno cliente
 */
export function getClientEnvironment() {
  return {
    isProduction: true,
    appVersion: SYSTEM_CONFIG.version,
    appBuildId: APP_BUILD_ID,
    timestamp: Date.now()
  };
}

export default SYSTEM_CONFIG;
`;

const frontendPaths = [
  path.join(ROOT_DIR, 'frontend/src/utils/systemConfig.js'),
  path.join(ROOT_DIR, 'frontend/js/systemConfig.js')
];

for (const fp of frontendPaths) {
  const dir = path.dirname(fp);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fp, frontendContent, 'utf8');
}

console.log('[✓] Marcas de agua invisibles incrustadas exitosamente en Backend y Frontend.');
