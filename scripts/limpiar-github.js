// Filtro de Git: lo que se sube a GitHub sale sin claves ni datos personales; los archivos de esta carpeta no cambian.
// La lista está en .no-subir.json, que tampoco se sube. Si falta, la subida se detiene.
import { readFileSync } from 'node:fs';

const lista = JSON.parse(readFileSync(new URL('../.no-subir.json', import.meta.url), 'utf8'));
let texto = readFileSync(0).toString('latin1');
for (const [valor, reemplazo] of lista) {
  texto = texto.split(Buffer.from(valor).toString('latin1')).join(Buffer.from(reemplazo).toString('latin1'));
}
process.stdout.write(Buffer.from(texto, 'latin1'));
