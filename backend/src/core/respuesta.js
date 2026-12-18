// Utilidades HTTP mínimas.
export function json(res, estado, cuerpo) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(cuerpo));
}

export function redirigir(res, destino, estado = 302) {
  res.writeHead(estado, { Location: destino, 'Cache-Control': 'no-store' });
  res.end();
}

export async function leerJson(req, maximo = 4096) {
  const partes = [];
  let total = 0;
  for await (const parte of req) {
    total += parte.length;
    if (total > maximo) return {};
    partes.push(parte);
  }
  try {
    const valor = JSON.parse(Buffer.concat(partes).toString('utf8'));
    return valor && typeof valor === 'object' ? valor : {};
  } catch {
    return {};
  }
}

const ESTA_MAQUINA = /^(::1|(::ffff:)?127\.)/;

/**
 * IP y protocolo reales del visitante. Solo cree a las cabeceras X-Forwarded-* si vienen de un proxy
 * en esta misma máquina (Nginx, túnel) o si se configuró PORTAL_TRUST_PROXY=1.
 */
export function datosCliente(req, confiarEnProxy) {
  const directa = req.socket.remoteAddress || 'desconocida';
  const confiar = confiarEnProxy || ESTA_MAQUINA.test(directa);
  const ultimo = (nombre) => String(req.headers[nombre] || '').split(',').pop().trim();
  return {
    ip: (confiar && ultimo('x-forwarded-for')) || directa,
    https: confiar && ultimo('x-forwarded-proto') === 'https'
  };
}
