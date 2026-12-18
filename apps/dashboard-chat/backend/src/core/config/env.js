// core/config/env.js - Configuración centralizada de variables de entorno
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '../../../.env');
if (fs.existsSync(envFile)) {
  try {
    const envRaw = fs.readFileSync(envFile, 'utf8');
    envRaw.split(/\r?\n/).forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.substring(0, eqIdx).trim();
          const val = trimmed.substring(eqIdx + 1).trim();
          if (key && !process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    });
  } catch (e) {
    console.warn('[ENV] No se pudo leer archivo .env:', e.message);
  }
}

const PORT = parseInt(process.env.PORT || '5181', 10);
const NODE_ENV = process.env.NODE_ENV || 'development';
const DATA_DIR = path.join(__dirname, '../../../data');
const DATA_FILE = path.join(DATA_DIR, 'solicitudes.json');
const ENCUESTAS_FILE = path.join(DATA_DIR, 'encuestas.json');
const TELEMETRIA_FILE = path.join(DATA_DIR, 'telemetria.json');
const DEFAULT_SHEET_ID = process.env.GOOGLE_SHEET_ID || "1FDCFtmenNmhgeLyNngnD2kCUh1UcQh0OibnpPhaWpsg";
const FRONTEND_DIR = path.join(__dirname, '../../../../frontend');

module.exports = {
  PORT,
  NODE_ENV,
  DATA_DIR,
  DATA_FILE,
  ENCUESTAS_FILE,
  TELEMETRIA_FILE,
  DEFAULT_SHEET_ID,
  FRONTEND_DIR
};
