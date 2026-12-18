// Descarga cloudflared avisando del avance. Solo queda en su sitio si llegó completo.
import fs from 'node:fs';
import path from 'node:path';

const ORIGEN = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';
const SIN_DATOS_MS = 30_000;
const mb = (bytes) => Math.round(bytes / 1048576);

export async function descargarCloudflared(destino, avisar = () => {}) {
  const parcial = `${destino}.part`;
  const control = new AbortController();
  let vigia;
  const vigilar = () => {
    clearTimeout(vigia);
    vigia = setTimeout(() => control.abort(new Error('la descarga se quedó sin respuesta')), SIN_DATOS_MS);
  };
  let archivo;
  try {
    vigilar();
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    const r = await fetch(ORIGEN, { signal: control.signal });
    if (!r.ok) throw new Error(`la descarga respondió ${r.status}`);
    const total = Number(r.headers.get('content-length')) || 0;
    archivo = await fs.promises.open(parcial, 'w');
    let recibido = 0;
    let siguiente = 0;
    for await (const trozo of r.body) {
      vigilar();
      await archivo.writeFile(trozo);
      recibido += trozo.length;
      if (total && recibido / total >= siguiente) {
        avisar(`Descargando Cloudflare (solo la primera vez): ${mb(recibido)} de ${mb(total)} MB`);
        siguiente += 0.1;
      }
    }
    await archivo.close();
    archivo = null;
    if (!recibido || (total && recibido !== total)) throw new Error('la descarga llegó incompleta');
    fs.renameSync(parcial, destino);
  } catch (e) {
    await archivo?.close().catch(() => {});
    fs.rmSync(parcial, { force: true });
    throw e;
  } finally {
    clearTimeout(vigia);
  }
}
