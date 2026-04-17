/**
 * Provider Store - AI-Pravnik
 *
 * Upravljanje AI provider stanja (status, models, API keys).
 * Uporablja Svelte 5 runes ($state) za reaktivnost.
 */

import { browser } from "$app/environment";
import type { ProviderType } from "../../shared/types/database";
import type { ProviderConfig } from "../../shared/types/api";

// Re-export ProviderType for consumers
export type { ProviderType } from "../../shared/types/database";

// ============================================
// TYPES
// ============================================

export interface ProviderInfo {
  /** Tip providerja */
  type: ProviderType;

  /** Prikazno ime */
  name: string;

  /** Opis */
  description: string;

  /** URL do API */
  baseUrl: string;

  /** Privzeti model */
  defaultModel: string;

  /** Ali je brezplačen */
  free: boolean;

  /** Ali podpira streaming */
  streaming: boolean;

  /** Status: online, offline, error */
  status: "online" | "offline" | "error" | "unknown";

  /** Čas zadnjega status check */
  lastChecked?: Date;

  /** Error message */
  errorMessage?: string;
}

export interface ProviderState {
  /** Aktivni provider */
  active: ProviderType;

  /** Ali ima provider nastavljen API ključ */
  hasApiKey: Record<ProviderType, boolean>;

  /** Status providerjev */
  status: Record<ProviderType, ProviderInfo["status"]>;

  /** Ali se preverja status */
  isCheckingStatus: boolean;

  /** Error */
  error: string | null;
}

// ============================================
// PROVIDER CONFIGS
// ============================================

export const PROVIDER_CONFIGS: Record<ProviderType, ProviderInfo> = {
  groq: {
    type: "groq",
    name: "Groq",
    description:
      "Zelo hiter inference API z brezplačnim tierom. Podpira Llama modele.",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.1-8b-instant",
    free: true,
    streaming: true,
    status: "unknown",
  },
  openrouter: {
    type: "openrouter",
    name: "OpenRouter",
    description: "Dostop do 200+ modelov (Claude, GPT-4, Llama). Plačljivo.",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "meta-llama/llama-3.1-8b-instruct",
    free: false,
    streaming: true,
    status: "unknown",
  },
  ollama: {
    type: "ollama",
    name: "Ollama",
    description: "Lokalni AI na vašem računalniku. Brezplačen, zasebno.",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.1",
    free: true,
    streaming: true,
    status: "unknown",
  },
  openai: {
    type: "openai",
    name: "OpenAI",
    description: "Uradni OpenAI API. GPT-4, GPT-4o, GPT-3.5. Plačljivo.",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    free: false,
    streaming: true,
    status: "unknown",
  },
};

// ============================================
// INITIAL STATE
// ============================================

const createInitialState = (): ProviderState => ({
  active: "groq",
  hasApiKey: {
    groq: false,
    openrouter: false,
    ollama: true, // Ollama doesn't need API key
    openai: false,
  },
  status: {
    groq: "unknown",
    openrouter: "unknown",
    ollama: "unknown",
    openai: "unknown",
  },
  isCheckingStatus: false,
  error: null,
});

// ============================================
// PROVIDER STORE CLASS
// ============================================

class ProviderStore {
  /** Notranje stanje */
  private state = $state<ProviderState>(createInitialState());

