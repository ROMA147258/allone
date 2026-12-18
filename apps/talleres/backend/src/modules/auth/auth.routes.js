/**
 * ENRUTADOR: AUTENTICACIÓN
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const { Router } = require("express");
const { AuthController } = require("./auth.controller");

const authRoutes = Router();

authRoutes.post("/login", AuthController.login);
authRoutes.get("/verify", AuthController.verify);

module.exports = { authRoutes };

