/**
 * SERVICIO DE INTEGRACIÓN CON PASARELA IZIPAY (NUEVO BOTÓN DE PAGOS)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const { env } = require("../../core/config/env");

const PUBLIC_KEY_RSA = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnbZQIF0Fys/1ib3M1XWU
WRwuTQ5s/xIXG+a7BLGR3WIt5j1/G2ppMWC3c0mSqXTCf2wyihtNm3hirr+edhpb
KELcMOAZ/RdiJ9S6re9QYoxpOEDIffBpd8I1C0tzSE/XW1eoCa4YceH1fsm9R843
wvzxhNS1x71PLxKyt7nD+RjAY4gprwO3siylZ+4Rnx5KXO/UleO2St4u0H4xsbig
qwjoXOEJhCS+C0fZFIMDihno2cXPUhQi5lc3S6ZMSutPqWdBy0GF/FJ30h++0qsg
A5VfxHnGtPKQVBOdgTT7HUR04KoSb5VNpGGtjNt4eqmewGfZ4gGFPrkkqx9mwsnp
cQIDAQAB
-----END PUBLIC KEY-----`;

class PagosService {
  static async generarToken(amount, userData = {}) {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      throw new Error("El monto a pagar debe ser un valor numérico positivo.");
    }

    const transactionId = "TRX" + Date.now();
    const orderNumber = ("ORD" + Date.now()).substring(0, 15);
    const amountFormat = parseFloat(amount).toFixed(2);

    const payload = {
      requestSource: "ECOMMERCE",
      merchantCode: env.IZIPAY.MERCHANT_CODE,
      orderNumber: orderNumber,
      publicKey: env.IZIPAY.API_KEY_BOTON,
      amount: amountFormat
    };

    const response = await fetch(env.IZIPAY.API_URL, {
      method: "POST",
      headers: {
        transactionId: transactionId,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    const token = data?.response?.token;
    if (!token) {
      throw new Error(
        data?.response?.description || "No se pudo generar el token de sesión en Izipay."
      );
    }

    return {
      token,
      orderId: orderNumber,
      transactionId,
      publicKeyRSA: PUBLIC_KEY_RSA,
      amountFormat
    };
  }

  static procesarNotificacionIPN(notificationData) {
    console.log("🔔 [IZIPAY IPN]: Notificación recibida satisfactoriamente");
    return { status: "OK" };
  }

  static getConfiguracionPublica() {
    return {
      merchantCode: env.IZIPAY.MERCHANT_CODE,
      publicKeyRSA: PUBLIC_KEY_RSA
    };
  }
}

module.exports = { PagosService };