  /** Subscriberji */
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (browser) {
      this.checkAllProvidersStatus();
    }
  }

  // ============================================
  // GETTERS
  // ============================================

  get active(): ProviderType {
    return this.state.active;
  }

  get activeConfig(): ProviderInfo {
    return PROVIDER_CONFIGS[this.state.active];
  }

  get hasApiKey(): Record<ProviderType, boolean> {
    return this.state.hasApiKey;
  }

  get status(): Record<ProviderType, ProviderInfo["status"]> {
    return this.state.status;
  }

  get isCheckingStatus(): boolean {
    return this.state.isCheckingStatus;
  }

  get error(): string | null {
    return this.state.error;
  }

  get configs(): Record<ProviderType, ProviderInfo> {
    return PROVIDER_CONFIGS;
  }

  /** Ali je aktivni provider na voljo */
  get isActiveAvailable(): boolean {
    return this.state.status[this.state.active] === "online";
  }

  // ============================================
  // PROVIDER SELECTION
  // ============================================

  /**
   * Nastavi aktivni provider
   */
  setActive(provider: ProviderType): void {
    this.state.active = provider;
    this.notifyListeners();
  }

  /**
   * Nastavi ali ima provider API ključ
   */
  setHasApiKey(provider: ProviderType, hasKey: boolean): void {
    this.state.hasApiKey[provider] = hasKey;
    this.notifyListeners();
  }

  // ============================================
  // STATUS CHECKS
  // ============================================

  /**
   * Preveri status vseh providerjev
   */
  async checkAllProvidersStatus(): Promise<void> {
    if (!browser) return;

    this.state.isCheckingStatus = true;
    this.notifyListeners();

    const providers: ProviderType[] = [
      "groq",
      "openrouter",
      "ollama",
      "openai",
    ];

    await Promise.all(providers.map((p) => this.checkProviderStatus(p)));

    this.state.isCheckingStatus = false;
    this.notifyListeners();
  }

  /**
   * Preveri status posameznega providerja
   */
  async checkProviderStatus(
    provider: ProviderType,
  ): Promise<ProviderInfo["status"]> {
    const config = PROVIDER_CONFIGS[provider];
    let status: ProviderInfo["status"] = "unknown";

    try {
      if (provider === "ollama") {
        // Ollama: preveri ali teče lokalno
        const response = await fetch("http://localhost:11434/api/tags", {
          method: "GET",
          signal: AbortSignal.timeout(3000),
        });
        status = response.ok ? "online" : "offline";
      } else {
        // Drugi: preveri z models endpoint (če ima API key)
        if (this.state.hasApiKey[provider]) {
          // Light ping - ne potrebujemo models response
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);

          try {
            const response = await fetch(`${config.baseUrl}/models`, {
              method: "HEAD",
              signal: controller.signal,
            });
            status = response.ok ? "online" : "error";
          } catch {
            status = "offline";
          } finally {
            clearTimeout(timeoutId);
          }
        } else {
          // Brez API key ne moremo preveriti
          status = "unknown";
        }
      }
    } catch (error) {
      status = "offline";
      console.warn(`[ProviderStore] ${provider} offline:`, error);
    }

    this.state.status[provider] = status;
    this.notifyListeners();

    return status;
  }

  // ============================================
  // CONFIG GETTERS
  // ============================================

  /**
   * Pridobi konfiguracijo za provider
   */
  getConfig(provider: ProviderType): ProviderInfo {
    return PROVIDER_CONFIGS[provider];
  }

  /**
   * Pridobi privzeti model za provider
   */
  getDefaultModel(provider: ProviderType): string {
    return PROVIDER_CONFIGS[provider].defaultModel;
  }

  /**
   * Pridobi base URL za provider
   */
  getBaseUrl(provider: ProviderType): string {
    return PROVIDER_CONFIGS[provider].baseUrl;
  }

  /**
   * Ali provider potrebuje API ključ?
   */
  requiresApiKey(provider: ProviderType): boolean {
    return provider !== "ollama";
  }

  // ============================================
  // FALLBACK LOGIC
  // ============================================

  /**
   * Pridobi naslednjega razpoložljivega providerja (fallback)
   */
  getNextAvailableProvider(): ProviderType | null {
    const providers: ProviderType[] = [
      "groq",
      "openrouter",
      "ollama",
      "openai",
    ];

    for (const p of providers) {
      if (p !== this.state.active && this.state.status[p] === "online") {
        if (!this.requiresApiKey(p) || this.state.hasApiKey[p]) {
          return p;
        }
      }
    }

    return null;
  }

  /**
   * Pridobi razpoložljive providerje
   */
  getAvailableProviders(): ProviderType[] {
    const providers: ProviderType[] = [
      "groq",
      "openrouter",
      "ollama",
      "openai",
    ];

    return providers.filter((p) => {
      const isOnline = this.state.status[p] === "online";
      const hasKey = !this.requiresApiKey(p) || this.state.hasApiKey[p];
      return isOnline && hasKey;
    });
  }

  // ============================================
  // SUBSCRIPTION
  // ============================================

  /**
   * Subscribiraj na spremembe
   */
  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Obvesti subscriberje
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }

  /**
   * Reset store
   */
  reset(): void {
    this.state = createInitialState();
    this.notifyListeners();
  }
}

// ============================================
// SINGLETON EXPORT
// ============================================

export const providerStore = new ProviderStore();
