export function calculatePolygonArea(coords) {
  if (!coords || coords.length < 3) return 0;
  let area = 0;
  const R = 6378137;
  const rad = Math.PI / 180;
  const refLat = coords[0][0] * rad;
  const refLng = coords[0][1] * rad;
  const xy = coords.map(c => {
    const x = (c[1] * rad - refLng) * Math.cos(refLat) * R;
    const y = (c[0] * rad - refLat) * R;
    return [x, y];
  });
  for (let i = 0; i < xy.length; i++) {
    const j = (i + 1) % xy.length;
    area += xy[i][0] * xy[j][1] - xy[j][0] * xy[i][1];
  }
  return Math.abs(area / 2); // m²
}
