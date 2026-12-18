/**
 * ============================================================================
 * SERVIDOR BACKEND MODULAR - MONOREPO THREE-TIER (Clean Architecture)
 * Gerencia de Desarrollo Ambiental (GDA EcoMCLR)
 * Autor Oficial: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

const http = require('http');
const { PORT, NODE_ENV } = require('./core/config/env');
const { handleRequest } = require('./app');

const server = http.createServer(handleRequest);

function printBanner() {
  console.log(`
============================================================
 🛡️  SISTEMA MODULAR GDA INICIADO CON ÉXITO
 📁  Servidor API: http://localhost:${PORT}
 👤  Autor: Ricardo Alonso Rodriguez Malaver
 🔒  Entorno: ${NODE_ENV}
============================================================`);
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    try {
      const { execSync } = require('child_process');
      const netstatOut = execSync(`netstat -ano | findstr :${PORT}`).toString();
      const lines = netstatOut.split('\n').filter(l => l.includes('LISTENING'));
      if (lines.length > 0) {
        const parts = lines[0].trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && pid !== String(process.pid)) {
          console.log(`[PUERTO ${PORT}] Liberando proceso anterior (PID ${pid}) automáticamente...`);
          execSync(`taskkill /F /PID ${pid}`);
          setTimeout(() => {
            server.listen(PORT, printBanner);
          }, 500);
          return;
        }
      }
    } catch (reclaimErr) {
      console.warn(`[GDA] Aviso al liberar puerto ${PORT}: ${reclaimErr.message}`);
    }
  }
  console.error('[HTTP Server Error]:', err);
});

server.listen(PORT, printBanner);

process.on('uncaughtException', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌  Puerto ${PORT} ocupado por otro proceso. Ejecuta:\n    netstat -ano | findstr :${PORT}\n    Stop-Process -Id <PID> -Force\n`);
    process.exit(1);
  }
  console.error('[UNCAUGHT EXCEPTION]:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]:', reason);
});

process.on('SIGTERM', () => server.close());
process.on('SIGINT', () => server.close());

module.exports = server;
