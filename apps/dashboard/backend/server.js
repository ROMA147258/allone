/**
 * PUNTO DE ENTRADA DEL SERVIDOR BACKEND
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

const app = require('./app');

// Iniciar servidor HTTP y API REST (Blueprint Maestro 4.4, 7.1)
app.start();

// Todos los datos vienen de Google Sheets: se adelanta la primera lectura
require('./services/hojaCompleta').iniciar();
