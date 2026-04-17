/**
 * Model List Service - AI-Pravnik
 *
 * Fetcha seznam modelov od različnih AI ponudnikov.
 * Podpira OpenAI-kompatibilne API-je.
 *
 * @version 1.0.0
 */

import type {
  ProviderType,
  ModelInfo,
  ModelsResponse,
} from "../../shared/types/api";

// ============================================
// TYPES
// ============================================

/**
 * Konfiguracija za fetch modelov
 */
export interface FetchModelsConfig {
  provider: ProviderType;
  endpoint: string;
  apiKey?: string;
}

/**
 * Model z dodatnimi podatki
 */
export interface ExtendedModelInfo extends ModelInfo {
  /** Ali je model brezplačen */
  isFree?: boolean;

  /** Kontekst okno (tokeni) */
  contextWindow?: number;

  /** Tip modela */
  type?: "chat" | "embedding" | "image";

  /** Prikazno ime */
  displayName?: string;
}

/**
 * Napaka pri pridobivanju modelov
 */
export class ModelsFetchError extends Error {
  constructor(
    message: string,
    public readonly provider: ProviderType,
    public readonly cause?: unknown,
  ) {
    super(`Napaka pri pridobivanju modelov (${provider}): ${message}`);
    this.name = "ModelsFetchError";
  }
}

// ============================================
// DEFAULT MODELS (fallback)
// ============================================

/**
 * Privzeti modeli za posameznega ponudnika
 * Uporabimo, ko API ni na voljo
 */
const DEFAULT_MODELS: Record<ProviderType, ExtendedModelInfo[]> = {
  groq: [
    {
      id: "llama-3.1-8b-instant",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.1 8B Instant",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "llama-3.1-70b-versatile",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.1 70B Versatile",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "llama-3.2-1b-preview",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.2 1B Preview",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "llama-3.2-3b-preview",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.2 3B Preview",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "mixtral-8x7b-32768",
      object: "model",
      created: Date.now(),
      owned_by: "mistralai",
      displayName: "Mixtral 8x7B",
      isFree: true,
      contextWindow: 32768,
      type: "chat",
    },
    {
      id: "gemma2-9b-it",
      object: "model",
      created: Date.now(),
      owned_by: "google",
      displayName: "Gemma 2 9B IT",
      isFree: true,
      contextWindow: 8192,
      type: "chat",
    },
  ],
  openrouter: [
    {
      id: "meta-llama/llama-3.1-8b-instruct",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.1 8B Instruct",
      isFree: false,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "meta-llama/llama-3.1-70b-instruct",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.1 70B Instruct",
      isFree: false,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "anthropic/claude-3.5-sonnet",
      object: "model",
      created: Date.now(),
      owned_by: "anthropic",
      displayName: "Claude 3.5 Sonnet",
      isFree: false,
      contextWindow: 200000,
      type: "chat",
    },
    {
      id: "openai/gpt-4o",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-4o",
      isFree: false,
      contextWindow: 128000,
      type: "chat",
    },
    {
      id: "openai/gpt-4o-mini",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-4o Mini",
      isFree: false,
      contextWindow: 128000,
      type: "chat",
    },
  ],
  ollama: [
    {
      id: "llama3.1",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.1",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "llama3.2",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Llama 3.2",
      isFree: true,
      contextWindow: 131072,
      type: "chat",
    },
    {
      id: "mistral",
      object: "model",
      created: Date.now(),
      owned_by: "mistralai",
      displayName: "Mistral",
      isFree: true,
      contextWindow: 32768,
      type: "chat",
    },
    {
      id: "codellama",
      object: "model",
      created: Date.now(),
      owned_by: "meta-llama",
      displayName: "Code Llama",
      isFree: true,
      contextWindow: 16384,
      type: "chat",
    },
    {
      id: "gemma2",
      object: "model",
      created: Date.now(),
      owned_by: "google",
      displayName: "Gemma 2",
      isFree: true,
      contextWindow: 8192,
      type: "chat",
    },
  ],
  openai: [
    {
      id: "gpt-4o",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-4o",
      isFree: false,
      contextWindow: 128000,
      type: "chat",
    },
    {
      id: "gpt-4o-mini",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-4o Mini",
      isFree: false,
      contextWindow: 128000,
      type: "chat",
    },
    {
      id: "gpt-4-turbo",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-4 Turbo",
      isFree: false,
      contextWindow: 128000,
      type: "chat",
    },
    {
      id: "gpt-3.5-turbo",
      object: "model",
      created: Date.now(),
      owned_by: "openai",
      displayName: "GPT-3.5 Turbo",
      isFree: false,
      contextWindow: 16384,
      type: "chat",
    },
  ],
};

// ============================================
// FETCH FUNCTIONS
// ============================================

