/**
 * COORDINADOR EXCLUSIVO DE OPENJARVIS C3
 * Comando C3 — Módulo Backend
 * 
 * Gestiona única y exclusivamente el asistente OpenJarvis para el Dashboard:
 * 1. OpenJarvis Local (LLM con Ollama / OpenJarvis Server)
 * 2. Motor C3 de Respaldo Local (responde sobre el padrón si Jarvis aún no se ha encendido)
 */

const aiConfig = require('./config/aiConfig');
const openJarvisProvider = require('./providers/openJarvisProvider');
const semanticEngine = require('./semantic/semanticEngine');

class AiCoordinator {
    /**
     * Consulta el estado de OpenJarvis
     */
    async getConfigStatus() {
        return await aiConfig.getConfigStatus();
    }

    /**
     * Guarda configuración de OpenJarvis
     */
    async saveApiKey(provider, key) {
        return await aiConfig.saveApiKey(provider, key);
    }

    /**
     * Procesa la consulta por voz del usuario exclusivamente con OpenJarvis
     */
    async processQuery({ prompt, context = {} }) {
        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
            return {
                success: false,
                reply: 'No he podido percibir tu mensaje. Por favor repite la consulta.',
                action: { type: 'none' }
            };
        }

        const query = prompt.trim();
        const status = await aiConfig.getConfigStatus();

        // 1. SI OPENJARVIS ESTÁ EN LÍNEA EN LA COMPUTADORA:
        if (status.openjarvis.isOnline) {
            try {
                return await openJarvisProvider.processQuery(query, context);
            } catch (jarvisError) {
                // Silencioso en consola: fallback limpio al motor local del C3
            }
        }

        // 2. RESPALDO LOCAL EXCLUSIVO DEL DASHBOARD C3 (Sin Google Gemini ni APIs en la nube)
        const fallback = semanticEngine.process(query, context);
        if (!status.openjarvis.isOnline) {
            fallback.provider = 'openjarvis_c3_local';
            fallback.hint = 'Inicia OpenJarvis en tu PC con: jarvis gui para razonamiento LLM libre.';
        }
        return fallback;
    }
}

module.exports = new AiCoordinator();
