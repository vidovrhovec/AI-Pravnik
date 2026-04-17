/**
 * Groq Provider
 *
 * Implementacija AIProvider za Groq API (brezplačna raven).
 * Base URL: https://api.groq.com/openai/v1
 *
 * Podpira:
 * - Chat completions (streaming + non-streaming) - ZELO HITRO
 * - Models listing
 * - Brez embeddings (uporabi OpenAI ali lokalno)
 *
 * Posebnosti:
 * - Brezplačna raven: 14M tokenov/mesec
 * - Rate limit: 30 req/min (free tier)
 * - Zelo hitra inferenca (LPU hardware)
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
} from "$shared/types/api";
import { BaseAIProvider, ProviderError } from "./base";

export class GroqProvider extends BaseAIProvider {
  readonly name = "Groq";
  readonly baseUrl = "https://api.groq.com/openai/v1";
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
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      // Posebna obdelava za rate limiting
      if (response.status === 429) {
        throw new ProviderError(
          "Groq rate limit dosežen (30 req/min). Poskusite znova čez nekaj sekund ali preklopite na drug provider.",
          this.name,
          429,
          true,
          "RATE_LIMITED",
        );
      }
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
      signal: AbortSignal.timeout(120_000),
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new ProviderError(
          "Groq rate limit dosežen (streaming). Poskusite znova ali preklopite na drug provider.",
          this.name,
          429,
          true,
          "RATE_LIMITED",
        );
      }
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
            console.warn(`[Groq] Napačen chunk format: ${data}`);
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
  // HEALTH CHECK
  // ============================================

  async checkHealth(): Promise<boolean> {
    try {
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
