export function validarDNI(dni) {
  const d = String(dni || '').trim();
  return /^\d{8}$/.test(d);
}

export function validarTelefono(tel) {
  const t = String(tel || '').replace(/\D/g, '');
  return t.length === 9 && t.startsWith('9');
}

export function escaparHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
