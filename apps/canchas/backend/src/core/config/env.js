/**
 * CONFIGURACIÓN CENTRALIZADA DE VARIABLES DE ENTORNO
 */

const fs = require("fs");
const path = require("path");

// Cargar .env de forma automática si existe
const envCandidates = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(__dirname, "../../../.env"),
  path.resolve(__dirname, "../../.env")
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    try {
      if (typeof process.loadEnvFile === "function") {
        process.loadEnvFile(envPath);
      }
      break;
    } catch (e) {
      console.warn("[ENV] Aviso cargando .env:", e.message);
    }
  }
}

const env = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
  NODE_ENV: process.env.NODE_ENV || "development",
  MERCHANT_CODE: process.env.IZIPAY_MERCHANT_CODE || "",
  API_KEY_BOTON: process.env.IZIPAY_API_KEY || "",
  API_URL: process.env.IZIPAY_API_URL || "https://sandbox-api-pw.izipay.pe/security/v1/Token/Generate",
  PUBLIC_KEY_RSA: process.env.IZIPAY_PUBLIC_KEY_RSA || `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnbZQIF0Fys/1ib3M1XWU
WRwuTQ5s/xIXG+a7BLGR3WIt5j1/G2ppMWC3c0mSqXTCf2wyihtNm3hirr+edhpb
KELcMOAZ/RdiJ9S6re9QYoxpOEDIffBpd8I1C0tzSE/XW1eoCa4YceH1fsm9R843
wvzxhNS1x71PLxKyt7nD+RjAY4gprwO3siylZ+4Rnx5KXO/UleO2St4u0H4xsbig
qwjoXOEJhCS+C0fZFIMDihno2cXPUhQi5lc3S6ZMSutPqWdBy0GF/FJ30h++0qsg
A5VfxHnGtPKQVBOdgTT7HUR04KoSb5VNpGGtjNt4eqmewGfZ4gGFPrkkqx9mwsnp
cQIDAQAB
-----END PUBLIC KEY-----`,
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || ""
};

module.exports = { env };
