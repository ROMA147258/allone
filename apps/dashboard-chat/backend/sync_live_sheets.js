const fs = require('fs');
const path = require('path');
const https = require('https');
const ValidationDomainService = require('./src/domain/ValidationDomainService');

function normalizarAreaMunicipal(areaStr, subareaStr = '', tramiteStr = '') {
    const combined = `${areaStr || ''} ${subareaStr || ''} ${tramiteStr || ''}`.toLowerCase();
    if (combined.includes('rentas') || combined.includes('estado de cuenta') || combined.includes('autovaluo') || combined.includes('autovalúo') ||
        combined.includes('inscribir propiedad') || combined.includes('independizacion') || combined.includes('independización') ||
        combined.includes('constancia no adeudo') || combined.includes('constancia de no adeudo') || combined.includes('transferencia de pago') ||
        combined.includes('vecinos puntuales') || combined.includes('beneficios') || combined.includes('arbitrios') || combined.includes('formatos')) {
        return 'Rentas Municipales';
    }
    if (combined.includes('limpieza') || combined.includes('ambiental') || combined.includes('residuos') || combined.includes('desmonte') ||
        combined.includes('poda') || combined.includes('arbol') || combined.includes('árbol') || combined.includes('grass') ||
        combined.includes('jardin') || combined.includes('jardín') || combined.includes('siembra') || combined.includes('herbacea') ||
        combined.includes('herbácea') || combined.includes('troncos') || combined.includes('ramas') || combined.includes('compost') ||
        combined.includes('vivero') || combined.includes('ecoparque') || combined.includes('recicla') || combined.includes('baldeo') ||
        combined.includes('techos') || combined.includes('trastos')) {
        return 'Limpieza Pública';
    }
    if (combined.includes('registro') || combined.includes('matrimonio') || combined.includes('divorcio') || combined.includes('separacion') ||
        combined.includes('separación') || combined.includes('edictos') || combined.includes('boda') || combined.includes('reprogramacion') ||
        combined.includes('reprogramación')) {
        return 'Registro Civil';
    }
    if (combined.includes('fiscaliz') || combined.includes('multa') || combined.includes('reconsideracion') || combined.includes('reconsideración') ||
        combined.includes('sancion') || combined.includes('sanción') || combined.includes('fraccionamiento')) {
        return 'Fiscalización y Multas';
    }
    if (combined.includes('transporte') || combined.includes('tránsito') || combined.includes('transito') || combined.includes('vehicular') ||
        combined.includes('vehículo') || combined.includes('vehiculo') || combined.includes('credencial') || combined.includes('permiso de operacion') ||
        combined.includes('permiso de operación') || combined.includes('duplicado permiso') || combined.includes('renovacion permiso') ||
        combined.includes('reductores') || combined.includes('caseta')) {
        return 'Transporte';
    }
    if (areaStr && areaStr !== 'General' && !areaStr.toLowerCase().includes('calificación')) {
        return areaStr;
    }
    return 'Orientación General';
}

function sanitizarDatosSensibles(str) {
    if (!str || typeof str !== 'string') return str;
    return str
        .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[TARJETA PROTEGIDA]')
        .replace(/\b\d{20}\b/g, '[CUENTA PROTEGIDA]')
        .replace(/\b(cvv|cvc|clave|seguridad|token)[:\s]*\d{3,4}\b/gi, '$1: [PROTEGIDO]')
        .replace(/\b(voucher|operaci[oó]n|transacci[oó]n|comprobante|recibo)[:\s]*\d{4,}\b/gi, '$1: [PROTEGIDO]')
        .replace(/\b(\d{2})\d{4}(\d{2})\b/g, '$1****$2')
        .replace(/\b(9\d{2})\d{4}(\d{2})\b/g, '$1****$2');
}

const DEFAULT_SHEET_ID = process.env.GOOGLE_SHEET_ID || "1FDCFtmenNmhgeLyNngnD2kCUh1UcQh0OibnpPhaWpsg";
const DATA_DIR = path.join(__dirname, 'data');
const SOLICITUDES_FILE = path.join(DATA_DIR, 'solicitudes.json');
const TELEMETRIA_FILE = path.join(DATA_DIR, 'telemetria.json');
const ENCUESTAS_FILE = path.join(DATA_DIR, 'encuestas.json');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

