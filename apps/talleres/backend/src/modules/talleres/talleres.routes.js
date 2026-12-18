/**
 * ENRUTADOR: TALLERES MUNICIPALES
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

const { Router } = require("express");
const { TalleresController } = require("./talleres.controller");
const { authMiddleware, requireAdmin } = require("../../core/middlewares/authMiddleware");

const talleresRoutes = Router();

// Rutas públicas para consulta e inscripción
talleresRoutes.get("/", TalleresController.getTalleres);
talleresRoutes.get("/:id", TalleresController.getTallerById);
talleresRoutes.post("/reservar", TalleresController.reservarCupo);
talleresRoutes.post("/inscribir", TalleresController.inscribir);

// Ruta para administración de inscripciones
talleresRoutes.get("/admin/inscripciones", TalleresController.getInscripciones);

module.exports = { talleresRoutes };

