/**
 * ============================================================================
 * SERVICIO DE TELEMETRÍA Y ARRANQUE (Sección II.7 del Blueprint Maestro)
 * Monitoreo de memoria, CPU, red y banner oficial de inicio de servidor.
 * Autor: Ricardo Alonso Rodriguez Malaver
 * ============================================================================
 */

const os = require('os');
const fs = require('fs');
const path = require('path');
const { TELEMETRIA_FILE } = require('../../core/config/env');
const ValidationDomainService = require('../../domain/ValidationDomainService');

class TelemetryAlertService {
    static getSystemDiagnostics() {
        const totalMemMB = Math.round(os.totalmem() / 1024 / 1024);
        const freeMemMB = Math.round(os.freemem() / 1024 / 1024);
        const usedMemMB = totalMemMB - freeMemMB;
        const cpus = os.cpus().length;
        const uptimeHours = (process.uptime() / 3600).toFixed(2);

        return {
            platform: os.platform(),
            architecture: os.arch(),
            nodeVersion: process.version,
            cpuCores: cpus,
            memory: {
                totalMB: totalMemMB,
                usedMB: usedMemMB,
                freeMB: freeMemMB,
                percentageUsed: Math.round((usedMemMB / totalMemMB) * 100)
            },
            uptimeHours: uptimeHours
        };
    }

    static getDiagnostics() {
        return this.getSystemDiagnostics();
    }