function fetchGViz(sheetName, sheetId = DEFAULT_SHEET_ID) {
    return new Promise((resolve, reject) => {
        const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
        
        function doGet(targetUrl) {
            https.get(targetUrl, res => {
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                    return doGet(res.headers.location);
                }
                if (res.statusCode !== 200) {
                    return reject(new Error(`Error ${res.statusCode} en hoja ${sheetName}`));
                }
                let raw = '';
                res.setEncoding('utf8');
                res.on('data', chunk => raw += chunk);
                res.on('end', () => {
                    try {
                        const jsonStart = raw.indexOf('{');
                        const jsonEnd = raw.lastIndexOf('}');
                        if (jsonStart === -1 || jsonEnd === -1) {
                            return resolve({ cols: [], rows: [] });
                        }
                        const jsonStr = raw.substring(jsonStart, jsonEnd + 1);
                        const parsed = JSON.parse(jsonStr);
                        if (parsed.status !== 'ok' || !parsed.table) {
                            return resolve({ cols: [], rows: [] });
                        }
                        resolve(parsed.table);
                    } catch (e) {
                        reject(e);
                    }
                });
            }).on('error', reject);
        }
        doGet(url);
    });
}

// 1. SINCRONIZAR SOLICITUDES / REPORTES (Hoja LimpiezaPublica)
async function syncSolicitudes(sheetId = DEFAULT_SHEET_ID) {
    try {
        const table = await fetchGViz('LimpiezaPublica', sheetId);
        if (!table.rows || table.rows.length === 0) {
            console.log('[Sync Solicitudes] No se encontraron filas en LimpiezaPublica');
            return [];
        }

        let cachePrevio = [];
        try {
            if (fs.existsSync(SOLICITUDES_FILE)) {
                cachePrevio = JSON.parse(fs.readFileSync(SOLICITUDES_FILE, 'utf8'));
            }
        } catch (e) {}

        const items = [];
        table.rows.forEach((r, idx) => {
            const row = (r.c || []).map(cell => cell ? (cell.f || cell.v || '') : '');
            if (!row || row.length === 0 || (!row[0] && !row[4] && !row[5])) return;

            const fechaRaw = row[0] ? String(row[0]).trim() : '';
            const horaRaw = row[1] ? String(row[1]).trim() : '';
            const area = row[2] ? String(row[2]).trim() : 'Limpieza Pública';
            const subarea = row[3] ? String(row[3]).trim() : 'Solicitud de Servicio';
            const servicio = row[4] ? String(row[4]).trim() : 'Atención Ciudadana General';
            const nombre = row[5] ? String(row[5]).trim() : 'Vecino';
            const direccion = row[6] ? String(row[6]).trim() : 'Carmen de la Legua Reynoso';
            const detalle = row[7] ? String(row[7]).trim() : 'Sin observaciones';
            const contacto = row[8] ? String(row[8]).trim() : '';
            const foto = row[9] ? String(row[9]).trim() : '';
            const estado = row[10] ? String(row[10]).trim() : 'Pendiente';
            const rawId = row[11] ? String(row[11]).trim() : String(idx + 1);
            const ticketCol = row[12] ? String(row[12]).trim() : '';

            let ticketFinal = ticketCol || (rawId.startsWith('MCLR') ? rawId : ('MCLR-2026-' + String(idx + 1).padStart(4, '0')));

            let fechaFinal = fechaRaw;
            if (fechaRaw && horaRaw) {
                fechaFinal = `${fechaRaw} ${horaRaw}`;
            } else if (!fechaRaw) {
                fechaFinal = new Date().toISOString();
            }

            const prev = cachePrevio.find(c => c.ticket === ticketFinal || c.id === idx + 1);
            const cuadrilla = (prev && prev.cuadrilla) ? prev.cuadrilla : 'Sin Asignar';

            const servicioFinal = ((!row[4] || servicio === 'Atención Ciudadana General') && subarea && subarea !== 'Solicitud de Servicio' && subarea !== 'Servicios' && subarea.length > 2)
                ? subarea
                : servicio;

            const estadoNormalizado = ValidationDomainService.normalizeStatus(estado);
            const subgerenciaCalculada = ValidationDomainService.classifySubgerencia(servicioFinal, area, `${subarea} ${detalle}`);

            items.push({
                id: idx + 1,
                ticket: ticketFinal,
                fecha: fechaFinal,
                tipo_servicio: servicioFinal,
                area: normalizarAreaMunicipal(area, subarea, servicioFinal),
                subarea: subarea,
                nombre: nombre,
                contacto: contacto,
                direccion: direccion,
                detalle: detalle,
                foto: foto,
                estado: estadoNormalizado,
                cuadrilla: cuadrilla,
                subgerencia: subgerenciaCalculada
            });
        });

        fs.writeFileSync(SOLICITUDES_FILE, JSON.stringify(items, null, 2), 'utf8');
        console.log(`[Sync Solicitudes] OK: ${items.length} registros sincronizados en ${SOLICITUDES_FILE}`);
        return items;
    } catch (err) {
        console.error('[Sync Solicitudes] Error:', err.message);
        return [];
    }
}

