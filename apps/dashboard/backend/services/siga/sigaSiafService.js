/**
 * ==============================================================================
 * SERVICIO DE TRAZABILIDAD Y FASES DE GASTO SIGA ↔ SIAF-SP
 * ==============================================================================
 */

const hoja = require('../hojaCompleta');

class SigaSiafService {
    _loadData() {
        return hoja.leer('siaf');
    }

    getTrazabilidad() {
        return this._loadData();
    }
}

module.exports = new SigaSiafService();
