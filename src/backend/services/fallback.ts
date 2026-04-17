/**
 * Fallback Chain
 *
 * Ko primarni provider odpove, avtomatsko preklopi na naslednjega.
 * Omogoča visoko razpoložljivost tudi, kadar posamezni providerji odpovejo.
 *
 * Privzeta veriga: Groq → OpenRouter → Ollama (local)
 * - Groq: najhitrejši, brezplačen
 * - OpenRouter: rezerva z veliko izbiro modelov
 * - Ollama: zadnja možnost, vedno na voljo (lokalno)
 *
 * Uporaba:
 * ```typescript
 * const fallback = new FallbackProvider([groq, openrouter, ollama]);
 * const response = await fallback.chat(request); // Samo preklopi, če provider odpove
 * ```
 */

import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ModelsResponse,
  EmbeddingRequest,
  EmbeddingResponse,
} from "$shared/types/api";
import type { AIProvider, ProviderError } from "./providers/base";
import { withRetry } from "./retry";

// ============================================
// TYPES
// ============================================

export interface FallbackOptions {
  /** Ali naj uporabi retry pred preklopom na naslednjega providerja? */
  retryBeforeFallback?: boolean;

  /** Retry nastavitve (če je retryBeforeFallback true) */
  retryOptions?: {
    maxRetries?: number;
    backoffMs?: number;
  };

  /** Callback ob preklopu na naslednjega providerja */
  onFallback?: (
    failedProvider: string,
    error: Error,
    nextProvider: string,
  ) => void;

  /** Callback ob uspešnem klicu */
  onSuccess?: (providerName: string, attempts: number) => void;

  /** Callback, ko vsi providerji odpovejo */
  onAllFailed?: (errors: FallbackError[]) => void;
}

export interface FallbackError {
  provider: string;
  error: Error;
}

export class AllProvidersFailedError extends Error {
  constructor(
    message: string,
    public readonly errors: FallbackError[],
  ) {
    super(message);
    this.name = "AllProvidersFailedError";
  }
}

// ============================================
// DEFAULTS
// ============================================

const DEFAULT_OPTIONS: Required<FallbackOptions> = {
  retryBeforeFallback: true,
  retryOptions: {
    maxRetries: 2,
    backoffMs: 1000,
  },
  onFallback: () => {},
  onSuccess: () => {},
  onAllFailed: () => {},
};

// ============================================
// FALLBACK PROVIDER
// ============================================

/**
 * FallbackProvider omogoča verigiščenje več providerjev.
 *
 * Če prvi provider odpove, poskusi naslednjega, itd.
 * Vrne rezultat prvega uspešnega providerja.
 */
export class FallbackProvider implements AIProvider {
  private providers: AIProvider[];
  private options: Required<FallbackOptions>;

  constructor(providers: AIProvider[], options: FallbackOptions = {}) {
    if (providers.length === 0) {
      throw new Error("FallbackProvider potrebuje vsaj enega providerja");
    }

    this.providers = providers;
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  // ============================================
  // AIProvider INTERFACE
  // ============================================

  get name(): string {
    return `Fallback(${this.providers.map((p) => p.name).join(" → ")})`;
  }

  get baseUrl(): string {
    return this.activeProvider.baseUrl;
  }

  get requiresApiKey(): boolean {
    return this.activeProvider.requiresApiKey;
  }

  get available(): boolean {
    return this.providers.some((p) => p.available);
  }

  /**
   * Trenutno aktivni provider (prvi, ki je na voljo)
   */
  get activeProvider(): AIProvider {
    const available = this.providers.find((p) => p.available);
    if (!available) {
      // Vrni prvega, tudi če ni na voljo (bo vrgel napako)
      return this.providers[0]!;
    }
    return available;
  }

  /**
   * Seznam vseh providerjev
   */
  get allProviders(): readonly AIProvider[] {
    return this.providers;
  }

  // ============================================
  // CHAT (Non-streaming)
  // ============================================

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    return this.executeWithFallback(
      (provider) => provider.chat(request),
      "chat",
    );
  }

  // ============================================
  // CHAT STREAM (Streaming)
  // ============================================

