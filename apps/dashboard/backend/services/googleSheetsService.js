/**
 * SERVICIO CONECTOR A GOOGLE APPS SCRIPT / GOOGLE SHEETS
 * Comando C3 — Módulo Backend
 * Soporte para Lectura, Creación, Modificación, Eliminación y Registro de Auditoría
 */

const config = require('../config/env');

class GoogleSheetsService {
    /**
     * Consulta el endpoint de Google Apps Script (pestaña de personal). Si falla, lanza el error: no hay copias locales
     */
    async fetchPersonalData() {
        const urlString = config.googleAppScriptUrl;
        if (!urlString) {
            throw new Error('GOOGLE_APP_SCRIPT_URL no está configurada en el archivo .env');
        }

        let timeoutId;
        try {
            const controller = new AbortController();
            const timeoutMs = parseInt(process.env.GOOGLE_SHEETS_TIMEOUT_MS || '60000', 10);
            timeoutId = setTimeout(() => controller.abort(), timeoutMs);

            const res = await fetch(`${urlString}?${config.googleParamClave}action=personal`, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'application/json, text/plain, */*'
                }
            });

            if (!res.ok) {
                throw new Error(`Error HTTP ${res.status} al consultar Google Sheets`);
            }

            const parsed = await res.json();
            const rawRecords = Array.isArray(parsed) ? parsed : (parsed.datos || parsed.data || []);
            const records = rawRecords.map(r => this._normalizeRecord(r)).filter(Boolean);
            
            if (records.length === 0) {
                throw new Error(parsed.message || 'la pestaña de personal llegó vacía');
            }

