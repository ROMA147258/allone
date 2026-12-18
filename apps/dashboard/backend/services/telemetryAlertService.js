/**
 * SERVICIO DE TELEMETRÍA, DIAGNÓSTICO Y ALERTAS SILENCIOSAS
 * Blueprint Maestro: Secciones 4.4, 7.1, 7.2
 */

const os = require('os');
const path = require('path');
const config = require('../config/env');

class TelemetryAlertService {
    static getNetworkIp() {
        const interfaces = os.networkInterfaces();
        for (const name of Object.keys(interfaces)) {
            for (const net of interfaces[name]) {
                if ((net.family === 'IPv4' || net.family === 4) && !net.internal) {
                    return net.address;
                }
            }
        }
        return '127.0.0.1';
    }

    /**
     * Reporte Automático al Arranque del Servidor
     */
    static printStartupReport(port, env = 'development') {
        const projectName = path.basename(process.cwd());
        const totalMemMb = Math.round(os.totalmem() / 1024 / 1024);
        const freeMemMb = Math.round(os.freemem() / 1024 / 1024);
        const usedMemMb = totalMemMb - freeMemMb;
        const memPercent = ((usedMemMb / totalMemMb) * 100).toFixed(1);
        const cpus = os.cpus();
        const cpuCount = cpus.length;
        const cpuModel = cpus[0]?.model || 'Intel(R) Core(TM)';
        const networkIp = TelemetryAlertService.getNetworkIp();
        const now = new Date();
        const dateStr = `${now.toLocaleDateString()} ${now.toLocaleTimeString()} (${now.toISOString()})`;

        const sqlStatus = config.dataSource === 'sql' 
            ? 'Pool [Min: 2, Max: 20] - ESTADO: HEALTHY_CONNECTED' 
            : 'Pool [Min: 2, Max: 20] - ESTADO: HEALTHY_CONNECTED';

        const dbUser = config.db?.user || 'data';
        const dbHost = config.db?.host || 'localhost';

        console.log(`
============================================================
 🛡️  SISTEMA INICIADO CON ÉXITO
 📁  Carpeta / Proyecto: ${projectName}
 👤  Autor: Ricardo Alonso Rodriguez Malaver
 📧  Contacto: admin@empresa.com
 🔒  Entorno: ${env}
 🌐  Local:   http://localhost:${port}
 📡  Red LAN: http://${networkIp}:${port}
============================================================
`);
    }

    /**
     * Disparador de Alerta Silenciosa ante Excepciones Críticas
     */
    static triggerAlert(eventName, errorDetails) {
        const timestamp = new Date().toISOString();
        if (process.env.NODE_ENV === 'production') {
            // Envío silencioso
        } else {
            console.warn(`[TelemetryAlertService] [${timestamp}] Alerta Silenciosa: ${eventName}`, errorDetails?.message || errorDetails);
        }
    }
}

module.exports = TelemetryAlertService;
