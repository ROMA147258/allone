/**
 * CÁLCULO DE SUPERFICIE DE POLÍGONOS EN METROS CUADRADOS (FÓRMULA DEL AGRIMENSOR / GAUSS)
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 02 y 06
 */

function calculatePolygonArea(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 3) {
    return 0;
  }

  const R = 6378137; // Radio ecuatorial WGS84
  const toRad = (deg) => (deg * Math.PI) / 180;

  let total = 0;
  const len = coordinates.length;

  for (let i = 0; i < len; i++) {
    const p1 = coordinates[i];
    const p2 = coordinates[(i + 1) % len];

    const lat1 = toRad(p1.lat || p1[0]);
    const lon1 = toRad(p1.lng || p1[1]);
    const lat2 = toRad(p2.lat || p2[0]);
    const lon2 = toRad(p2.lng || p2[1]);

    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  const area = Math.abs((total * R * R) / 2.0);
  return Math.round(area * 100) / 100;
}

module.exports = {
  calculatePolygonArea
};

