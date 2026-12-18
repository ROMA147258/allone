/**
 * ==============================================================================
 * PARSER BINARIO DE DATAWINDOWS POWERBUILDER (.PSR / EXPORTS SIGA)
 * ==============================================================================
 * Lee de forma desacoplada y eficiente los ficheros nativos de exportación de
 * datos del SIGA-MEF sin dependencias externas.
 * Soporta celdas tipo 4 (String latin1/utf8) y tipo 3 (Double IEEE-754 LE).
 */

const fs = require('fs');

class SigaPsrReader {
    /**
     * Parsea un fichero PSR de PowerBuilder y retorna las columnas y registros estructurados.
     * @param {string} filePath Ruta absoluta del archivo
     * @param {Object} options Opciones de parseo { maxRows, filterCol, filterVal }
     * @returns {{ columns: string[], totalRows: number, data: Array<Object> }}
     */
    static parse(filePath, options = {}) {
        if (!fs.existsSync(filePath)) {
            throw new Error(`El archivo SIGA no existe: ${filePath}`);
        }

        const buf = fs.readFileSync(filePath);
        const maxRows = options.maxRows || 10000;

        // 1. Detección dinámica de nombres de columna en el header
        const columns = [];
        let pos = 0;
        const headerLimit = Math.min(buf.length, 6000);

        while (pos < headerLimit) {
            if (buf[pos] === 0x7a) { // Carácter 'z' que precede a nombres de columna
                const nameLen = buf[pos + 1];
                if (nameLen > 0 && nameLen < 60 && pos + 2 + nameLen < buf.length) {
                    const colName = buf.toString('latin1', pos + 2, pos + 2 + nameLen);
                    const terminator = buf[pos + 2 + nameLen];
                    if (terminator === 0x24 || terminator === 0x03 || terminator === 0x04) {
                        columns.push(colName);
                        pos += 2 + nameLen;
                        continue;
                    }
                }
            }
            pos++;
        }

        if (columns.length === 0) {
            return { columns: [], totalRows: 0, data: [] };
        }

        // 2. Extracción secuencial de celdas binarias
        const rows = {};
        pos = 0;
        const len = buf.length;

        while (pos < len - 14) {
            const cellType = buf.readUInt16LE(pos);

            if (cellType === 4) { // String
                const pktLen = buf.readUInt16LE(pos + 2);
                if (pktLen >= 8 && pos + 4 + pktLen <= len) {
                    const row = buf.readUInt16LE(pos + 4);
                    const col = buf.readUInt16LE(pos + 6);
                    if (row >= 1 && row <= maxRows && col < columns.length) {
                        const strLen = buf[pos + 11];
                        const strVal = buf.toString('latin1', pos + 12, pos + 12 + strLen).trim();
                        if (!rows[row]) rows[row] = {};
                        rows[row][columns[col]] = strVal;
                        pos += 4 + pktLen;
                        continue;
                    }
                }
            } else if (cellType === 3) { // Double (8 bytes IEEE-754 LE)
                const pktLen = buf.readUInt16LE(pos + 2);
                if (pktLen >= 8 && pos + 4 + pktLen <= len) {
                    const row = buf.readUInt16LE(pos + 4);
                    const col = buf.readUInt16LE(pos + 6);
                    if (row >= 1 && row <= maxRows && col < columns.length) {
                        try {
                            const numVal = buf.readDoubleLE(pos + 11);
                            if (!rows[row]) rows[row] = {};
                            rows[row][columns[col]] = Number.isFinite(numVal) ? Number(numVal.toFixed(2)) : 0;
                        } catch {}
                        pos += 4 + pktLen;
                        continue;
                    }
                }
            }

            pos++;
        }

        const data = Object.values(rows);
        return {
            columns,
            totalRows: data.length,
            data
        };
    }
}

module.exports = SigaPsrReader;
