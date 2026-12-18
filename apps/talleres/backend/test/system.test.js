/**
 * SUITE DE PRUEBAS AUTOMATIZADAS - ARQUITECTURA MODULAR TALLERES MCDL
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 09 (Fase 5)
 */

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const { app } = require("../src/app");
const { JwtService } = require("../src/core/security/JwtService");
const { BloomFilter } = require("../src/core/cache/BloomFilter");
let sharedModule;
try {
  sharedModule = require("@mcdl/shared");
} catch (e) {
  sharedModule = require("../../packages/shared/src/index.js");
}
const { ValidationRules, SEDES_MUNICIPALES, TALLERES_MUNICIPALES } = sharedModule;

describe("1. Contratos Compartidos (@mcdl/shared)", () => {
  test("Debe contener las 6 sedes municipales oficiales", () => {
    assert.strictEqual(SEDES_MUNICIPALES.length, 6);
    const central = SEDES_MUNICIPALES.find((s) => s.esSedeCentral);
    assert.ok(central, "Debe existir una sede central");
    assert.strictEqual(central.nombre, "PALACIO MUNICIPAL");
  });

  test("Debe validar correctamente DNIs peruanos de 8 dígitos", () => {
    assert.strictEqual(ValidationRules.isValidDNI("12345678"), true);
    assert.strictEqual(ValidationRules.isValidDNI("1234567"), false);
    assert.strictEqual(ValidationRules.isValidDNI("123456789"), false);
    assert.strictEqual(ValidationRules.isValidDNI("abc12345"), false);
  });

  test("Debe validar correctamente teléfonos celulares de 9 dígitos", () => {
    assert.strictEqual(ValidationRules.isValidTelefono("987654321"), true);
    assert.strictEqual(ValidationRules.isValidTelefono("851330080"), false);
    assert.strictEqual(ValidationRules.isValidTelefono("95133"), false);
  });

  test("Debe contener el catálogo canónico de talleres", () => {
    assert.ok(TALLERES_MUNICIPALES.length >= 30);
  });
});

describe("2. Core Criptográfico & Rendimiento", () => {
  test("BloomFilter O(1) agrega y verifica elementos", () => {
    const bf = new BloomFilter(1000, 0.01);
    bf.add("12345678");
    assert.strictEqual(bf.has("12345678"), true);
    assert.strictEqual(bf.has("99999999"), false);
  });

  test("JwtService emite y valida tokens HMAC-SHA256", () => {
    const payload = { sub: "usr_test", username: "admin", role: "ADMIN" };
    const token = JwtService.sign(payload, 3600);
    assert.ok(token && typeof token === "string");

    const verified = JwtService.verify(token);
    assert.strictEqual(verified.username, "admin");
    assert.strictEqual(verified.role, "ADMIN");
  });

  test("JwtService rechaza tokens manipulados", () => {
    const token = JwtService.sign({ sub: "usr_test" }, 3600);
    const tampered = token.slice(0, -4) + "XXXX";
    assert.strictEqual(JwtService.verify(tampered), null);
  });
});

describe("3. Endpoints del Sistema Modular (API)", () => {
  let server;
  const PORT = 5129;
  const BASE_URL = `http://localhost:${PORT}`;

  before(() => {
    return new Promise((resolve) => {
      server = app.listen(PORT, resolve);
    });
  });

  after(() => {
    return new Promise((resolve) => {
      server.close(resolve);
    });
  });

  test("GET /api/talleres retorna lista de talleres", async () => {
    const res = await fetch(`${BASE_URL}/api/talleres`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 30);
  });

  test("POST /api/auth/login valida credenciales de administrador", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: "administrator",
        password: "PON_TU_CLAVE_EN_ENV"
      })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.token);
    assert.strictEqual(body.data.user.role, "ADMIN");
  });

  test("POST /api/auth/login rechaza credenciales inválidas", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: "administrator",
        password: "clave_incorrecta"
      })
    });
    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.success, false);
  });

  test("POST /api/legal/consent registra consentimiento inmutable (Ley N° 29733)", async () => {
    const res = await fetch(`${BASE_URL}/api/legal/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dni: "12345678",
        nombre: "Ricardo Rodriguez",
        tipo: "ADULTO",
        terminosVersion: "1.0",
        privacidadVersion: "1.0"
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.metodo, "explicit_checkbox_consent");
  });
});
