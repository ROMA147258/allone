/**
 * BOOTSTRAP MÍNIMO DEL SERVIDOR (< 40 líneas)
 * Sistema de Reserva de Canchas y Lozas Deportivas
 * Autor: Ricardo Alonso Rodriguez Malaver
 */

const { app } = require("./src/app");
const { env } = require("./src/core/config/env");

const server = app.listen(env.PORT, () => {
  console.log(`
============================================================
 ⚽  SISTEMA DE RESERVA DE CANCHAS Y LOZAS INICIADO
 🌐  Servidor y Frontend: http://localhost:${env.PORT}
 🛡️  Arquitectura Limpia & Vertical Slices Activa
============================================================`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());

module.exports = server;