  async *chatStream(
    request: ChatCompletionRequest,
  ): AsyncGenerator<ChatCompletionChunk, void, unknown> {
    const errors: FallbackError[] = [];

    for (let i = 0; i < this.providers.length; i++) {
      const provider = this.providers[i]!;

      if (!provider.available) continue;

      try {
        // Za streaming ne moremo uporabiti retry zaradi generatorja
        const generator = provider.chatStream(request);

        // Poizkusimo prvi chunk - če ne uspe, preklopimo
        let firstChunk: ChatCompletionChunk | undefined;
        try {
          const result = await generator.next();
          if (!result.done && result.value) {
            firstChunk = result.value;
          }
        } catch (streamError) {
          const error =
            streamError instanceof Error
              ? streamError
              : new Error(String(streamError));
          errors.push({ provider: provider.name, error });
          this.options.onFallback(
            provider.name,
            error,
            this.getNextProviderName(i),
          );
          continue;
        }

        // Prvi chunk je uspešen - yield-aj ga in nadaljuj
        if (firstChunk) {
          yield firstChunk;
        }

        // Nadaljuj z ostalimi chunk-i
        for await (const chunk of generator) {
          yield chunk;
        }

        this.options.onSuccess(provider.name, 1);
        return;
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        errors.push({ provider: provider.name, error: err });

        if (i < this.providers.length - 1) {
          this.options.onFallback(
            provider.name,
            err,
            this.getNextProviderName(i),
          );
        }
      }
    }

    this.options.onAllFailed(errors);
    throw new AllProvidersFailedError(
      `Vsi providerji so odpovedali: ${errors.map((e) => `${e.provider}: ${e.error.message}`).join("; ")}`,
      errors,
    );
  }

  // ============================================
  // MODELS
  // ============================================

  async models(): Promise<ModelsResponse> {
    // Models seznam pridobimo od prvega razpoložljivega providerja
    // (ni smiselno fallback-ati, ker ima vsak provider drugačne modele)
    return this.activeProvider.models();
  }

  // ============================================
  // EMBEDDINGS
  // ============================================

  async embeddings(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    return this.executeWithFallback((provider) => {
      if (!provider.embeddings) {
        throw new Error(`Provider "${provider.name}" ne podpira embeddings`);
      }
      return provider.embeddings(request);
    }, "embeddings");
  }

  // ============================================
  // HEALTH CHECK
  // ============================================

  async checkHealth(): Promise<boolean> {
    // Vsaj en provider mora biti na voljo
    const results = await Promise.allSettled(
      this.providers.map((p) => p.checkHealth()),
    );

    return results.some((r) => r.status === "fulfilled" && r.value === true);
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  /**
   * Izvedi funkcijo z fallback logiko
   */
  private async executeWithFallback<T>(
    fn: (provider: AIProvider) => Promise<T>,
    context: string,
  ): Promise<T> {
    const errors: FallbackError[] = [];

    for (let i = 0; i < this.providers.length; i++) {
      const provider = this.providers[i]!;

      if (!provider.available) continue;

      try {
        let result: T;

        if (this.options.retryBeforeFallback) {
          // Poskusi z retry preden preklopiš
          result = await withRetry(() => fn(provider), {
            maxRetries: this.options.retryOptions.maxRetries,
            backoffMs: this.options.retryOptions.backoffMs,
          });
        } else {
          result = await fn(provider);
        }

        this.options.onSuccess(provider.name, i + 1);
        return result;
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        errors.push({ provider: provider.name, error: err });

        if (i < this.providers.length - 1) {
          this.options.onFallback(
            provider.name,
            err,
            this.getNextProviderName(i),
          );
        }
      }
    }

    this.options.onAllFailed(errors);
    throw new AllProvidersFailedError(
      `Vsi providerji so odpovedali pri ${context}: ${errors.map((e) => `${e.provider}: ${e.error.message}`).join("; ")}`,
      errors,
    );
  }

  /**
   * Vrne ime naslednjega providerja v verigi
   */
  private getNextProviderName(currentIndex: number): string {
    const next = this.providers[currentIndex + 1];
    return next ? next.name : "none";
  }

  /**
   * Dodaj provider v verigo
   */
  addProvider(provider: AIProvider, position?: number): void {
    if (position !== undefined) {
      this.providers.splice(position, 0, provider);
    } else {
      this.providers.push(provider);
    }
  }

  /**
   * Odstrani provider iz verige
   */
  removeProvider(providerName: string): boolean {
    const index = this.providers.findIndex((p) => p.name === providerName);
    if (index !== -1) {
      this.providers.splice(index, 1);
      return true;
    }
    return false;
  }
}