            return {
                success: true,
                source: 'google_sheets',
                count: records.length,
                data: records,
                fetchedAt: new Date().toISOString()
            };
        } catch (error) {
            const isAborted = error.name === 'AbortError' || (error.message && error.message.includes('aborted'));
            const reason = isAborted ? 'Google tardó demasiado en responder' : error.message;
            throw new Error(`No se pudo leer el personal de Google Sheets: ${reason}`);
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
        }
    }

    /**
     * Normaliza registros asegurando compatibilidad total con mayúsculas y minúsculas
     */
    _normalizeRecord(r) {
        if (!r) return null;
        const isShifted = (typeof r.dni === 'string' && /[A-ZÁÉÍÓÚÑ]{3,}\s+[A-ZÁÉÍÓÚÑ]{3,}/i.test(r.dni))
                       || (typeof r.cantOrdenes === 'string' && /[A-Z]{3,}/i.test(r.cantOrdenes));

        if (isShifted) {
            const rawSede = (r.area || r.SEDE || '').toString().trim().toUpperCase();
            let sedeNorm = 'PALACIO MUNICIPAL';
            if (rawSede.includes('SERENAZGO') || rawSede.includes('SEGURIDAD') || rawSede.includes('CECOM')) sedeNorm = 'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO';
            else if (rawSede.includes('MAESTRANZA') || rawSede.includes('LIMPIEZA') || rawSede.includes('SERVICIOS PÚBLICOS')) sedeNorm = 'MAESTRANZA Y SERVICIOS PÚBLICOS';
            else if (rawSede.includes('FISCALIZACION') || rawSede.includes('FISCALIZACIÓN') || rawSede.includes('CONTROL')) sedeNorm = 'BASE DE FISCALIZACIÓN Y CONTROL';
            else if (rawSede.includes('CULTURA') || rawSede.includes('DEPORTE')) sedeNorm = 'CASA DE LA CULTURA';
            else if (rawSede.includes('VILLA') || rawSede.includes('MILAGROS')) sedeNorm = 'SEDE VILLA SEÑOR DE LOS MILAGROS';

            const areaVal = (r.nombres || r.AREA || 'UNIDAD DE TECNOLOGÍA DE LA INFORMACIÓN').toString().trim();
            const nombresVal = (r.dni || r['NOMBRES Y APELLIDOS'] || '').toString().trim().replace(/\uFFFD/g, 'Ñ');
            const dniVal = (r.ruc || r.DNI || '').toString().trim();
            const rucVal = (r.cargo || r.RUC || '').toString().trim();
            const cargoVal = (r.cantOrdenes || r.CARGO || 'ESPECIALISTA').toString().trim();
            const regVal = (r.sede || r.REGIMEN || 'CONTRATADO CAS (D.L. 1057)').toString().trim();
            const cantOrd = Number(r.montoTotal || r['TOTAL ÓRDENES']) || 1;
            const monto = Number(r.anio || r['MONTO TOTAL CONTRATADO (S/.)']) || 3500;

            return {
                "nro": r.nro || r['N°'] || 1,
                "N°": r.nro || r['N°'] || 1,
                "REGIMEN": regVal,
                "regimen": regVal,
                "SEDE": sedeNorm,
                "sede": sedeNorm,
                "SEDE MUNICIPAL": sedeNorm,
                "AREA": areaVal,
                "area": areaVal,
                "ÁREA / CENTRO DE COSTO": areaVal,
                "NOMBRES Y APELLIDOS": nombresVal,
                "nombres": nombresVal,
                "DNI": dniVal,
                "dni": dniVal,
                "RUC": rucVal,
                "ruc": rucVal,
                "CARGO": cargoVal,
                "cargo": cargoVal,
                "CARGO / FUNCIÓN": cargoVal,
                "TOTAL ÓRDENES": cantOrd,
                "cantOrdenes": cantOrd,
                "MONTO TOTAL CONTRATADO (S/.)": monto,
                "montoTotal": monto,
                "AÑO RECIENTE": 2026,
                "anio": 2026,
                "ESTADO": "ACTIVO",
                "estado": "ACTIVO"
            };
        }

        const nroVal = r.nro || r['N°'] || r.id || 1;
        const nombresVal = (r.nombres || r.nombre || r['NOMBRES Y APELLIDOS'] || '').toString().trim().replace(/\uFFFD/g, 'Ñ');
        const dniVal = (r.dni || r.DNI || '').toString().trim().replace(/^\d{6,7}$/, d => d.padStart(8, '0')); // Sheets puede quitar ceros iniciales
        const rucVal = (r.ruc || r.RUC || '').toString().trim();
        const sedeVal = (r.sede || r.SEDE || r['SEDE MUNICIPAL'] || 'PALACIO MUNICIPAL').toString().trim().toUpperCase();
        const areaVal = (r.area || r.AREA || r['ÁREA / CENTRO DE COSTO'] || 'GERENCIA MUNICIPAL').toString().trim().toUpperCase();
        const cargoVal = (r.cargo || r.CARGO || r['CARGO / FUNCIÓN'] || 'ESPECIALISTA').toString().trim();
        const tipoVal = (r.tipoPersonal || r.regimen || r['TIPO DE PERSONAL'] || r.REGIMEN || 'LOCADOR DE SERVICIOS').toString().trim();
        const montoVal = Number(r.montoTotal || r.totalPagado || r['MONTO TOTAL PAGADO (S/.)'] || r['MONTO TOTAL CONTRATADO (S/.)']) || 0;
        const cantOrd = Number(r.cantOrdenes || r.numOrdenes || r['TOTAL ÓRDENES']) || 1;
        const pagoMensualVal = Number(r.pagoMensual || r.pagoMensualPromedio || r['PAGO MENSUAL PROMEDIO (S/.)']) || Math.round(montoVal / Math.max(1, cantOrd));
        const variacionVal = (r.variacion || r.variacionTexto || r['VARIACIÓN MENSUAL'] || 'Constante').toString().trim();
        const historialVal = (r.historialPagos || r.desgloseMensual || r['HISTORIAL DE PAGOS / MES'] || '').toString().trim();
        const estadoVal = (r.estado || r.ESTADO || 'Pagado / Conforme').toString().trim();

        let aniosList = [2026];
        if (Array.isArray(r.aniosDisponibles) && r.aniosDisponibles.length > 0) {
            aniosList = r.aniosDisponibles;
        } else if (typeof r.anios === 'string' && r.anios.trim()) {
            aniosList = r.anios.split(',').map(a => parseInt(a.trim(), 10)).filter(Boolean);
        } else if (r['AÑOS ACTIVOS']) {
            aniosList = r['AÑOS ACTIVOS'].toString().split(',').map(a => parseInt(a.trim(), 10)).filter(Boolean);
        }

        return {
            ...r,
            id: nroVal,
            nro: nroVal,
            'N°': nroVal,
            nombre: nombresVal,
            nombres: nombresVal,
            'NOMBRES Y APELLIDOS': nombresVal,
            dni: dniVal,
            DNI: dniVal,
            ruc: rucVal,
            RUC: rucVal,
            sede: sedeVal,
            SEDE: sedeVal,
            'SEDE MUNICIPAL': sedeVal,
            area: areaVal,
            AREA: areaVal,
            'ÁREA': areaVal,
            'ÁREA / CENTRO DE COSTO': areaVal,
            cargo: cargoVal,
            CARGO: cargoVal,
            'CARGO / FUNCIÓN': cargoVal,
            tipoPersonal: tipoVal,
            'TIPO DE PERSONAL': tipoVal,
            regimen: tipoVal,
            REGIMEN: tipoVal,
            montoTotal: montoVal,
            totalPagado: montoVal,
            montoSoles: montoVal,
            'MONTO TOTAL CONTRATADO (S/.)': montoVal,
            'MONTO TOTAL PAGADO (S/.)': montoVal,
            numOrdenes: cantOrd,
            cantOrdenes: cantOrd,
            'TOTAL ÓRDENES': cantOrd,
            pagoMensualPromedio: pagoMensualVal,
            pagoMensual: pagoMensualVal,
            'PAGO MENSUAL PROMEDIO (S/.)': pagoMensualVal,
            variacionTexto: variacionVal,
            variacion: variacionVal,
            'VARIACIÓN MENSUAL': variacionVal,
            desgloseMensual: historialVal,
            historialPagos: historialVal,
            'HISTORIAL DE PAGOS / MES': historialVal,
            aniosDisponibles: aniosList,
            anoReciente: aniosList[0] || 2026,
            anios: aniosList.join(', '),
            'AÑOS ACTIVOS': aniosList.join(', '),
            estado: estadoVal,
            ESTADO: estadoVal
        };
    }

    /**
     * Envía un cambio de personal a la hoja. Solo termina bien si Google confirma que lo guardó.
     */
    async _guardarEnHoja(payload) {
        if (!config.googleAppScriptUrl) throw new Error('GOOGLE_APP_SCRIPT_URL no está configurada en el archivo .env');
        let json;
        try {
            const res = await fetch(`${config.googleAppScriptUrl}?${config.googleParamClave}`, {
                method: 'POST',
                signal: AbortSignal.timeout(parseInt(process.env.GOOGLE_MUTATION_TIMEOUT_MS || '60000', 10)),
                headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Evita CORS preflight en Apps Script
                body: JSON.stringify({ action: 'guardar_personal', ...payload })
            });
            json = JSON.parse(await res.text());
        } catch {
            throw new Error('Google no confirmó el cambio. Revisa la hoja antes de intentarlo de nuevo.');
        }
        if (!json.success) {
            throw new Error(/no reconocida/i.test(json.message || '')
                ? 'No se guardó: falta publicar en Google el archivo PEGAR_EN_GOOGLE.gs.'
                : `No se guardó en la hoja: ${json.message || 'Google rechazó el cambio'}`);
        }
        return json;
    }

    /**
     * 1. ALTA DE PERSONAL (la hoja valida que el DNI no exista y anota el historial)
     */
    async createPersonal(data, usuario = 'Administrador C3') {
        const persona = this._camposEditables(data);
        persona.dni = (data.dni || data.DNI || '').toString().trim();
        if (!persona.dni) throw new Error('El DNI es obligatorio.');
        if (!persona.nombres) throw new Error('El nombre es obligatorio.');
        await this._guardarEnHoja({ op: 'alta', usuario, ...persona });
        return { success: true, record: this._normalizeRecord(persona), audit: null, googleSheetSynced: true };
    }

    /**
     * 2. EDICIÓN DE PERSONAL
     */
    async updatePersonal(targetDni, data, usuario = 'Administrador C3') {
        const dni = targetDni.toString().trim();
        const cambios = this._camposEditables(data);
        const nuevoDni = (data.nuevoDni || data.dni || data.DNI || '').toString().trim();
        if (nuevoDni && nuevoDni !== dni) {
            if (!/^\d{7,12}$/.test(nuevoDni)) throw new Error('El nuevo DNI debe tener solo números.');
            cambios.nuevoDni = nuevoDni;
        }
        await this._guardarEnHoja({ op: 'editar', dni, usuario, ...cambios });
        return { success: true, record: this._normalizeRecord({ ...cambios, dni: cambios.nuevoDni || dni }), audit: null, googleSheetSynced: true };
    }

    /**
     * 3. BAJA DE PERSONAL: la fila queda en la hoja marcada como INACTIVO y deja de mostrarse
     */
    async deletePersonal(targetDni, usuario = 'Administrador C3', motivo = 'Baja de personal') {
        const dni = targetDni.toString().trim();
        await this._guardarEnHoja({ op: 'baja', dni, usuario, motivo });
        return { success: true, deletedRecord: { dni, DNI: dni }, audit: null, googleSheetSynced: true };
    }

    _camposEditables(d) {
        const texto = (v) => (v || '').toString().trim();
        const campos = {
            nombres: texto(d.nombres || d['NOMBRES Y APELLIDOS']),
            sede: texto(d.sede || d.SEDE).toUpperCase(),
            area: texto(d.area || d.AREA).toUpperCase(),
            cargo: texto(d.cargo || d.CARGO)
        };
        return Object.fromEntries(Object.entries(campos).filter(([, v]) => v));
    }

    /**
     * Normaliza un registro de auditoría proveniente de Google Sheets
     */
    _normalizeAuditItem(item, idx) {
        if (!item || typeof item !== 'object') return null;

        // El script antiguo anotó 11 valores bajo estos 10 encabezados: se reordenan
        if (/^AUD-/.test(item.FECHA || '')) {
            const [dia, hora] = (item.HORA || '').toString().split(' ');
            item = {
                id: item.FECHA, fecha: `${dia.split('/').reverse().join('-')}T${hora}-05:00`, hora, accion: item['ACCIÓN'], modulo: item.DNI,
                dni: item.COLABORADOR, detalle: item.SEDE, usuario: item['ÁREA'], justificacion: item['DETALLE DEL CAMBIO']
            };
        }

        const accion = (item.accion || item['ACCIÓN'] || item.ACCION || item.action || 'MODIFICACIÓN').toString().trim().toUpperCase();
        const fechaRaw = item.fecha || item.FECHA || new Date().toISOString();
        let fecha = fechaRaw;
        let anio = new Date().getFullYear();
        try {
            const d = new Date(fechaRaw);
            if (!isNaN(d.getTime())) {
                fecha = d.toLocaleDateString('es-PE');
                anio = d.getFullYear();
            }
        } catch {}

        const hora = (item.hora || item.HORA || new Date().toLocaleTimeString('es-PE')).toString();
        const colaborador = (item.colaborador || item.COLABORADOR || '').toString().trim();
        const dni = (item.dni || item.DNI || '').toString().trim();
        const sede = (item.sede || item.SEDE || '').toString().trim();
        const area = (item.area || item['ÁREA'] || item.AREA || '').toString().trim();
        const cargo = (item.cargo || item.CARGO || '').toString().trim();
        const detalle = (item.detalle || item['DETALLE DEL CAMBIO'] || item.detalleCambio || '').toString().trim();
        const usuario = (item.usuario || item['USUARIO RESPONSABLE'] || 'Administrador C3').toString().trim();

        let icon = 'fa-pen-to-square';
        if (accion === 'ALTA' || accion === 'CREAR' || accion === 'AGREGADO') icon = 'fa-user-plus';
        else if (accion === 'BAJA' || accion === 'ELIMINAR') icon = 'fa-trash-can';
        else if (accion === 'ANULACIÓN' || accion === 'ANULAR') icon = 'fa-ban';
        else if (accion === 'ADENDA') icon = 'fa-file-signature';

        return {
            id: item.id || `AUD-GS-${idx + 1}`,
            timestamp: item.timestamp || (fechaRaw.includes('T') ? fechaRaw : new Date().toISOString()),
            fecha: fecha,
            hora: hora,
            anio: anio,
            modulo: item.modulo || 'SIGA Personal',
            moduloIcon: item.moduloIcon || icon,
            accion: accion === 'AGREGADO' ? 'ALTA' : (accion === 'ACTUALIZAR' ? 'MODIFICACIÓN' : accion),
            registro: dni || `REG-${idx + 1}`,
            entidadAfectada: colaborador ? `${colaborador}${dni ? ` (DNI: ${dni})` : ''}` : detalle,
            colaborador: colaborador,
            dni: dni,
            sede: sede,
            area: area,
            cargo: cargo,
            sedeArea: (sede && area) ? `${sede} / ${area}` : (sede || area || 'GENERAL'),
            detalle: detalle || `Operación ${accion} en padrón`,
            justificacion: item.justificacion || 'Registro oficial en Google Sheets',
            usuario: usuario,
            syncStatus: 'Sincronizado en Google Sheet'
        };
    }

    /**
     * 4. CONSULTAR HISTORIAL COMPLETO DE AUDITORÍA
     * Consulta en vivo la pestaña 'Historial' de Google Sheets mediante Google Apps Script (?action=historial).
     * Si el usuario edita o borra filas en Google Sheets, se refleja inmediatamente en el Dashboard.
     */
    async fetchAuditHistory() {
        if (!config.googleAppScriptUrl) throw new Error('GOOGLE_APP_SCRIPT_URL no está configurada en el archivo .env');
        let json;
        try {
            const res = await fetch(`${config.googleAppScriptUrl}?${config.googleParamClave}action=historial`, {
                signal: AbortSignal.timeout(parseInt(process.env.GOOGLE_AUDIT_TIMEOUT_MS || '30000', 10)),
                headers: { 'Accept': 'application/json, text/plain, */*' }
            });
            json = JSON.parse(await res.text());
        } catch {
            throw new Error('No se pudo leer el historial de Google Sheets.');
        }
        if (json.success === false) throw new Error(`No se pudo leer el historial de Google Sheets: ${json.message}`);
        const filas = Array.isArray(json) ? json : (json.data || json.history || json.historial || []);
        return filas.map((item, idx) => this._normalizeAuditItem(item, idx)).filter(Boolean).reverse(); // Más recientes primero
    }
}

module.exports = new GoogleSheetsService();
