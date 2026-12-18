/**
 * FILTRO DE BLOOM EN MEMORIA RAM (O(1)) PARA DEDUPLICACIÓN INSTANTÁNEA
 * Autor: Ricardo Alonso Rodriguez Malaver
 * Blueprint Maestro: Sección 04
 */

class BloomFilter {
  constructor(expectedItems = 50000, falsePositiveRate = 0.005) {
    this.expectedItems = Math.max(100, expectedItems);
    this.falsePositiveRate = Math.min(0.5, Math.max(0.0001, falsePositiveRate));

    // Cálculo del tamaño óptimo de bits (m) y número de hashes (k)
    this.size = Math.ceil(
      -(this.expectedItems * Math.log(this.falsePositiveRate)) /
        (Math.LN2 * Math.LN2)
    );
    this.numHashes = Math.max(
      1,
      Math.round((this.size / this.expectedItems) * Math.LN2)
    );

    // Vector de bits en memoria no gestionada de 32 bits
    this.bitArray = new Uint32Array(Math.ceil(this.size / 32));
  }

  // Hash FNV-1a de 32 bits
  _hash1(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  // Hash DJB2 variante x33
  _hash2(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (Math.imul(hash, 33) ^ str.charCodeAt(i)) >>> 0;
    }
    return hash >>> 0;
  }

  // Registro de un elemento en el vector de bits
  add(str) {
    const val = String(str || "").trim().toLowerCase();
    if (!val) return;
    const h1 = this._hash1(val);
    const h2 = this._hash2(val);
    for (let i = 0; i < this.numHashes; i++) {
      const idx = (h1 + i * h2) % this.size;
      this.bitArray[(idx / 32) | 0] |= 1 << (idx % 32);
    }
  }

  // Verificación O(1): Si retorna false, el elemento DEFINITIVAMENTE NO existe
  has(str) {
    const val = String(str || "").trim().toLowerCase();
    if (!val) return false;
    const h1 = this._hash1(val);
    const h2 = this._hash2(val);
    for (let i = 0; i < this.numHashes; i++) {
      const idx = (h1 + i * h2) % this.size;
      if ((this.bitArray[(idx / 32) | 0] & (1 << (idx % 32))) === 0) {
        return false;
      }
    }
    return true;
  }

  clear() {
    this.bitArray.fill(0);
  }
}

module.exports = { BloomFilter };

