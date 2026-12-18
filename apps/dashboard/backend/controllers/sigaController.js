/**
 * ==============================================================================
 * CONTROLADOR MODULAR SIGA-MEF
 * ==============================================================================
 * Expone de forma desacoplada y sin redundancias los endpoints de:
 * 1. Logística (OC / OS)
 * 2. Directorio de Proveedores
 * 3. Locadores de Servicios (Terceros)
 * 4. Margesí Patrimonial (Activos Fijos)
 * 5. Cuadro Multianual de Necesidades (Presupuesto)
 * 6. Trazabilidad SIAF
 */

const sigaLogisticaService = require('../services/siga/sigaLogisticaService');
const sigaProveedoresService = require('../services/siga/sigaProveedoresService');
const sigaLocadoresService = require('../services/siga/sigaLocadoresService');
const sigaPatrimonioService = require('../services/siga/sigaPatrimonioService');
const sigaPresupuestoService = require('../services/siga/sigaPresupuestoService');
const GestionarPresupuestoUseCase = require('../domain/usecases/GestionarPresupuestoUseCase');
const sigaSiafService = require('../services/siga/sigaSiafService');
const sigaTesoreriaService = require('../services/siga/sigaTesoreriaService');
const sigaOsceService = require('../services/siga/sigaOsceService');

class SigaController {
    constructor() {
        // Inyección de dependencias a través del caso de uso de Dominio Presupuestal
        this.gestionarPresupuestoUseCase = new GestionarPresupuestoUseCase(sigaPresupuestoService);
    }

    _sendJson(res, statusCode, data) {
        res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
    }

    // --- OPCIÓN 1: LOGÍSTICA & ADQUISICIONES ---
    getLogisticaResumen(req, res) {
        try {
            const data = sigaLogisticaService.getResumen();
            this._sendJson(res, 200, { success: true, ...data });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getLogisticaOrdenes(req, res, query) {
        try {
            const result = sigaLogisticaService.getOrdenes(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN 2: PROVEEDORES ---
    async getProveedores(req, res, query) {
        try {
            const result = await sigaProveedoresService.getProveedores(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN 3: LOCADORES (TERCEROS) ---
    getLocadores(req, res, query) {
        try {
            const result = sigaLocadoresService.getLocadores(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getLocadoresPorArea(req, res) {
        try {
            const result = sigaLocadoresService.getDistribucionPorArea();
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getLocadoresPorPersona(req, res, query) {
        try {
            const result = sigaLocadoresService.getPagosPorPersona(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN 4: PATRIMONIO & ACTIVOS FIJOS ---
    getActivos(req, res, query) {
        try {
            const result = sigaPatrimonioService.getActivos(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getAssetsByPersonal(req, res, nombre) {
        try {
            const assets = sigaPatrimonioService.getAssetsByPersonal(nombre);
            this._sendJson(res, 200, { success: true, total: assets.length, data: assets });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN 5: PRESUPUESTO & CUADRO DE NECESIDADES ---
    async getNecesidades(req, res, query) {
        try {
            const result = await this.gestionarPresupuestoUseCase.obtenerNecesidades(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    async getPresupuestoResumenAreas(req, res, query) {
        try {
            const result = await this.gestionarPresupuestoUseCase.obtenerResumenAreas(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    async getPresupuestoEjecucion(req, res, query) {
        try {
            const anio = query.anio || '2026';
            const result = await this.gestionarPresupuestoUseCase.obtenerEjecucionPresupuestal(anio, query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN 6: TRAZABILIDAD SIAF ---
    getSiafTrazabilidad(req, res) {
        try {
            const data = sigaSiafService.getTrazabilidad();
            this._sendJson(res, 200, { success: true, ...data });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN B: TESORERÍA & RECAUDACIÓN (INGRESOS / CAJA TUPA) ---
    getTesoreriaResumen(req, res, query) {
        try {
            const data = sigaTesoreriaService.getResumen(query);
            this._sendJson(res, 200, { success: true, ...data });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getTesoreriaIngresos(req, res, query) {
        try {
            const result = sigaTesoreriaService.getIngresos(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    // --- OPCIÓN OSCE: LICITACIONES SEACE & SANCIONES DEL TRIBUNAL ---
    getOsceLicitaciones(req, res, query) {
        try {
            const result = sigaOsceService.getLicitaciones(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    verificarSancionOsce(req, res, identificador) {
        try {
            const result = sigaOsceService.verificarSancion(identificador);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    getProveedoresSancionados(req, res, query) {
        try {
            const result = sigaOsceService.getProveedoresSancionados(query);
            this._sendJson(res, 200, { success: true, ...result });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    async syncTesoreria(req, res) {
        try {
            const data = await sigaTesoreriaService.syncFromGoogleSheets();
            this._sendJson(res, 200, { success: true, count: data ? data.length : 0, message: 'Tesorería sincronizada con Google Sheets' });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }

    async syncOsce(req, res) {
        try {
            const data = await sigaOsceService.syncFromGoogleSheets();
            this._sendJson(res, 200, { success: true, count: data ? data.length : 0, message: 'Licitaciones OSCE sincronizadas con Google Sheets' });
        } catch (e) {
            this._sendJson(res, 500, { success: false, message: e.message });
        }
    }
}

module.exports = new SigaController();
