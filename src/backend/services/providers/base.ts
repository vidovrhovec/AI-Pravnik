/**
 * AIProvider - Base Interface
 *
 * Vsi AI providerji morajo implementirati ta interface.
 * Sledi OpenAI-compatible API standardu.
 *
 * Podprte operacije:
 * - chat(): Non-streaming chat completion
 * - chatStream(): Streaming chat completion (AsyncGenerator)
 * - models(): Seznam razpoložljivih modelov
 * - embeddings(): Generiranje vektorjev (optional)
 * - checkHealth(): Preverjanje razpoložljivosti
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
  EmbeddingRequest,
  EmbeddingResponse,
} from "$shared/types/api";

// ============================================
// PROVIDER ERROR
// ============================================

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
    public readonly statusCode?: number,
    public readonly retryable: boolean = false,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }

  /**
   * Ali naj poskusimo znova s tem providerjem?
   */
  get shouldRetry(): boolean {
    return (
      this.retryable && this.statusCode !== undefined && this.statusCode >= 500
    );
  }

  /**
   * Ali naj preklopimo na naslednjega providerja?
   */
  get shouldFallback(): boolean {
    if (!this.statusCode) return true;
    // 429 (rate limit), 500+ (server errors) - fallback
    // 401/403 (auth errors) - fallback (key may be wrong)
    return (
      this.statusCode === 429 ||
      this.statusCode >= 500 ||
      this.statusCode === 401 ||
      this.statusCode === 403
    );
  }
}

// ============================================
// PROVIDER INTERFACE
// ============================================

export interface AIProvider {
  /** Ime ponudnika (npr. "OpenAI", "Groq") */
  readonly name: string;

  /** Base URL za API klice */
  readonly baseUrl: string;

  /** Ali ponudnik zahteva API ključ? */
  readonly requiresApiKey: boolean;

  /** Ali je ponudnik trenutno na voljo? */
  readonly available: boolean;

  /**
   * Chat completion - non-streaming
   *
   * @throws ProviderError pri napaki
   */
  chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;

  /**
   * Chat completion - streaming
   * Vrne AsyncGenerator, ki producira chunk-e.
   *
   * @throws ProviderError pri napaki
   */
  chatStream(
    request: ChatCompletionRequest,
  ): AsyncGenerator<ChatCompletionChunk, void, unknown>;

  /**
   * Seznam razpoložljivih modelov
   *
   * @throws ProviderError pri napaki
   */
  models(): Promise<ModelsResponse>;

  /**
   * Generiranje embedding vektorjev (optional)
   *
   * @throws ProviderError če ponudnik ne podpira embeddings
   */
  embeddings?(request: EmbeddingRequest): Promise<EmbeddingResponse>;

  /**
   * Preveri, ali je ponudnik dosegljiv
   */
  checkHealth(): Promise<boolean>;
}

// ============================================
// ABSTRACT BASE CLASS
// ============================================

export abstract class BaseAIProvider implements AIProvider {
  abstract readonly name: string;
  abstract readonly baseUrl: string;
  abstract readonly requiresApiKey: boolean;

  protected apiKey: string | undefined;
  protected _available: boolean = true;

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
  }

  get available(): boolean {
    // Če provider zahteva API key in ga nima, ni na voljo
    if (this.requiresApiKey && !this.apiKey) return false;
    return this._available;
  }

  abstract chat(
    request: ChatCompletionRequest,
  ): Promise<ChatCompletionResponse>;
  abstract chatStream(
    request: ChatCompletionRequest,
  ): AsyncGenerator<ChatCompletionChunk, void, unknown>;
  abstract models(): Promise<ModelsResponse>;

  /**
   * Privzeta implementacija embeddings - vrze napako, če ni podprto
   */
  async embeddings(_request: EmbeddingRequest): Promise<EmbeddingResponse> {
    throw new ProviderError(
      `Provider "${this.name}" ne podpira embeddings`,
      this.name,
      400,
      false,
      "EMBEDDINGS_NOT_SUPPORTED",
    );
  }

  /**
   * Privzeta implementacija health checka
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "GET",
        signal: AbortSignal.timeout(5000), // 5s timeout
      });
      this._available = response.ok;
      return this._available;
    } catch {
      this._available = false;
      return false;
    }
  }

  // ============================================
  // ZAŠČITENE METODE (helpers za podrazrede)
  // ============================================

  /**
   * Pripravi HTTP headers za API klic
   */
  protected buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this.requiresApiKey && this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    return headers;
  }

  /**
   * Pripravi URL za endpoint
   */
  protected buildUrl(endpoint: string): string {
    const base = this.baseUrl.endsWith("/")
      ? this.baseUrl.slice(0, -1)
      : this.baseUrl;
    return `${base}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  }

  /**
   * Obdela HTTP napako in vrže ProviderError
   */
  protected async handleHttpError(
    response: Response,
    context: string,
  ): Promise<never> {
    let errorBody: string;
    try {
      errorBody = await response.text();
    } catch {
      errorBody = "Neznana napaka";
    }

    const isRetryable = response.status === 429 || response.status >= 500;

    throw new ProviderError(
      `${this.name} napaka pri ${context}: ${response.status} - ${errorBody}`,
      this.name,
      response.status,
      isRetryable,
      response.status === 429 ? "RATE_LIMITED" : `HTTP_${response.status}`,
    );
  }
}
