'use strict';
const logger = require('../utils/logger');
const env = require('../config/env');

// Provider definitions with priority order and timeouts
const PROVIDERS = [
  {
    name: 'gemma',
    apiKey: process.env.NVIDIA_GEMMA_KEY,
    timeout: 5000,
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'nvidia/llama-2-70b-chat',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    }),
  },
  {
    name: 'qwen',
    apiKey: process.env.NVIDIA_QWEN_KEY,
    timeout: 5000,
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'nvidia/qwen2-7b-instruct',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    }),
  },
  {
    name: 'openai',
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 5000,
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-3.5-turbo',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    }),
  },
];

// Fallback response when all providers fail
const FALLBACK_RESPONSE = {
  text: 'Default response. Please check AI service.',
  provider: 'fallback',
  cached: false,
};

/**
 * Call AI through provider manager with automatic failover.
 * Tries providers in order, switches on timeout/error, uses fallback if all fail.
 * 
 * @param {Object} options
 * @param {string} options.userPrompt - Main user message
 * @param {string} options.systemPrompt - System message (default: default)
 * @param {boolean} options.json - Expect JSON response (default: false)
 * @param {number} options.maxTokens - Max response tokens (default: 500)
 * @returns {Promise<{text, provider, cached}>}
 */
async function callAI({ userPrompt, systemPrompt = 'You are a helpful assistant.', json = false, maxTokens = 500 }) {
  if (!userPrompt?.trim()) {
    logger.warn('[ProviderManager] Empty prompt provided');
    return FALLBACK_RESPONSE;
  }

  const availableProviders = PROVIDERS.filter(p => p.apiKey?.trim());
  if (!availableProviders.length) {
    logger.error('[ProviderManager] No API keys configured');
    return FALLBACK_RESPONSE;
  }

  let lastError = null;
  for (const provider of availableProviders) {
    try {
      const response = await _callProvider(provider, systemPrompt, userPrompt, json, maxTokens);
      logger.info(`[ProviderManager] Success with ${provider.name}`);
      return { text: response, provider: provider.name, cached: false };
    } catch (err) {
      lastError = err;
      logger.warn(`[ProviderManager] ${provider.name} failed: ${err.message}, trying next...`);
      // Continue to next provider
    }
  }

  logger.error(`[ProviderManager] All providers failed. Last error: ${lastError?.message}`);
  return FALLBACK_RESPONSE;
}

/**
 * Call single provider with timeout
 */
async function _callProvider(provider, systemPrompt, userPrompt, json, maxTokens) {
  return new Promise(async (resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`${provider.name} timeout after ${provider.timeout}ms`));
    }, provider.timeout);

    try {
      const payload = {
        model: provider.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
        top_p: 0.9,
      };

      if (json) payload.response_format = { type: 'json_object' };

      const res = await fetch(provider.endpoint, {
        method: 'POST',
        headers: provider.headers(provider.apiKey),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(`${res.status}: ${error.message || 'API error'}`);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content || '';
      if (!text) throw new Error('Empty response from provider');

      clearTimeout(timeoutId);
      resolve(json ? JSON.parse(text) : text);
    } catch (err) {
      clearTimeout(timeoutId);
      reject(err);
    }
  });
}

/**
 * Check provider health (quick test)
 */
async function healthCheck() {
  const results = {};
  for (const provider of PROVIDERS) {
    if (!provider.apiKey?.trim()) {
      results[provider.name] = { healthy: false, reason: 'No API key configured' };
      continue;
    }
    try {
      const start = Date.now();
      await _callProvider(
        provider,
        'You are a helpful assistant.',
        'Say "ok" in one word only.',
        false,
        10
      );
      results[provider.name] = { healthy: true, latencyMs: Date.now() - start };
    } catch (err) {
      results[provider.name] = { healthy: false, reason: err.message };
    }
  }
  return results;
}

module.exports = { callAI, healthCheck, FALLBACK_RESPONSE };
