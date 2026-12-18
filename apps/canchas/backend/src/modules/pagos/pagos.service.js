/**
 * SERVICIO DE PAGOS (IZIPAY NUEVO BOTÓN DE PAGOS - SANDBOX)
 */

const { env } = require("../../core/config/env");
const { transactionBloomFilter } = require("../../core/cache/BloomFilter");

class PagosService {
  async generarTokenIzipay({ precio, cancha, fecha, hora, nombre, email, celular, dni, customOrderId }) {
    if (!precio || isNaN(parseFloat(precio))) {
      throw new Error("El monto a pagar es inválido.");
    }

    const timestamp = Date.now();
    const transactionId = "TRX" + timestamp;
    const orderId = (customOrderId || ("ORD" + timestamp)).substring(0, 15);
    const reservaId = "RES" + timestamp;
    const amountFormat = parseFloat(precio).toFixed(2);

    // Registro en Bloom Filter para deduplicación silenciosa en RAM
    transactionBloomFilter.add(transactionId);
    transactionBloomFilter.add(orderId);

    const payload = {
      requestSource: "ECOMMERCE",
      merchantCode: env.MERCHANT_CODE,
      orderNumber: orderId,
      publicKey: env.API_KEY_BOTON,
      amount: amountFormat
    };

    const response = await fetch(env.API_URL, {
      method: "POST",
      headers: {
        "transactionId": transactionId,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    const token = data?.response?.token;

    if (!token) {
      console.error("❌ [IZIPAY ERROR]:", data);
      throw new Error(data?.message || "No se generó el Token de Sesión con Izipay.");
    }

    return {
      success: true,
      token,
      reservaId,
      orderId,
      transactionId,
      publicKeyRSA: env.PUBLIC_KEY_RSA,
      amountFormat
    };
  }
}

const pagosService = new PagosService();
module.exports = { pagosService };