    static getTelemetryData() {
        try {
            let eventos = [];
            const targetFile = TELEMETRIA_FILE || path.join(__dirname, '../../../data/telemetria.json');
            if (fs.existsSync(targetFile)) {
                eventos = JSON.parse(fs.readFileSync(targetFile, 'utf8'));
            }
            if (!Array.isArray(eventos)) eventos = [];

            const ahora = new Date();
            const offsetPeru = -5 * 60;
            const ahoraPeru = new Date(ahora.getTime() + (ahora.getTimezoneOffset() + offsetPeru) * 60000);
            const anio = ahoraPeru.getFullYear();
            const mes = String(ahoraPeru.getMonth() + 1).padStart(2, '0');
            const dia = String(ahoraPeru.getDate()).padStart(2, '0');
            const hoyStr = `${anio}-${mes}-${dia}`;

            let totalAperturas = 0;
            let totalConsultas = 0;
            let aperturasHoy = 0;
            let consultasHoy = 0;

            const horasDistribucion = Array.from({ length: 24 }, (_, i) => ({
                hora: `${String(i).padStart(2, '0')}:00`,
                aperturas: 0,
                consultas: 0,
                total: 0
            }));

            const eventosCount = {};
            const areasCount = {};
            const subareasCount = {};
            const tramitesCount = {};
            const detallesCount = {};

            eventos.forEach(ev => {
                const tipoEv = ev.tipo || 'consulta';
                const nombreEvento = tipoEv === 'apertura' ? 'Apertura de Chatbot' : 
                                    (tipoEv === 'clic_menu' ? 'Selección de Menú' :
                                    (tipoEv === 'emergencia_sos' ? 'Alerta SOS Distrital' : 'Consulta en Chat'));
                eventosCount[nombreEvento] = (eventosCount[nombreEvento] || 0) + 1;

                const esApertura = ev.tipo === 'apertura';
                if (esApertura) totalAperturas++;
                else totalConsultas++;

                if (ev.fecha === hoyStr) {
                    if (esApertura) aperturasHoy++;
                    else consultasHoy++;
                }

                const h = typeof ev.hora_num === 'number' ? ev.hora_num : parseInt((ev.hora || '').split(':')[0]) || 0;
                if (h >= 0 && h < 24) {
                    if (esApertura) horasDistribucion[h].aperturas++;
                    else horasDistribucion[h].consultas++;
                    horasDistribucion[h].total++;
                }

                if (ev.area && ev.area !== 'General' && ev.area !== 'Orientación General') {
                    areasCount[ev.area] = (areasCount[ev.area] || 0) + 1;
                }
                if (ev.subarea && ev.subarea !== 'General') {
                    subareasCount[ev.subarea] = (subareasCount[ev.subarea] || 0) + 1;
                }
                if (ev.tramite && ev.tramite !== 'Consulta' && ev.tramite !== 'Atención General' && ev.tramite !== 'Atención Ciudadana' && ev.tramite !== 'Navegación de Menú') {
                    tramitesCount[ev.tramite] = (tramitesCount[ev.tramite] || 0) + 1;
                }
                const textoLimpio = (ev.texto || ev.accion || '').trim();
                if (textoLimpio && !esApertura && textoLimpio.length > 2) {
                    detallesCount[textoLimpio] = (detallesCount[textoLimpio] || 0) + 1;
                }
            });

            // Hora pico
            let horaPico = '10:00 - 11:00';
            let maxEventosHora = -1;
            horasDistribucion.forEach(hd => {
                if (hd.total > maxEventosHora) {
                    maxEventosHora = hd.total;
                    horaPico = `${hd.hora}`;
                }
            });

            // Top áreas, subáreas y trámites
            const topAreas = Object.entries(areasCount)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            const topSubareas = Object.entries(subareasCount)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            const topTramites = Object.entries(tramitesCount)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            // Consultas duplicadas y más frecuentes
            const topDuplicados = Object.entries(detallesCount)
                .map(([texto, cantidad]) => ({ texto, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad)
                .slice(0, 20);

            // Top Eventos
            const topEventos = Object.entries(eventosCount)
                .map(([nombre, cantidad]) => ({ nombre, cantidad }))
                .sort((a, b) => b.cantidad - a.cantidad);

            return {
                ok: true,
                resumen: {
                    total_aperturas: totalAperturas,
                    total_consultas: totalConsultas,
                    aperturas_hoy: aperturasHoy,
                    consultas_hoy: consultasHoy,
                    total_eventos: eventos.length,
                    hora_pico: horaPico
                },
                horas: horasDistribucion,
                top_eventos: topEventos,
                top_areas: topAreas,
                top_subareas: topSubareas,
                top_tramites: topTramites,
                top_duplicados: topDuplicados,
                ultimos_eventos: eventos
            };
        } catch (err) {
            console.error('[TelemetryAlertService] Error al procesar telemetría:', err);
            return {
                ok: false,
                error: err.message,
                resumen: { total_aperturas: 0, total_consultas: 0, aperturas_hoy: 0, consultas_hoy: 0, hora_pico: '--:--' },
                horas: [],
                top_eventos: [],
                top_areas: [],
                top_subareas: [],
                top_tramites: [],
                top_duplicados: [],
                ultimos_eventos: []
            };
        }
    }

    static getRecentEvents() {
        return this.getTelemetryData();
    }

    static recordEvent(payload = {}) {
        const targetFile = TELEMETRIA_FILE || path.join(__dirname, '../../../data/telemetria.json');
        let eventos = [];
        if (fs.existsSync(targetFile)) {
            try {
                eventos = JSON.parse(fs.readFileSync(targetFile, 'utf8'));
            } catch (e) {
                eventos = [];
            }
        }
        if (!Array.isArray(eventos)) eventos = [];

        const ahora = new Date();
        const offsetPeru = -5 * 60;
        const ahoraPeru = new Date(ahora.getTime() + (ahora.getTimezoneOffset() + offsetPeru) * 60000);

        const anio = ahoraPeru.getFullYear();
        const mes = String(ahoraPeru.getMonth() + 1).padStart(2, '0');
        const dia = String(ahoraPeru.getDate()).padStart(2, '0');
        const h = String(ahoraPeru.getHours()).padStart(2, '0');
        const m = String(ahoraPeru.getMinutes()).padStart(2, '0');
        const s = String(ahoraPeru.getSeconds()).padStart(2, '0');

        const nuevoEvento = {
            id: eventos.length + 1,
            tipo: payload.tipo || 'consulta',
            accion: ValidationDomainService.maskSensitiveData(payload.accion || (payload.tipo === 'apertura' ? 'Apertura de Chatbot' : (payload.tipo === 'clic_menu' ? 'Selección de Menú' : 'Consulta Ciudadana'))),
            texto: ValidationDomainService.maskSensitiveData((payload.texto || '').slice(0, 300)),
            area: payload.area || 'General',
            subarea: payload.subarea || 'General',
            tramite: payload.tramite || 'Atención General',
            fecha: `${anio}-${mes}-${dia}`,
            hora: `${h}:${m}:${s}`,
            hora_num: parseInt(h, 10),
            minuto: `${h}:${m}`,
            minuto_num: parseInt(m, 10),
            segundo: parseInt(s, 10),
            timestamp: ahoraPeru.getTime()
        };

        eventos.unshift(nuevoEvento);
        if (eventos.length > 5000) eventos = eventos.slice(0, 5000);

        fs.writeFileSync(targetFile, JSON.stringify(eventos, null, 2), 'utf8');
        return nuevoEvento;
    }

    static getNetworkIp() {
        try {
            const interfaces = os.networkInterfaces();
            for (const name of Object.keys(interfaces)) {
                for (const iface of interfaces[name]) {
                    if (iface.family === 'IPv4' && !iface.internal) {
                        return iface.address;
                    }
                }
            }
        } catch (e) {}
        return '127.0.0.1';
    }

    static printStartupBanner(port, env, sheetId) {
        const diag = this.getSystemDiagnostics();
        const networkIp = this.getNetworkIp();
        console.log(`
======================================================================
  🏛️  GDA EcoMCLR: CENTRO DE COMANDO & MONITOREO AMBIENTAL
  📁  Arquitectura: Monorepo Three-Tier Desacoplado [Blueprint Maestro]
  👤  Autor Oficial: Ricardo Alonso Rodriguez Malaver
  📧  Contacto: admin@empresa.com
======================================================================

  ➜  Local:     http://localhost:${port}/login.html
  ➜  Dashboard: http://localhost:${port}/index.html
  ➜  Network:   http://${networkIp}:${port}/login.html

  📊  Datos:      Google Sheets (${sheetId ? sheetId.substring(0, 10) + '...' : 'Conectado'})
  🔒  Seguridad:  HMAC-SHA256 JWT • Rate Limit (15/min Login - 300/min API)
  ⚡  Caché:      Filtro de Bloom O(1) en RAM
  💻  Sistema:    ${diag.cpuCores} núcleos CPU • RAM: ${diag.memory.usedMB} MB / ${diag.memory.totalMB} MB
======================================================================
`);
    }
}

module.exports = TelemetryAlertService;
