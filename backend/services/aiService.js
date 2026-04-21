const OpenAI = require('openai');
const env = require('../config/env');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.clients = [];

    if (env.ai.nvidiaMinimaxKey) {
      this.clients.push({
        name: 'minimax',
        client: new OpenAI({ apiKey: env.ai.nvidiaMinimaxKey, baseURL: 'https://integrate.api.nvidia.com/v1' }),
        model: 'minimaxai/minimax-m2.5',
        max_tokens: 8192,
        temperature: 0.3,
      });
    }

    if (env.ai.nvidiaKey) {
      this.clients.push({
        name: 'nvidia-qwen',
        client: new OpenAI({ apiKey: env.ai.nvidiaKey, baseURL: 'https://integrate.api.nvidia.com/v1' }),
        model: 'qwen/qwen3-14b',
        max_tokens: 8192,
        temperature: 0.3,
      });
      // Secondary NVIDIA model
      this.clients.push({
        name: 'nvidia-llama',
        client: new OpenAI({ apiKey: env.ai.nvidiaKey, baseURL: 'https://integrate.api.nvidia.com/v1' }),
        model: 'meta/llama-3.1-70b-instruct',
        max_tokens: 4096,
        temperature: 0.3,
      });
    }

    if (this.clients.length === 0) {
      logger.warn('No AI providers configured. AI features will use fallback data.');
    } else {
      logger.info(`AI providers configured: ${this.clients.map(c => c.name).join(', ')}`);
    }
  }

  _cleanJson(raw) {
    if (typeof raw !== 'string') return raw;
    return raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  async generate({ systemPrompt, userPrompt, json = true, timeoutMs = 20000 }) {
    if (this.clients.length === 0) return null;

    for (const provider of this.clients) {
      try {
        const reqPromise = provider.client.chat.completions.create({
          model: provider.model,
          temperature: provider.temperature,
          max_tokens: provider.max_tokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: json ? { type: 'json_object' } : undefined,
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs)
        );

        const response = await Promise.race([reqPromise, timeoutPromise]);
        const content = response.choices?.[0]?.message?.content;
        if (!content) throw new Error('Empty response from provider');

        if (json) {
          return JSON.parse(this._cleanJson(content));
        }
        return content;
      } catch (err) {
        logger.warn(`AI provider ${provider.name} failed: ${err.message}`);
      }
    }

    return null; // all providers failed → caller uses fallback
  }
}

module.exports = new AIService();
