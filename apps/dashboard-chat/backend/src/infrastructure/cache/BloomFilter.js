/**
 * ============================================================================
 * FILTRO DE BLOOM EN MEMORIA RAM (O(1)) - Control 22 del Blueprint Maestro
 * Optimización Kirsch-Mitzenmacher (FNV-1a + DJB2) de doble hash.
 * Descarte instantáneo en 0.0001 ms sin saturar backend ni almacenamiento.
 * Cero exposición técnica en UI: opera de forma 100% silenciosa en backend.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

class BloomFilter {
    constructor(expectedItems = 50000, falsePositiveRate = 0.005) {
        this.expectedItems = Math.max(100, expectedItems);
        this.falsePositiveRate = Math.min(0.5, Math.max(0.0001, falsePositiveRate));

        // Tamaño óptimo del array de bits: m = - (n * ln(p)) / (ln(2)^2)
        this.size = Math.ceil(- (this.expectedItems * Math.log(this.falsePositiveRate)) / (Math.LN2 * Math.LN2));
        
        // Cantidad óptima de funciones hash: k = (m / n) * ln(2)
        this.numHashes = Math.max(1, Math.round((this.size / this.expectedItems) * Math.LN2));

        // Almacenamiento binario eficiente con enteros de 32 bits
        this.bitArray = new Uint32Array(Math.ceil(this.size / 32));
        this.count = 0;
    }

    _hash1(str) { // FNV-1a 32-bit
        let hash = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 0x01000193);
        }
        return hash >>> 0;
    }

    _hash2(str) { // DJB2 32-bit
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = (Math.imul(hash, 33) ^ str.charCodeAt(i)) >>> 0;
        }
        return hash >>> 0;
    }

    _normalize(item) {
        if (item === null || item === undefined) return '';
        return String(item).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    add(item) {
        const val = this._normalize(item);
        if (!val) return;
        const h1 = this._hash1(val);
        const h2 = this._hash2(val);
        for (let i = 0; i < this.numHashes; i++) {
            const bitIndex = (h1 + i * h2) % this.size;
            const arrayIndex = (bitIndex / 32) | 0;
            const bitOffset = bitIndex % 32;
            this.bitArray[arrayIndex] |= (1 << bitOffset);
        }
        this.count++;
    }

    has(item) {
        const val = this._normalize(item);
        if (!val) return false;
        const h1 = this._hash1(val);
        const h2 = this._hash2(val);
        for (let i = 0; i < this.numHashes; i++) {
            const bitIndex = (h1 + i * h2) % this.size;
            const arrayIndex = (bitIndex / 32) | 0;
            const bitOffset = bitIndex % 32;
            if ((this.bitArray[arrayIndex] & (1 << bitOffset)) === 0) {
                return false; // Descarte certero al 100% en O(1)
            }
        }
        return true; // Probablemente en el conjunto
    }

    clear() {
        this.bitArray.fill(0);
        this.count = 0;
    }
}

module.exports = BloomFilter;
