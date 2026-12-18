/**
 * ==============================================================================
 * PARSER DE EXPORTACIONES XLS / INFORMES ESTRUCTURADOS DEL SIGA-MEF
 * ==============================================================================
 * Extrae datos normalizados de Activos Fijos (Patrimonio), Cuadro Multianual
 * de Necesidades (Presupuesto) y Devengados.
 */

const fs = require('fs');
const xlsx = require('xlsx');

class SigaXlsReader {
    /**
     * Parsea el inventario/margesí patrimonial (ej. patrimonio 2019)
     * Extrae: { centroCosto, personal, codigoItem, codigoMargesi, nombreActivo }
     */
    static parsePatrimonio(filePath) {
        if (!fs.existsSync(filePath)) {
            throw new Error(`Archivo de patrimonio no encontrado: ${filePath}`);
        }

        const wb = xlsx.readFile(filePath);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

        const assets = [];
        let currentCentroCosto = 'Sin Centro de Costo';
        let currentPersonal = 'Sin Custodio Asignado';

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i] || [];
            const textLine = row.join(' ').trim();

            if (!textLine) continue;

            // Detectar cabecera de Centro de Costo
            if (textLine.includes('Centro de Costo :')) {
                const match = textLine.match(/Centro de Costo\s*:\s*([^,\n]+)/i);
                if (match) currentCentroCosto = match[1].trim();
                continue;
            }

            // Detectar cabecera de Personal Asignado
            if (textLine.includes('Personal :')) {
                const match = textLine.match(/Personal\s*:\s*([^,\n]+)/i);
                if (match) currentPersonal = match[1].trim();
                continue;
            }

            // Detectar filas de bienes: generalmente contienen un código de 12 dígitos
            // [ '112236140019', 'EQUIPO PARA AIRE ACONDICIONADO TIPO DOMESTICO' ]
            const codeCell = row.find(c => typeof c === 'string' && /^\d{8,14}$/.test(c.trim()));
            if (codeCell) {
                const nameCell = row.find(c => typeof c === 'string' && c.trim().length > 3 && !/^\d+$/.test(c.trim()));
                if (nameCell) {
                    assets.push({
                        id: assets.length + 1,
                        codigoMargesi: codeCell.trim(),
                        nombreActivo: nameCell.trim(),
                        centroCosto: currentCentroCosto,
                        custodio: currentPersonal
                    });
                }
            }
        }

        return {
            totalAssets: assets.length,
            assets
        };
    }

    /**
     * Parsea el Cuadro de Necesidades Mensualizado (ej. PRESUPUESTO)
     */
    static parsePresupuesto(filePath) {
        if (!fs.existsSync(filePath)) {
            throw new Error(`Archivo de presupuesto no encontrado: ${filePath}`);
        }

        const wb = xlsx.readFile(filePath);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

        const items = [];
        let currentCentroCosto = 'Municipalidad';
        let currentClasificador = '2.3.1';

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i] || [];
            const textLine = row.join(' ').trim();

            if (textLine.includes('CENTRO DE COSTO')) {
                const parts = textLine.split(':');
                if (parts[1]) currentCentroCosto = parts[1].trim();
                continue;
            }

            if (/2\.\d\.\s*\d/i.test(textLine)) {
                currentClasificador = textLine;
                continue;
            }

            // Detectar fila con ítem, unidad, precio, cantidad anual y total
            const numCells = row.filter(c => typeof c === 'number');
            const strCells = row.filter(c => typeof c === 'string' && c.trim().length > 2);

            if (strCells.length >= 1 && numCells.length >= 3) {
                const itemDesc = strCells.find(s => !/^\d+$/.test(s) && s.length > 5 && s !== 'UNIDAD' && s !== 'METRO' && s !== 'Consumo' && s !== 'Actividad');
                if (itemDesc) {
                    // En el XLS de Presupuesto SIGA:
                    // numCells[numCells.length - 3] es Total Valor
                    // numCells[numCells.length - 4] es Precio Unitario
                    // numCells[numCells.length - 5] es Cantidad Anual
                    // (las últimas dos celdas numCells son ceros de control)
                    let cantAnual = numCells.length >= 5 ? numCells[numCells.length - 5] : (numCells[numCells.length - 3] || 1);
                    let precioUnit = numCells.length >= 4 ? numCells[numCells.length - 4] : (numCells[numCells.length - 2] || 0);
                    let totalValor = numCells.length >= 3 ? numCells[numCells.length - 3] : (numCells[numCells.length - 1] || 0);

                    if (totalValor === 0 && numCells[numCells.length - 1] > 0) {
                        totalValor = numCells[numCells.length - 1];
                    }
                    if (totalValor === 0 && cantAnual > 0 && precioUnit > 0) {
                        totalValor = cantAnual * precioUnit;
                    }

                    if (totalValor > 0 || precioUnit > 0) {
                        items.push({
                            id: items.length + 1,
                            centroCosto: currentCentroCosto,
                            clasificador: currentClasificador,
                            descripcion: itemDesc.trim(),
                            unidad: strCells.find(s => ['UNIDAD', 'PAR', 'METRO', 'LITRO', 'GALON', 'KILOGRAMO', 'BOLSA', 'DOCENA', 'EMPAQUE X 25'].includes(s.trim().toUpperCase())) || 'UND',
                            cantAnual: cantAnual || 1,
                            precioUnit: precioUnit || (cantAnual > 0 ? totalValor / cantAnual : totalValor),
                            totalValor: Number((totalValor || (cantAnual * precioUnit)).toFixed(2))
                        });
                    }
                }
            }
        }

        return {
            totalItems: items.length,
            items
        };
    }
}

module.exports = SigaXlsReader;