/**
 * Fetcha seznam modelov od API-ja
 */
export async function fetchModels(
  config: FetchModelsConfig,
): Promise<ExtendedModelInfo[]> {
  const { provider, endpoint, apiKey } = config;

  // Ollama ima drugačen endpoint
  if (provider === "ollama") {
    return fetchOllamaModels(endpoint);
  }

  // Preveri API key
  if (!apiKey && provider !== "ollama") {
    console.warn(`[${provider}] Manjka API key, uporabljam privzete modele`);
    return DEFAULT_MODELS[provider] || [];
  }

  try {
    const response = await fetch(`${endpoint}/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000), // 10s timeout
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API odgovoril s statusom ${response.status}: ${error}`);
    }

    const data: ModelsResponse = await response.json();

    // Pretvori v ExtendedModelInfo
    return data.data.map((model) => ({
      ...model,
      displayName: model.id,
      type: model.id.includes("embed") ? "embedding" : "chat",
    }));
  } catch (error) {
    console.error(`[${provider}] Napaka pri pridobivanju modelov:`, error);

    // Vrni privzete model kot fallback
    return DEFAULT_MODELS[provider] || [];
  }
}

/**
 * Fetcha Ollama modele (drugačen API format)
 */
async function fetchOllamaModels(
  endpoint: string,
): Promise<ExtendedModelInfo[]> {
  try {
    // Ollama API endpoint
    const ollamaEndpoint = endpoint.replace("/v1", "");
    const response = await fetch(`${ollamaEndpoint}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error(`Ollama odgovoril s statusom ${response.status}`);
    }

    const data = await response.json();

    // Ollama format: { models: [{ name, size, ... }] }
    return data.models.map((model: { name: string; size?: number }) => ({
      id: model.name,
      object: "model" as const,
      created: Date.now(),
      owned_by: "ollama",
      displayName: model.name,
      isFree: true,
      contextWindow: 8192, // Privzeto
      type: "chat" as const,
      size: model.size,
    }));
  } catch (error) {
    console.error("[Ollama] Napaka pri pridobivanju modelov:", error);
    return DEFAULT_MODELS.ollama;
  }
}

/**
 * Preveri ali je API na voljo in vrne modele
 */
export async function testAndFetchModels(
  config: FetchModelsConfig,
): Promise<{ success: boolean; models: ExtendedModelInfo[]; error?: string }> {
  // Perform a light health-check fetch first so we can capture network errors
  const healthUrl =
    config.provider === "ollama"
      ? config.endpoint.replace("/v1", "") + "/api/tags"
      : `${config.endpoint}/models`;

  try {
    const healthResponse = await fetch(healthUrl, {
      method: "GET",
      headers: config.apiKey
        ? { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" }
        : undefined,
      signal: AbortSignal.timeout(10000),
    });

    if (!healthResponse.ok) {
      throw new Error(`API odgovoril s statusom ${healthResponse.status}`);
    }

    // If health check passed, try to reuse the response body instead of making
    // a second network request. This avoids double-fetch in test scenarios where
    // the mock only provides one response.
    if (config.provider === "ollama") {
      const data = await healthResponse.json();
      const models = data?.models
        ? data.models.map((model: { name: string; size?: number }) => ({
            id: model.name,
            object: "model" as const,
            created: Date.now(),
            owned_by: "ollama",
            displayName: model.name,
            isFree: true,
            contextWindow: 8192,
            type: "chat" as const,
            size: model.size,
          }))
        : [];

      if (!models || models.length === 0) {
        return { success: false, models: DEFAULT_MODELS.ollama, error: "Ni najdenih modelov" };
      }

      return { success: true, models };
    }

    // For OpenAI-compatible endpoints reuse the health response body as the model list
    const data: ModelsResponse = await healthResponse.json();
    const models = data?.data
      ? data.data.map((model) => ({
          ...model,
          displayName: model.id,
          type: model.id.includes("embed") ? "embedding" : "chat",
        }))
      : [];

    if (!models || models.length === 0) {
      return {
        success: false,
        models: DEFAULT_MODELS[config.provider] || [],
        error: "Ni najdenih modelov",
      };
    }

    return {
      success: true,
      models,
    };
  } catch (error) {
    return {
      success: false,
      models: DEFAULT_MODELS[config.provider] || [],
      error: error instanceof Error ? error.message : "Neznana napaka",
    };
  }
}

/**
 * Pridobi privzete modele za provider
 */
export function getDefaultModels(provider: ProviderType): ExtendedModelInfo[] {
  return DEFAULT_MODELS[provider] || [];
}

/**
 * Pridobi privzeti model za provider
 */
export function getDefaultModel(provider: ProviderType): string {
  const models = DEFAULT_MODELS[provider];
  return models?.[0]?.id || "unknown";
}
