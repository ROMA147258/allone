/**
 * CONTROLADOR: TALLERES MUNICIPALES
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

const { TalleresService } = require("./talleres.service");

class TalleresController {
  static async getTalleres(req, res, next) {
    try {
      const talleres = TalleresService.getTalleres();
      res.json({ success: true, data: talleres });
    } catch (err) {
      next(err);
    }
  }

  static async getTallerById(req, res, next) {
    try {
      const { id } = req.params;
      const taller = TalleresService.getTallerById(id);
      if (!taller) {
        return res.status(404).json({ success: false, error: "Taller no encontrado." });
      }
      res.json({ success: true, data: taller });
    } catch (err) {
      next(err);
    }
  }

  static async reservarCupo(req, res, next) {
    try {
      const { tallerId } = req.body;
      if (!tallerId) {
        return res.status(400).json({ success: false, error: "tallerId es obligatorio." });
      }
      const resultado = TalleresService.verificarYReservarCupo(tallerId);
      res.json({ success: true, data: resultado });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async inscribir(req, res, next) {
    try {
      const inscripcion = TalleresService.registrarInscripcion(req.body);
      res.status(201).json({ success: true, data: inscripcion });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getInscripciones(req, res, next) {
    try {
      const inscripciones = TalleresService.getInscripciones();
      res.json({ success: true, data: inscripciones });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { TalleresController };

