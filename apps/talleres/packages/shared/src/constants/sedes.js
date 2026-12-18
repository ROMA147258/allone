/**
 * CATÁLOGO DE LAS 6 SEDES OPERATIVAS OFICIALES DE GOBERNA
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 02 y 06
 */

const SEDES_MUNICIPALES = [
  {
    id: "sede_palacio",
    nombre: "PALACIO MUNICIPAL",
    alias: "Sede Central",
    direccion: "Av. Primero de Mayo 898, Goberna",
    lat: -12.041639,
    lng: -77.086361,
    esSedeCentral: true
  },
  {
    id: "sede_cecom",
    nombre: "BASE DE SEGURIDAD CIUDADANA Y SERENAZGO",
    alias: "CECOM / Central de Operaciones C3",
    direccion: "Jr. Independencia / Av. Elmer Faucett",
    lat: -12.043512,
    lng: -77.087455,
    esSedeCentral: false
  },
  {
    id: "sede_cultura",
    nombre: "CASA DE LA CULTURA",
    alias: "Complejo Deportivo y Cultural",
    direccion: "Jr. López Paz s/n, Goberna",
    lat: -12.040850,
    lng: -77.085120,
    esSedeCentral: false
  },
  {
    id: "sede_fiscalizacion",
    nombre: "BASE DE FISCALIZACIÓN Y CONTROL",
    alias: "Fiscalización y Policía Municipal",
    direccion: "Av. Morales Duárez cuadra 6",
    lat: -12.039820,
    lng: -77.088210,
    esSedeCentral: false
  },
  {
    id: "sede_maestranza",
    nombre: "MAESTRANZA Y SERVICIOS PÚBLICOS",
    alias: "Base Operativa de Limpieza y Áreas Verdes",
    direccion: "Av. Argentina / Morales Duárez",
    lat: -12.044120,
    lng: -77.089550,
    esSedeCentral: false
  },
  {
    id: "sede_villa",
    nombre: "SEDE VILLA SEÑOR DE LOS MILAGROS",
    alias: "Policlínico y Programas Sociales Villa",
    direccion: "Sector Villa Señor de los Milagros",
    lat: -12.038500,
    lng: -77.091200,
    esSedeCentral: false
  }
];

module.exports = {
  SEDES_MUNICIPALES
};

