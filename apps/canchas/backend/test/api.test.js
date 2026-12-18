/**
 * SUITE DE PRUEBAS DE CIBERSEGURIDAD DEFENSIVA Y VALIDACIÓN DE DOMINIO
 * Basada en la Bitácora de Ciberseguridad (Nmap, cURL, FFUF, Burp Suite, Hydra)
 * Sistema de Reserva de Canchas y Lozas Deportivas
 */

const assert = require("assert");
const { BloomFilter } = require("../src/core/cache/BloomFilter");
const {
  validarDni,
  validarCelular,
  validarEmail,
  sanitizeCsvFormula
} = require("../../packages/shared/src/validators/input.validator");
const {
  securityHeaders,
  rateLimiter
} = require("../src/core/middlewares/security.middleware");

console.log("🛡️  ===============================================================");
console.log("🛡️  EJECUTANDO AUDITORÍA Y SUITE DE PRUEBAS DE CIBERSEGURIDAD");
console.log("🛡️  Guía: bitacora_ciberseguridad.md | Controles Defensivos OWASP");
console.log("🛡️  ===============================================================\n");

// --------------------------------------------------------------------------
// PRUEBA 1: Mitigación de Inyección de Fórmulas CSV (OWASP CSV Injection / DDE)
// --------------------------------------------------------------------------
const payloadsCSV = [
  "=SUM(A1:A10)",
  "+cmd|' /C calc'!A0",
  "-2+3+cmd|' /C calc'!A0",
  "@SUM(1+1)*cmd|' /C calc'!A0",
  "\t=1+1",
  "\r=1+1"
];

payloadsCSV.forEach((payload, index) => {
  const limpio = sanitizeCsvFormula(payload);
  assert.strictEqual(
    limpio.startsWith("'"),
    true,
    `El payload CSV "${payload}" debe ser neutralizado con apóstrofe inicial`
  );
});
console.log("✅ [1/7] Mitigación anti-fórmula CSV (OWASP DDE) probada exitosamente.");

// --------------------------------------------------------------------------
// PRUEBA 2: Blindaje contra Inyección SQL y Parameter Tampering en DNI
// --------------------------------------------------------------------------
const sqliDniPayloads = [
  "' OR '1'='1",
  "' OR '1'='1' --",
  "12345678; DROP TABLE reservas; --",
  "admin'--",
  "UNION SELECT 1,2,3--",
  "123456789", // 9 dígitos (excede los 8 permitidos)
  "7490961",   // 7 dígitos (incompleto)
  "7490961A"   // Carácter no numérico
];

sqliDniPayloads.forEach((payload) => {
  const res = validarDni(payload);
  assert.strictEqual(
    res.valid,
    false,
    `El payload malicioso o no conforme en DNI "${payload}" debe ser rechazado`
  );
});

// Validación de DNI legítimo
const dniValido = validarDni("12345678");
assert.strictEqual(dniValido.valid, true, "DNI de 8 dígitos numéricos debe ser aceptado");
console.log("✅ [2/7] Blindaje contra Inyección SQL y Tampering en DNI verificado.");

// --------------------------------------------------------------------------
// PRUEBA 3: Blindaje XSS en Celular y Validación Estricta de Teléfono
// --------------------------------------------------------------------------
const xssCelularPayloads = [
  "<script>alert(1)</script>",
  "987654321<script>",
  "javascript:void(0)",
  "98765432",   // 8 dígitos (incompleto)
  "9876543210", // 10 dígitos (excede)
  "887654321"   // No inicia con 9
];

xssCelularPayloads.forEach((payload) => {
  const res = validarCelular(payload);
  assert.strictEqual(
    res.valid,
    false,
    `El payload o número inválido en celular "${payload}" debe ser rechazado`
  );
});

const celValido = validarCelular("987654321");
assert.strictEqual(celValido.valid, true, "Celular peruano de 9 dígitos que inicia con 9 debe ser aceptado");
console.log("✅ [3/7] Blindaje contra XSS y validación de celular peruano verificado.");

// --------------------------------------------------------------------------
// PRUEBA 4: Validación y Sanitización de Correo Electrónico
// --------------------------------------------------------------------------
const emailInyecciones = [
  "admin'--@correo.com",
  "vecino<script>@carmendelalegua.gob.pe",
  "correo_sin_arroba.com",
  "@dominio.com"
];