// 2. SINCRONIZAR TELEMETRÍA (Hoja Telemetria - 277+ registros reales)
async function syncTelemetria(sheetId = DEFAULT_SHEET_ID) {
    try {
        const table = await fetchGViz('Telemetria', sheetId);
        if (!table.rows || table.rows.length === 0) {
            console.log('[Sync Telemetría] No se encontraron filas en Telemetria');
            return [];
        }

        const items = [];
        table.rows.forEach((r, idx) => {
            const vals = (r.c || []).map(cell => cell ? (cell.f || cell.v || '') : '');
            if (!vals || vals.length === 0) return;

            // Formato estándar: [ID, FECHA, HORA, TIPO_EVENTO, ÁREA, SUBÁREA, TRÁMITE, DETALLE]
            let id = vals[0] ? String(vals[0]).trim() : '';
            let fecha = '';
            let hora = '';
            let tipo = 'consulta';
            let area = 'General';
            let subarea = 'General';
            let tramite = 'Atención General';
            let texto = '';

            // Detección de columna de fecha
            if (/^\d{4}-\d{2}-\d{2}$/.test(String(vals[1]))) {
                fecha = String(vals[1]).trim();
                hora = vals[2] ? String(vals[2]).trim() : '12:00:00';
                tipo = vals[3] ? String(vals[3]).trim() : 'consulta';
                area = vals[4] ? String(vals[4]).trim() : 'General';
                subarea = vals[5] ? String(vals[5]).trim() : 'General';
                tramite = vals[6] ? String(vals[6]).trim() : 'Atención General';
                texto = vals[7] ? String(vals[7]).trim() : '';
            } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(vals[0]))) {
                fecha = String(vals[0]).trim();
                hora = vals[1] ? String(vals[1]).trim() : '12:00:00';
                tipo = vals[2] ? String(vals[2]).trim() : 'consulta';
                area = vals[3] ? String(vals[3]).trim() : 'General';
                subarea = vals[4] ? String(vals[4]).trim() : 'General';
                tramite = vals[5] ? String(vals[5]).trim() : 'Atención General';
                texto = vals[6] || vals[7] ? String(vals[6] || vals[7]).trim() : '';
            } else {
                const fIdx = vals.findIndex(v => /^\d{4}-\d{2}-\d{2}/.test(String(v)));
                if (fIdx !== -1) {
                    fecha = String(vals[fIdx]).trim();
                    hora = vals[fIdx + 1] ? String(vals[fIdx + 1]).trim() : '12:00:00';
                }
            }

            if (!fecha) return;

            let tipoNormalizado = 'consulta';
            const tipoLower = String(tipo).toLowerCase();
            if (tipoLower.includes('apertura') || tipoLower.includes('inicio')) {
                tipoNormalizado = 'apertura';
            } else if (tipoLower.includes('menu') || tipoLower.includes('clic')) {
                tipoNormalizado = 'clic_menu';
            } else if (tipoLower.includes('sos') || tipoLower.includes('emergencia')) {
                tipoNormalizado = 'emergencia_sos';
            }

            // Normalización de áreas reales
            const areaNormalizada = normalizarAreaMunicipal(area, subarea, `${tramite} ${texto}`);

            const horaNum = parseInt(String(hora).split(':')[0], 10) || 0;
            const minutoNum = parseInt(String(hora).split(':')[1], 10) || 0;

            items.push({
                id: id || (idx + 1),
                tipo: tipoNormalizado,
                accion: sanitizarDatosSensibles(tipo || (tipoNormalizado === 'apertura' ? 'Apertura de Chatbot' : 'Consulta en Chat')),
                texto: sanitizarDatosSensibles(texto || ''),
                area: areaNormalizada,
                subarea: subarea || 'General',
                tramite: tramite || 'Atención General',
                fecha: fecha,
                hora: hora,
                hora_num: horaNum,
                minuto: `${String(horaNum).padStart(2, '0')}:${String(minutoNum).padStart(2, '0')}`,
                minuto_num: minutoNum,
                fecha_hora: `${fecha} ${hora}`
            });
        });

        // Ordenar del más reciente al más antiguo
        items.sort((a, b) => (b.fecha_hora || '').localeCompare(a.fecha_hora || ''));

        fs.writeFileSync(TELEMETRIA_FILE, JSON.stringify(items, null, 2), 'utf8');
        console.log(`[Sync Telemetría] OK: ${items.length} eventos reales sincronizados en ${TELEMETRIA_FILE}`);
        return items;
    } catch (err) {
        console.error('[Sync Telemetría] Error:', err.message);
        return [];
    }
}

