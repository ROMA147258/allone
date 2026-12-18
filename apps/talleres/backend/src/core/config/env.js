/**
 * CONFIGURACIÓN CENTRALIZADA DE VARIABLES DE ENTORNO
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 03 y 07
 */

const path = require("path");
const dotenv = require("dotenv");

// Carga .env desde backend/ o raíz
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const env = {
  PORT: parseInt(process.env.PORT || "5120", 10),
  NODE_ENV: process.env.NODE_ENV || "development",
  JWT_SECRET: process.env.JWT_SECRET || "default_jwt_secret_dev_firmas_2026_mcdl",
  ADMIN_MASTER_KEY: process.env.ADMIN_MASTER_KEY || "PON_TU_CLAVE_EN_ENV",
  
  IZIPAY: {
    MERCHANT_CODE: process.env.IZIPAY_MERCHANT_CODE || "tu_merchant_code_aqui",
    API_KEY_BOTON: process.env.IZIPAY_API_KEY_BOTON || "tu_clave_aqui",
    API_URL: process.env.IZIPAY_API_URL || "https://sandbox-api-pw.izipay.pe/security/v1/Token/Generate"
  },
  
  GOOGLE_SCRIPT_URL: process.env.GOOGLE_SCRIPT_URL || "https://script.google.com/macros/s/tu_script_id_aqui/exec"
};

module.exports = { env };