emailInyecciones.forEach((payload) => {
  const res = validarEmail(payload);
  assert.strictEqual(
    res.valid,
    false,
    `El correo malicioso o malformado "${payload}" debe ser rechazado`
  );
});

const emailValido = validarEmail("vecino@carmendelalegua.gob.pe");
assert.strictEqual(emailValido.valid, true, "Correo institucional con formato válido debe ser aceptado");
console.log("✅ [4/7] Sanitización y validación estricta de Email verificada.");

// --------------------------------------------------------------------------
// PRUEBA 5: Deduplicación y Anti-Replay con Filtro de Bloom O(1) en Memoria
// --------------------------------------------------------------------------
const bf = new BloomFilter(100, 3);
bf.add("TX-PAY-9876543210");
assert.strictEqual(bf.has("TX-PAY-9876543210"), true, "Debe detectar transacción procesada");
assert.strictEqual(bf.has("TX-PAY-0000000000"), false, "No debe marcar falsos positivos para transacciones nuevas");
console.log("✅ [5/7] Filtro de Bloom O(1) en memoria (Anti-Replay) probado exitosamente.");

// --------------------------------------------------------------------------
// PRUEBA 6: Cabeceras de Seguridad Defensiva HTTP (OWASP Secure Headers)
// --------------------------------------------------------------------------
const mockReq = {};
const headersCapturadas = {};
const mockRes = {
  setHeader: (k, v) => {
    headersCapturadas[k] = v;
  }
};
securityHeaders(mockReq, mockRes, () => {});

assert.strictEqual(headersCapturadas["X-Content-Type-Options"], "nosniff", "Debe incluir X-Content-Type-Options: nosniff");
assert.strictEqual(headersCapturadas["X-Frame-Options"], "SAMEORIGIN", "Debe incluir X-Frame-Options: SAMEORIGIN");
assert.strictEqual(headersCapturadas["X-XSS-Protection"], "1; mode=block", "Debe incluir X-XSS-Protection: 1; mode=block");
assert.strictEqual(headersCapturadas["Referrer-Policy"], "strict-origin-when-cross-origin", "Debe incluir Referrer-Policy");
assert.strictEqual(typeof headersCapturadas["Content-Security-Policy"], "string", "Debe incluir política CSP");
console.log("✅ [6/7] Cabeceras de seguridad HTTP (X-Frame, nosniff, CSP) verificadas.");

// --------------------------------------------------------------------------
// PRUEBA 7: Rate Limiting Defensivo (Simulación de Ataque de Fuerza Bruta FFUF/Hydra)
// --------------------------------------------------------------------------
const limiter = rateLimiter({ windowMs: 10000, max: 3, message: "Bloqueo por rate limit" });
let estadoFinal = 200;
let mensajeFinal = "";

const mockResLimit = {
  status: (code) => {
    estadoFinal = code;
    return {
      json: (data) => {
        mensajeFinal = data.error;
      }
    };
  }
};

const reqSimulado = {
  headers: { "x-forwarded-for": "192.168.100.55" },
  socket: {}
};

// 3 peticiones permitidas
limiter(reqSimulado, mockResLimit, () => {});
limiter(reqSimulado, mockResLimit, () => {});
limiter(reqSimulado, mockResLimit, () => {});
assert.strictEqual(estadoFinal, 200, "Las primeras 3 peticiones deben ser permitidas");

// 4ta petición (debe ser bloqueada con HTTP 429 Too Many Requests)
limiter(reqSimulado, mockResLimit, () => {});
assert.strictEqual(estadoFinal, 429, "La 4ta petición consecutiva debe ser bloqueada con HTTP 429");
assert.strictEqual(mensajeFinal, "Bloqueo por rate limit", "Debe entregar mensaje de rate limit");
console.log("✅ [7/7] Protección Anti-Fuerza Bruta / DoS (Rate Limiting HTTP 429) probada exitosamente.");

console.log("\n===============================================================");
console.log("🎉 AUDITORÍA FINALIZADA: 7/7 PRUEBAS DE SEGURIDAD PASARON (100%)");
console.log("===============================================================\n");
