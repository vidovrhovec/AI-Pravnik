/**
 * Ollama Provider (Local)
 *
 * Implementacija AIProvider za Ollama - lokalni AI modeli.
 * Base URL: http://localhost:11434/v1
 *
 * Podpira:
 * - Chat completions (streaming + non-streaming)
 * - OpenAI-compatible API (od verzije 0.1.28+)
 * - Brez API ključa
 * - Neomejena uporaba (lokalno)
 *
 * Posebnosti:
 * - Brezplačno in neomejeno
 * - Popolna zasebnost (podatki ne zapustijo naprave)
 * - Počasneje kot cloud (odvisno od hardware)
 * - Lahko deluje brez internetne povezave
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
} from "$shared/types/api";
import { BaseAIProvider, ProviderError } from "./base";

/** Ollama-unique model info (local /api/tags endpoint) */
interface OllamaLocalModel {
  name: string;
  model: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    parent_model_id: string;
    format: string;
    family: string;
    families: string[] | null;
    parameter_size: string;
    quantization_level: string;
  };
}

interface OllamaTagsResponse {
  models: OllamaLocalModel[];
}

export class OllamaProvider extends BaseAIProvider {
  readonly name = "Ollama (Local)";
  readonly baseUrl = "http://localhost:11434/v1";
  readonly requiresApiKey = false;

  constructor(baseUrl?: string) {
    super();
    if (baseUrl) {
      // Omogoči custom base URL (npr. oddaljen Ollama strežnik)
      this._baseUrl = baseUrl.endsWith("/v1") ? baseUrl : `${baseUrl}/v1`;
    }
  }

  // Uporabimo private field za custom base URL
  private _baseUrl: string = "http://localhost:11434/v1";

  get baseUrl(): string {
    return this._baseUrl;
  }

  // ============================================
  // CHAT (Non-streaming)
  // ============================================

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const url = this.buildUrl("/chat/completions");
    const body = { ...request, stream: false };

    const response = await fetch(url, {
      method: "POST",
      headers: this.buildHeaders(), // Brez Authorization headerja
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(300_000), // 5 min timeout (lokalni modeli so počasni)
    });

    if (!response.ok) {
      await this.handleHttpError(response, "chat");
    }

    return response.json() as Promise<ChatCompletionResponse>;
  }

  // ============================================
  // CHAT STREAM (Streaming)
  // ============================================

  async *chatStream(
    request: ChatCompletionRequest,
  ): AsyncGenerator<ChatCompletionChunk, void, unknown> {
    const url = this.buildUrl("/chat/completions");
    const body = { ...request, stream: true };

    const response = await fetch(url, {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(600_000), // 10 min timeout za dolge odgovore
    });

    if (!response.ok) {
      await this.handleHttpError(response, "chatStream");
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new ProviderError("Response body ni na voljo", this.name, 0, true);
    }

    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed === "" || !trimmed.startsWith("data: ")) continue;

          const data = trimmed.slice(6);
          if (data === "[DONE]") return;

          try {
            const chunk: ChatCompletionChunk = JSON.parse(data);
            yield chunk;
          } catch {
            console.warn(`[Ollama] Napačen chunk format: ${data}`);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  // ============================================
  // MODELS (uporabi /api/tags za lokalne modele)
  // ============================================

  async models(): Promise<ModelsResponse> {
    // Ollama ima dva endpointa:
    // 1. /v1/models - OpenAI-compat (lahko vrne prazen seznam v starejših verzijah)
    // 2. /api/tags - Ollama-native (vedno dela)

    // Najprej poskusi native endpoint
    try {
      const tagsUrl = this.baseUrl.replace("/v1", "/api/tags");
      const response = await fetch(tagsUrl, {
        method: "GET",
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const data: OllamaTagsResponse = await response.json();
        return {
          object: "list",
          data: data.models.map((model, index) => ({
            id: model.name,
            object: "model" as const,
            created: new Date(model.modified_at).getTime() / 1000,
            owned_by: "local",
          })),
        };
      }
    } catch {
      // Fallback na OpenAI-compat endpoint
    }

    // Fallback: OpenAI-compat /v1/models
    const url = this.buildUrl("/models");
    const response = await fetch(url, {
      method: "GET",
      headers: this.buildHeaders(),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      await this.handleHttpError(response, "models");
    }

    return response.json() as Promise<ModelsResponse>;
  }

  // ============================================
  // HEALTH CHECK (preveri, ali Ollama teče)
  // ============================================

  async checkHealth(): Promise<boolean> {
    try {
      // Check cache first (short TTL)
      const { getCache, setCache } = await import("../services/cache");
      const cacheKey = `health:ollama:${this.baseUrl}`;
      const cached = getCache<boolean>(cacheKey);
      if (typeof cached === "boolean") {
        this._available = cached;
        return cached;
      }

      const tagsUrl = this.baseUrl.replace("/v1", "/api/tags");
      const response = await fetch(tagsUrl, {
        method: "GET",
        signal: AbortSignal.timeout(3000), // Kratki timeout za lokalni
      });
      this._available = response.ok;
      // Cache result for 5 seconds
      setCache(cacheKey, this._available, 5000);
      return this._available;
    } catch {
      this._available = false;
      return false;
    }
  }
}