// 3. SINCRONIZAR ENCUESTAS CSAT (Hoja Encuestas - 25+ registros reales)
async function syncEncuestas(sheetId = DEFAULT_SHEET_ID) {
    try {
        const table = await fetchGViz('Encuestas', sheetId);
        if (!table.rows || table.rows.length === 0) {
            console.log('[Sync Encuestas] No se encontraron filas en Encuestas');
            return [];
        }

        const items = [];
        table.rows.forEach((r, idx) => {
            const vals = (r.c || []).map(cell => cell ? (cell.f || cell.v || '') : '');
            if (!vals || vals.length === 0) return;

            let id = vals[0] ? String(vals[0]).trim() : ('ENC-' + String(idx + 1).padStart(4, '0'));
            let fecha = vals[1] ? String(vals[1]).trim() : '';
            let hora = vals[2] ? String(vals[2]).trim() : '';
            let estrellas = parseInt(vals[3], 10) || 5;
            let area = vals[4] ? String(vals[4]).trim() : 'General';
            let subarea = vals[5] ? String(vals[5]).trim() : 'General';
            let tramite = vals[6] ? String(vals[6]).trim() : 'Atención';
            let ticket = vals[7] ? String(vals[7]).trim() : '-';
            let estadoTicket = vals[8] ? String(vals[8]).trim() : '-';
            let tiempoEspera = vals[9] ? String(vals[9]).trim() : '-';
            let comentarios = vals[10] ? String(vals[10]).trim() : '';

            // Manejo de registros históricos donde el comentario estaba en col 4
            if (/^\d{4}-\d{2}-\d{2}$/.test(String(vals[0])) && !vals[1]) {
                fecha = String(vals[0]).trim();
                const mStars = String(vals[4]).match(/(\d)\s*estrella/i);
                if (mStars) estrellas = parseInt(mStars[1], 10);
                const mArea = String(vals[4]).match(/Área:\s*([^|]+)/i);
                if (mArea) area = mArea[1].trim();
                const mTram = String(vals[4]).match(/Trámite:\s*([^|()]+)/i);
                if (mTram) tramite = mTram[1].trim();
                const mTic = String(vals[4]).match(/Ticket:\s*#?([A-Za-z0-9-]+)/i);
                if (mTic) ticket = mTic[1].trim();
                comentarios = String(vals[4]).trim();
            }

            if (!fecha) fecha = '2026-10-02';

            // Normalización de áreas
            const areaNormalizada = normalizarAreaMunicipal(area, subarea, `${tramite} ${comentarios}`);

            items.push({
                id: id,
                fecha: hora ? `${fecha} ${hora}` : fecha,
                estrellas: estrellas,
                area: areaNormalizada,
                subarea: subarea,
                tramite: tramite,
                ticket: ticket,
                estado_ticket: estadoTicket,
                tiempo_espera: tiempoEspera,
                comentarios: comentarios
            });
        });

        // Ordenar del más reciente al más antiguo
        items.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));

        fs.writeFileSync(ENCUESTAS_FILE, JSON.stringify(items, null, 2), 'utf8');
        console.log(`[Sync Encuestas] OK: ${items.length} encuestas reales sincronizadas en ${ENCUESTAS_FILE}`);
        return items;
    } catch (err) {
        console.error('[Sync Encuestas] Error:', err.message);
        return [];
    }
}

async function syncAll(sheetId = DEFAULT_SHEET_ID) {
    console.log(`=== INICIANDO SINCRONIZACIÓN EN VIVO CON GOOGLE SHEETS (${sheetId}) ===`);
    const [solicitudes, telemetria, encuestas] = await Promise.all([
        syncSolicitudes(sheetId),
        syncTelemetria(sheetId),
        syncEncuestas(sheetId)
    ]);
    console.log(`=== SINCRONIZACIÓN COMPLETADA CON ÉXITO ===`);
    console.log(`- Solicitudes: ${solicitudes.length}`);
    console.log(`- Telemetría:  ${telemetria.length}`);
    console.log(`- Encuestas:   ${encuestas.length}`);
    return { solicitudes, telemetria, encuestas };
}

if (require.main === module) {
    syncAll().catch(err => {
        console.error('[Sync Fatal Error]:', err);
        process.exit(1);
    });
}

module.exports = {
    syncAll,
    syncSolicitudes,
    syncTelemetria,
    syncEncuestas
};
