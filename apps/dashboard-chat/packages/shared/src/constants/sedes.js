// Constantes oficiales de las 6 Sedes Operativas Municipales
export const SEDES_OFICIALES = [
  'PALACIO MUNICIPAL',
  'CASA DE LA CULTURA',
  'SEDE VILLA SEÑOR DE LOS MILAGROS',
  'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO',
  'BASE DE FISCALIZACIÓN Y CONTROL',
  'MAESTRANZA Y SERVICIOS PÚBLICOS'
];

export function normalizarSede(sedeRaw) {
  const s = (sedeRaw || '').toString().trim().toUpperCase();
  if (s.includes('SERENAZGO') || s.includes('SEGURIDAD') || s.includes('CECOM')) return 'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO';
  if (s.includes('FISCALIZACION') || s.includes('FISCALIZACIÓN') || s.includes('CONTROL')) return 'BASE DE FISCALIZACIÓN Y CONTROL';
  if (s.includes('LIMPIEZA') || s.includes('MAESTRANZA') || s.includes('SERVICIOS PÚBLICOS')) return 'MAESTRANZA Y SERVICIOS PÚBLICOS';
  if (s.includes('CULTURA') || s.includes('DEPORT') || s.includes('COMPLEJO')) return 'CASA DE LA CULTURA';
  if (s.includes('VILLA') || s.includes('MILAGROS') || s.includes('POLICLINICO') || s.includes('POLICLÍNICO')) return 'SEDE VILLA SEÑOR DE LOS MILAGROS';
  return 'PALACIO MUNICIPAL';
}
