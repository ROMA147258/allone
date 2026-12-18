// Freno a la fuerza bruta: 8 intentos fallidos por IP cada 15 minutos.
const MAXIMO = 8;
const VENTANA_MS = 15 * 60 * 1000;

export function crearControlIntentos() {
  const fallos = new Map();
  const limpiar = setInterval(() => {
    const ahora = Date.now();
    for (const [ip, f] of fallos) if (ahora > f.hasta) fallos.delete(ip);
  }, VENTANA_MS);
  limpiar.unref();

  return {
    bloqueada(ip) {
      const f = fallos.get(ip);
      return Boolean(f && Date.now() <= f.hasta && f.total >= MAXIMO);
    },
    registrarIntento(ip) {
      const f = fallos.get(ip);
      if (!f || Date.now() > f.hasta) fallos.set(ip, { total: 1, hasta: Date.now() + VENTANA_MS });
      else f.total += 1;
    },
    olvidar: (ip) => fallos.delete(ip)
  };
}
