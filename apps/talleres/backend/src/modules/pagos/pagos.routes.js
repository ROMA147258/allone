/**
 * ENRUTADOR: PASARELA DE PAGOS IZIPAY
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

const { Router } = require("express");
const { PagosController } = require("./pagos.controller");

const pagosRoutes = Router();

// Endpoint de generación de token de pago seguro
pagosRoutes.post("/generar-token", PagosController.generarToken);

// Webhook para notificación de pago por parte de Izipay (IPN)
pagosRoutes.post("/izipay-ipn", PagosController.notificacionIPN);

// Configuración pública (claves públicas necesarias para cifrado RSA en cliente)
pagosRoutes.get("/config-publica", PagosController.getConfigPublica);

module.exports = { pagosRoutes };

