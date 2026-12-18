/**
 * BOOTSTRAP MÍNIMO DEL SERVIDOR (< 40 líneas)
 * Autor Oficial: Ricardo Alonso Rodriguez Malaver
 * Entidad: Goberna
 * Blueprint Maestro: Sección 03
 */

const { app } = require("./app");
const { env } = require("./core/config/env");

const server = app.listen(env.PORT, () => {
  console.log(`
============================================================
 🛡️  SISTEMA MODULAR DE TALLERES INICIADO CON ÉXITO
 📁  Servidor API: http://localhost:${env.PORT}
 👤  Autor: Ricardo Alonso Rodriguez Malaver
 🏢  Entidad: Goberna
============================================================`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());

module.exports = { server };

