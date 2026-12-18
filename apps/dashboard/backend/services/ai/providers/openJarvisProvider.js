/**
 * CONECTOR LOCAL PARA OPENJARVIS / OLLAMA LLM
 * Comando C3 — Módulo Backend
 * 
 * Permite ejecutar modelos de lenguaje locales (Llama 3, Qwen, DeepSeek)
 * mediante el framework OpenJarvis de forma 100% privada, gratuita y offline.
 */

const HttpHelper = require('../utils/httpHelper');
const PromptBuilder = require('../prompts/promptBuilder');
const aiConfig = require('../config/aiConfig');

class OpenJarvisProvider {
    /**
     * Procesa la consulta utilizando el servidor local de OpenJarvis
     */
    static async processQuery(prompt, context = {}) {
        const { url, model } = aiConfig.getOpenJarvisSettings();
        const systemPrompt = PromptBuilder.buildSystemPrompt(context);

        // 1. Intentar primero con la API estándar de chat de OpenJarvis / Ollama (/api/chat)
        try {
            const ollamaPayload = {
                model: model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: prompt }
                ],
                format: 'json',
                stream: false,
                options: {
                    temperature: 0.35,
                    num_predict: 400
                }
            };

            const response = await HttpHelper.postJson(`${url}/api/chat`, ollamaPayload, {}, 18000);
            if (response?.message?.content) {
                const parsed = HttpHelper.cleanAndParseJson(response.message.content);
                return {
                    success: true,
                    reply: parsed.reply || response.message.content,
                    action: parsed.action || { type: 'none' },
                    provider: `openjarvis-local (${model})`,
                    local: true
                };
            }
        } catch (ollamaErr) {
            // 2. Si /api/chat no responde, intentar con el endpoint OpenAI-compatible (/v1/chat/completions)
            try {
                const openaiCompatPayload = {
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: prompt }
                    ],
                    response_format: { type: 'json_object' },
                    temperature: 0.35,
                    max_tokens: 400
                };

                const compatResponse = await HttpHelper.postJson(`${url}/v1/chat/completions`, openaiCompatPayload, {}, 18000);
                if (compatResponse?.choices?.[0]?.message?.content) {
                    const rawText = compatResponse.choices[0].message.content;
                    const parsed = HttpHelper.cleanAndParseJson(rawText);
                    return {
                        success: true,
                        reply: parsed.reply || rawText,
                        action: parsed.action || { type: 'none' },
                        provider: `openjarvis-v1 (${model})`,
                        local: true
                    };
                }
            } catch (compatErr) {
                throw new Error(`OpenJarvis local inaccesible en ${url} (${compatErr.message})`);
            }
        }

        throw new Error('Respuesta vacía del servidor OpenJarvis local.');
    }
}

module.exports = OpenJarvisProvider;
