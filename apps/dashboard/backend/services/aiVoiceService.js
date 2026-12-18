/**
 * SERVICIO DE ASISTENCIA POR VOZ E INTELIGENCIA ARTIFICIAL (FACHADA MODULAR)
 * Comando C3 — Módulo Backend
 * 
 * Arquitectura modular fragmentada en backend/services/ai/:
 * - ai/config/aiConfig.js              -> Detección y configuración de OpenJarvis Local
 * - ai/providers/openJarvisProvider.js -> Conector OpenJarvis / Ollama Local LLM
 * - ai/prompts/promptBuilder.js        -> Constructor de prompts con contexto C3
 * - ai/semantic/semanticEngine.js      -> Motor semántico local y búsqueda en padrón
 * - ai/aiCoordinator.js                -> Orquestador exclusivo OpenJarvis C3
 */

const aiCoordinator = require('./ai/aiCoordinator');

module.exports = aiCoordinator;
