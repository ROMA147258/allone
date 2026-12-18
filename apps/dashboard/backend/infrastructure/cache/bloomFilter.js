/**
 * FILTRO DE BLOOM EN MEMORIA RAM (O(1)) — BÚSQUEDA INSTANTÁNEA SILENCIOSA
 * Blueprint Maestro: Secciones 5.22, 6.5
 * 
 * Regla de Oro: 100% SILENCIOSO E INVISIBLE. Cero widgets, badges o menciones en UI.
 */

class BloomFilter {
    /**
     * @param {number} size - Tamaño del array de bits en bytes (default 16384 bytes = 131,072 bits)
     */
    constructor(size = 16384) {
        this.size = size;
        this.bitCount = size * 8;
        this.buffer = new Uint8Array(size);
    }

    /**
     * Función Hash 1: FNV-1a (32-bit)
     */
    _hashFNV1a(str) {
        let hash = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 0x01000193);
        }
        return (hash >>> 0) % this.bitCount;
    }

    /**
     * Función Hash 2: Murmur3-like Simple Hash
     */
    _hashMurmur(str, seed = 0x9747b28c) {
        let h = seed ^ str.length;
        for (let i = 0; i < str.length; i++) {
            let k = str.charCodeAt(i);
            k = Math.imul(k, 0xcc9e2d51);
            k = (k << 15) | (k >>> 17);
            k = Math.imul(k, 0x1b873593);
            h ^= k;
            h = (h << 13) | (h >>> 19);
            h = (Math.imul(h, 5) + 0xe6546b64) | 0;
        }
        h ^= h >>> 16;
        h = Math.imul(h, 0x85ebca6b);
        h ^= h >>> 13;
        h = Math.imul(h, 0xc2b2ae35);
        h ^= h >>> 16;
        return (h >>> 0) % this.bitCount;
    }

    /**
     * Función Hash 3: DJB2 Hash
     */
    _hashDJB2(str) {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) + hash) + str.charCodeAt(i);
            hash = hash | 0;
        }
        return (hash >>> 0) % this.bitCount;
    }

    /**
     * Inserta un elemento en el filtro en O(1)
     */
    add(item) {
        if (!item) return;
        const s = String(item).trim().toLowerCase();
        const h1 = this._hashFNV1a(s);
        const h2 = this._hashMurmur(s);
        const h3 = this._hashDJB2(s);

        this._setBit(h1);
        this._setBit(h2);
        this._setBit(h3);
    }

    /**
     * Verifica pertenencia en O(1). Si retorna false, con certeza matemática el dato NO existe.
     */
    mightContain(item) {
        if (!item) return false;
        const s = String(item).trim().toLowerCase();
        const h1 = this._hashFNV1a(s);
        const h2 = this._hashMurmur(s);
        const h3 = this._hashDJB2(s);

        return this._getBit(h1) && this._getBit(h2) && this._getBit(h3);
    }

    _setBit(index) {
        const byteIndex = Math.floor(index / 8);
        const bitOffset = index % 8;
        this.buffer[byteIndex] |= (1 << bitOffset);
    }

    _getBit(index) {
        const byteIndex = Math.floor(index / 8);
        const bitOffset = index % 8;
        return (this.buffer[byteIndex] & (1 << bitOffset)) !== 0;
    }

    clear() {
        this.buffer.fill(0);
    }
}

// Instancia global del Bloom Filter en memoria RAM para DNI y claves maestras
const globalDniBloomFilter = new BloomFilter();

module.exports = {
    BloomFilter,
    globalDniBloomFilter
};
