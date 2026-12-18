// Inserta el puente del portal al principio del <head> de cada página de un sistema.
const atributo = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function insertarPuente(html, sistema, privado) {
  const clic = sistema.clicInicial ? ` data-clic="${atributo(sistema.clicInicial)}"` : '';
  const arriba = sistema.botonArriba ? ' data-arriba' : '';
  const marca = privado && sistema.marcaSesion ? ` data-marca="${atributo(sistema.marcaSesion)}"` : '';
  const etiqueta = `<script src="/portal/js/puente.js" data-base="/${sistema.id}"${clic}${arriba}${marca}></script>`;
  const cabeza = /<head(\s[^>]*)?>/i.exec(html);
  if (!cabeza) return etiqueta + html;
  const fin = cabeza.index + cabeza[0].length;
  return html.slice(0, fin) + etiqueta + html.slice(fin);
}
