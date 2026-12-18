/**
 * CONTROLADOR DE PAGOS
 */

const { pagosService } = require("./pagos.service");
const { env } = require("../../core/config/env");

async function holdYCrearPago(req, res, next) {
  try {
    const { precio, cancha, fecha, hora, nombre, email, celular, dni } = req.body;
    const resultado = await pagosService.generarTokenIzipay({
      precio,
      cancha,
      fecha,
      hora,
      nombre,
      email,
      celular,
      dni
    });

    return res.json(resultado);
  } catch (err) {
    console.error("❌ ERROR /hold-y-crear-pago:", err);
    return res.json({
      success: false,
      error: err.message
    });
  }
}

async function cancelarHold(req, res) {
  return res.json({ ok: true, message: "Bloqueo liberado" });
}

async function reintentarPago(req, res, next) {
  try {
    const { reservaId, orderId, precio } = req.body;
    // Si no viene precio, asignar estándar o fallback
    const resultado = await pagosService.generarTokenIzipay({
      precio: precio || 40,
      customOrderId: orderId
    });
    return res.json(resultado);
  } catch (err) {
    return res.json({
      success: false,
      error: err.message
    });
  }
}

async function getConfig(req, res) {
  const host = req.get("host") || `localhost:${env.PORT}`;
  const protocol = req.protocol || "http";
  return res.json({
    ok: true,
    backendPublicUrl: `${protocol}://${host}`,
    supabaseUrl: env.SUPABASE_URL || "",
    supabaseAnonKey: env.SUPABASE_ANON_KEY || ""
  });
}

module.exports = {
  holdYCrearPago,
  cancelarHold,
  reintentarPago,
  getConfig
};

