// Interpreta la ruta pedida. Rechaza las formas ambiguas con las que se podría esquivar el login
// (barras codificadas, "..", puntos o espacios finales que Windows ignora, "::$DATA", etc.).
export function analizarRuta(url = '') {
  const corte = url.indexOf('?');
  const cruda = corte < 0 ? url : url.slice(0, corte);
  if (!cruda.startsWith('/') || /%(2f|5c|25|00)/i.test(cruda)) return null;

  let ruta;
  try { ruta = decodeURIComponent(cruda); } catch { return null; }
  if (/[\\:\u0000-\u001f\u007f]|\/\//.test(ruta)) return null;

  const segmentos = ruta.split('/').slice(1);
  if (segmentos.some((s) => /^\./.test(s) || /[. ]$/.test(s))) return null;
  return { cruda, consulta: corte < 0 ? '' : url.slice(corte), comparable: ruta.toLowerCase() };
}

/** Busca a qué sistema pertenece la ruta y devuelve la parte interna. */
export function ubicarSistema(sistemas, { cruda, comparable }) {
  const sistema = sistemas.find(({ id }) => comparable === `/${id}` || comparable.startsWith(`/${id}/`));
  if (!sistema) return null;
  const largo = sistema.id.length + 1;
  return { sistema, interna: cruda.slice(largo), comparable: comparable.slice(largo) };
}

export function nivelAcceso(sistema, comparable) {
  if (sistema.rutasBloqueadas?.some((r) => r.test(comparable))) return 'bloqueado';
  if (sistema.privado || sistema.rutasPrivadas?.some((r) => r.test(comparable))) return 'privado';
  return 'publico';
}
