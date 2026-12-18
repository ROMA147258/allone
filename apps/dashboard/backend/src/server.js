/**
 * PUNTO DE ENTRADA DEL SERVIDOR BACKEND (src/server.js)
 * Comando C3 — Módulo Backend
 */

console.log(`
============================================================
 🛡️  SISTEMA INICIADO CON ÉXITO
 📁  Carpeta / Proyecto: ${process.cwd().split(/[\\/]/).pop()}
 👤  Autor: Ricardo Alonso Rodriguez Malaver
 📧  Contacto: admin@empresa.com
 🔒  Entorno: ${process.env.NODE_ENV || 'development'}
============================================================
`);

const app = require('../app');

// Iniciar servidor HTTP y API REST (Blueprint Maestro 4.4, 7.1)
if (require.main === module) {
  app.start();
}

module.exports = app;
