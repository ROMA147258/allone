/**
 * GESTOR DE CONFIGURACIÓN Y ESTADO DE OPENJARVIS C3
 * Comando C3 — Módulo Backend
 */

const fs = require('fs');
const path = require('path');
const HttpHelper = require('../utils/httpHelper');

class AiConfig {
    constructor() {
        this.envPath = path.resolve(__dirname, '../../../.env');
        this.cachedOpenJarvisStatus = null;
        this.lastOpenJarvisCheck = 0;
    }

    _readEnvKey(varName) {
        if (fs.existsSync(this.envPath)) {
            try {
                const content = fs.readFileSync(this.envPath, 'utf8');
                const match = content.match(new RegExp(`^${varName}=(.*)$`, 'm'));
                if (match) {
                    const val = match[1].trim().replace(/^["']|["']$/g, '');
                    if (val.length > 0) return val;
                    return '';
                }
            } catch {}
        }
        if (process.env[varName] && process.env[varName].trim().length > 0) {
            return process.env[varName].trim();
        }
        return '';
    }

    /**
     * Parámetros de OpenJarvis
     */
    getOpenJarvisSettings() {
        const enabled = this._readEnvKey('OPENJARVIS_ENABLED') !== 'false';
        const url = this._readEnvKey('OPENJARVIS_URL') || 'http://127.0.0.1:11434';
        const model = this._readEnvKey('OPENJARVIS_MODEL') || 'llama3.2';
        return { enabled, url, model };
    }

    /**
     * Comprueba si el servidor local de OpenJarvis u Ollama está encendido
     */
    async isOpenJarvisOnline() {
        const { enabled, url } = this.getOpenJarvisSettings();
        if (!enabled) return false;

        const now = Date.now();
        if (now - this.lastOpenJarvisCheck < 8000 && this.cachedOpenJarvisStatus !== null) {
            return this.cachedOpenJarvisStatus;
        }

        try {
            await HttpHelper.getJson(`${url}/api/tags`, 1000);
            this.cachedOpenJarvisStatus = true;
            this.lastOpenJarvisCheck = now;
            return true;
        } catch {
            try {
                await HttpHelper.getJson(`${url}/v1/models`, 1000);
                this.cachedOpenJarvisStatus = true;
                this.lastOpenJarvisCheck = now;
                return true;
            } catch {
                this.cachedOpenJarvisStatus = false;
                this.lastOpenJarvisCheck = now;
                return false;
            }
        }
    }

    /**
     * Reporte de estado exclusivo para OpenJarvis
     */
    async getConfigStatus() {
        const jarvisSettings = this.getOpenJarvisSettings();
        const openJarvisOnline = await this.isOpenJarvisOnline();

        return {
            openjarvis: {
                enabled: jarvisSettings.enabled,
                url: jarvisSettings.url,
                model: jarvisSettings.model,
                isOnline: openJarvisOnline
            },
            activeProvider: openJarvisOnline ? 'openjarvis' : 'jarvis_offline_c3'
        };
    }

    /**
     * Guarda configuración de OpenJarvis de forma persistente
     */
    async saveApiKey(provider, key) {
        if (!key || typeof key !== 'string') {
            throw new Error('El valor no puede estar vacío.');
        }

        const cleanKey = key.trim();
        let envVarName = 'OPENJARVIS_MODEL';
        if (provider === 'openjarvis_url' || provider === 'url') envVarName = 'OPENJARVIS_URL';
        else if (provider === 'openjarvis_model' || provider === 'model') envVarName = 'OPENJARVIS_MODEL';

        process.env[envVarName] = cleanKey;

        try {
            let envContent = '';
            if (fs.existsSync(this.envPath)) {
                envContent = fs.readFileSync(this.envPath, 'utf8');
            }

            const regex = new RegExp(`^${envVarName}=.*$`, 'm');
            if (regex.test(envContent)) {
                envContent = envContent.replace(regex, `${envVarName}=${cleanKey}`);
            } else {
                envContent += `\n${envVarName}=${cleanKey}\n`;
            }

            fs.writeFileSync(this.envPath, envContent, 'utf8');
            return { success: true, provider, envVar: envVarName };
        } catch (err) {
            console.error('[AiConfig] Error guardando variable en .env:', err);
            return { success: true, provider, persisted: false };
        }
    }
}

module.exports = new AiConfig();
