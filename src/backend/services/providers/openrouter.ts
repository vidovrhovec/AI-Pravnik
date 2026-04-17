/**
 * OpenRouter Provider
 *
 * Implementacija AIProvider za OpenRouter API.
 * Base URL: https://openrouter.ai/api/v1
 *
 * Podpira:
 * - Chat completions (streaming + non-streaming)
 * - Models listing (velika izbira modelov)
 * - Brezplačni modeli na voljo
 *
 * Posebnosti:
 * - Agregator modelov (OpenAI, Anthropic, Meta, itd.)
 * - $1 brezplačnega kredita ob registraciji
 * - Nekateri modeli so brezplačni
 * - Dodatni headers: HTTP-Referer, X-Title
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
} from "$shared/types/api";
import { BaseAIProvider, ProviderError } from "./base";

export class OpenRouterProvider extends BaseAIProvider {
  readonly name = "OpenRouter";
  readonly baseUrl = "https://openrouter.ai/api/v1";
  readonly requiresApiKey = true;

  // OpenRouter priporoča te headers za tracking
  private readonly extraHeaders: Record<string, string> = {
    "HTTP-Referer": "https://ai-pravnik.app",
    "X-Title": "AI-Pravnik - Virtualni pravni svetovalec",
  };

  constructor(apiKey: string) {
    super(apiKey);
  }

  // ============================================
  // HELPERS
  // ============================================

  protected buildHeaders(): Record<string, string> {
    const headers = super.buildHeaders();
    return { ...headers, ...this.extraHeaders };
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
      signal: AbortSignal.timeout(90_000),
    });

    if (!response.ok) {
      if (response.status === 402) {
        throw new ProviderError(
          "OpenRouter: Zmanjkalo kredita. Napolnite kredit ali preklopite na drug provider.",
          this.name,
          402,
          false,
          "INSUFFICIENT_CREDITS",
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
            console.warn(`[OpenRouter] Napačen chunk format: ${data}`);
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
