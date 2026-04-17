/**
 * OpenAI Provider
 *
 * Implementacija AIProvider za OpenAI API.
 * Base URL: https://api.openai.com/v1
 *
 * Podpira:
 * - Chat completions (streaming + non-streaming)
 * - Models listing
 * - Embeddings
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
  EmbeddingRequest,
  EmbeddingResponse,
} from "$shared/types/api";
import { BaseAIProvider, ProviderError } from "./base";

export class OpenAIProvider extends BaseAIProvider {
  readonly name = "OpenAI";
  readonly baseUrl = "https://api.openai.com/v1";
  readonly requiresApiKey = true;

  constructor(apiKey: string) {
    super(apiKey);
  }

  // ============================================
  // CHAT (Non-streaming)
  // ============================================

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const url = this.buildUrl("/chat/completions");
    const body = { ...request, stream: false };

    const response = await fetch(url, {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000), // 60s timeout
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
      signal: AbortSignal.timeout(120_000), // 120s timeout za streaming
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

        // Obdelaj vse celotne vrstice, zadnjo (morda nepopolno) pusti v bufferju
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed === "") continue;
          if (!trimmed.startsWith("data: ")) continue;

          const data = trimmed.slice(6); // Odstrani "data: " prefix
          if (data === "[DONE]") return;

          try {
            const chunk: ChatCompletionChunk = JSON.parse(data);
            yield chunk;
          } catch (parseError) {
            // Napačen format chunk-a, preskočimo
            console.warn(`[OpenAI] Napačen chunk format: ${data}`);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  // ============================================
  // MODELS
  // ============================================

  async models(): Promise<ModelsResponse> {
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
  // EMBEDDINGS
  // ============================================

  async embeddings(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    const url = this.buildUrl("/embeddings");

    const response = await fetch(url, {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      await this.handleHttpError(response, "embeddings");
    }

    return response.json() as Promise<EmbeddingResponse>;
  }

  // ============================================
  // HEALTH CHECK
  // ============================================

  async checkHealth(): Promise<boolean> {
    try {
      // OpenAI nima health endpointa, zato preverimo models
      const response = await fetch(this.buildUrl("/models"), {
        method: "GET",
        headers: this.buildHeaders(),
        signal: AbortSignal.timeout(5000),
      });
      this._available = response.ok;
      return this._available;
    } catch {
      this._available = false;
      return false;
    }
  }
}
