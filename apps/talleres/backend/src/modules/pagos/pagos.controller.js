/**
 * CONTROLADOR: PASARELA DE PAGOS
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03
 */

const { PagosService } = require("./pagos.service");

class PagosController {
  static async generarToken(req, res, next) {
    try {
      const { amount, userData } = req.body;
      const resultado = await PagosService.generarToken(amount, userData);
      res.json({ success: true, ...resultado });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async notificacionIPN(req, res, next) {
    try {
      PagosService.procesarNotificacionIPN(req.body);
      res.status(200).send("OK");
    } catch (err) {
      res.status(500).send("Error");
    }
  }

  static async getConfigPublica(req, res, next) {
    try {
      const config = PagosService.getConfiguracionPublica();
      res.json({ success: true, data: config });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { PagosController };

