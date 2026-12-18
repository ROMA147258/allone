/**
 * PUNTO DE ENTRADA Y EXPORTADOR MAESTRO DE @mcdl/shared
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 02 y 06
 */

const { SEDES_MUNICIPALES } = require("./constants/sedes");
const { ORGANIGRAMA_AREAS } = require("./constants/organigrama");
const {
  ESTADOS_PAGO,
  ESTADOS_INSCRIPCION,
  TIPOS_REGISTRO
} = require("./constants/estados");
const { TALLERES_MUNICIPALES } = require("./constants/talleres");
const { ValidationRules } = require("./validators/validationRules");
const { calculateHaversineDistance } = require("./utils/haversine");
const { calculatePolygonArea } = require("./utils/polygonArea");

module.exports = {
  // Constantes
  SEDES_MUNICIPALES,
  ORGANIGRAMA_AREAS,
  ESTADOS_PAGO,
  ESTADOS_INSCRIPCION,
  TIPOS_REGISTRO,
  TALLERES_MUNICIPALES,

  // Validadores
  ValidationRules,

  // Utilidades
  calculateHaversineDistance,
  calculatePolygonArea
};

