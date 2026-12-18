/**
 * FILTRO DE BLOOM EN MEMORIA RAM (O(1))
 * Deduplicación probabilística de alta velocidad para prevenir dobles transacciones.
 */

class BloomFilter {
  constructor(size = 8192, hashes = 3) {
    this.size = size;
    this.hashes = hashes;
    this.bitArray = new Uint8Array(Math.ceil(size / 8));
  }

  _fnv1a(str, seed = 0) {
    let hash = 0x811c9dc5 ^ seed;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return Math.abs(hash);
  }

  add(item) {
    const str = String(item);
    for (let i = 0; i < this.hashes; i++) {
      const idx = this._fnv1a(str, i * 31) % this.size;
      const byteIdx = Math.floor(idx / 8);
      const bitMask = 1 << (idx % 8);
      this.bitArray[byteIdx] |= bitMask;
    }
  }

  has(item) {
    const str = String(item);
    for (let i = 0; i < this.hashes; i++) {
      const idx = this._fnv1a(str, i * 31) % this.size;
      const byteIdx = Math.floor(idx / 8);
      const bitMask = 1 << (idx % 8);
      if ((this.bitArray[byteIdx] & bitMask) === 0) {
        return false;
      }
    }
    return true;
  }

  clear() {
    this.bitArray.fill(0);
  }
}

const transactionBloomFilter = new BloomFilter(16384, 4);

module.exports = {
  BloomFilter,
  transactionBloomFilter
};

