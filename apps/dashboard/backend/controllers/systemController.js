/**
 * CONTROLADOR DE SISTEMA & ESTADO
 * Comando C3 — Módulo Backend
 */

const config = require('../config/env');
const dataService = require('../services/dataService');

class SystemController {
    /**
     * GET /api/health
     */
    getHealth(req, res) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
            status: 'operational',
            system: 'SIGEM — Control Presupuestal y Gestión Municipal',
            version: '2.0.0',
            uptimeSeconds: Math.floor(process.uptime()),
            dataSource: config.dataSource,
            cache: {
                enabled: config.cache.enabled,
                hasData: !!dataService.cache.data,
                recordsCached: dataService.cache.data ? dataService.cache.data.length : 0,
                lastFetched: dataService.cache.lastFetched ? new Date(dataService.cache.lastFetched).toISOString() : null
            },
            timestamp: new Date().toISOString()
        }));
    }

    /**
     * GET /api/config
     * Expone parámetros seguros de configuración para el frontend
     */
    getConfig(req, res) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
            appName: 'Comando C3',
            environment: config.nodeEnv,
            dataSource: config.dataSource,
            apiBaseUrl: '/api',
            mapCenter: [-12.0425, -77.0875],
            defaultZoom: 15
        }));
    }

    /**
     * GET /api/user/dashboard-config
     * Retorna la configuración persistente del dashboard guardada por el usuario
     */
    getUserDashboardConfig(req, res) {
        const fs = require('fs');
        const path = require('path');
        const configPath = path.join(__dirname, '../config/dashboard_layout.json');

        let savedConfig = null;
        if (fs.existsSync(configPath)) {
            try {
                savedConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            } catch (err) {
                console.warn('Error leyendo dashboard_layout.json:', err.message);
            }
        }

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({
            success: true,
            config: savedConfig
        }));
    }

    /**
     * POST /api/user/dashboard-config
     * Guarda la configuración del dashboard enviada desde el frontend
     */
    async saveUserDashboardConfig(req, res, body = {}) {
        const fs = require('fs');
        const path = require('path');
        const configPath = path.join(__dirname, '../config/dashboard_layout.json');

        try {
            const configData = body.config !== undefined ? body.config : body;
            if (configData === null) {
                if (fs.existsSync(configPath)) {
                    fs.unlinkSync(configPath);
                }
            } else {
                fs.writeFileSync(configPath, JSON.stringify(configData, null, 2), 'utf8');
            }

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                message: 'Configuración de dashboard guardada exitosamente.'
            }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                message: 'Error al persistir configuración: ' + err.message
            }));
        }
    }

    /**
     * GET /api/system/release-integrity
     * Diagnóstico en API del estado de validación criptográfica en tiempo real
     */
    getReleaseIntegrity(req, res) {
        try {
            const { verifyRelease } = require('../scripts/release/verifyRelease');
            const result = verifyRelease();
            const statusCode = result.success ? 200 : 409;
            res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(result));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: false,
                error: 'Error evaluando integridad de release: ' + err.message
            }));
        }
    }
}

module.exports = new SystemController();
