/**
 * Frontend Chat Service - AI-Pravnik
 *
 * Service za upravljanje komunikacije z AI providerji.
 * Uporablja backend ChatService za dejansko komunikacijo.
 */

import { browser } from "$app/environment";
import { userStore } from "../stores/user";
import { providerStore } from "../stores/provider";
import { consultationStore } from "../stores/consultation";
import type { ProviderType } from "../../shared/types/database";
import {
  ChatService,
  type ConsultationRequest,
  type ConsultationResponse,
} from "../../backend/services/chat";
import { getDB } from "../../backend/services/db";
import type { ProviderConfiguration } from "../../shared/types/database";
import { nanoid } from "nanoid";

// ============================================
// TYPES
// ============================================

export interface ChatOptions {
  /** Override active provider */
  provider?: ProviderType;

  /** Override model */
  model?: string;

  /** System prompt override */
  systemPrompt?: string;

  /** Ali naj uporabi streaming (default: true) */
  stream?: boolean;

  /** Timeout v ms */
  timeout?: number;
}

export interface StreamingCallbacks {
  /** Klica se ob vsakem tokenu */
  onToken: (token: string) => void;

  /** Klica se ob koncu */
  onComplete: (response: string) => void;

  /** Klica se ob napaki */
  onError: (error: Error) => void;
}

// ============================================
// FRONTEND CHAT SERVICE
// ============================================

export class FrontendChatService {
  /** ChatService instanca (ustvari se iz backend services) */
  private chatService: ChatService | null = null;

  /**
   * Inicializiraj ChatService z uporabnikovimi nastavitvami
   */
  private async initChatService(): Promise<ChatService> {
    if (this.chatService) return this.chatService;

    // Pridovi nastavitve iz user store
    const settings = userStore.settings;
    const activeProvider = providerStore.active;

    // Build provider configurations
    const providerConfigs = [];

    // Glavni provider
    if (settings.api_keys[activeProvider]) {
      const config = providerStore.getConfig(activeProvider);
      providerConfigs.push({
        type: activeProvider,
        apiKey: settings.api_keys[activeProvider] ?? undefined,
        baseUrl: config.baseUrl,
        defaultModel: config.defaultModel,
      });
    }

    // Fallback providerji
    const fallbackProviders: ProviderType[] = [
      "groq",
      "ollama",
      "openrouter",
      "openai",
    ];
    for (const p of fallbackProviders) {
      if (p !== activeProvider && settings.api_keys[p]) {
        const config = providerStore.getConfig(p);
        providerConfigs.push({
          type: p,
          apiKey: settings.api_keys[p] ?? undefined,
          baseUrl: config.baseUrl,
          defaultModel: config.defaultModel,
        });
      }
    }

    // Dodaj Ollama brez API key (če je online)
    if (
      activeProvider !== "ollama" &&
      providerStore.status.ollama === "online"
    ) {
      providerConfigs.push({
        type: "ollama",
        baseUrl: "http://localhost:11434/v1",
        defaultModel: "llama3.1",
      });
    }

    // Ustvari ChatService
    this.chatService = new ChatService({
      providers: providerConfigs,
      systemPrompt: await this.buildSystemPrompt(),
    });

    return this.chatService;
  }

  /**
   * Build system prompt z uporabnikovim kontekstom
   */
  private async buildSystemPrompt(): Promise<string> {
    const country = userStore.country;
    const language = userStore.language;

    // Preveri, ali je shranjen custom prompt v nastavitvah
    try {
      const db = await getDB();
      const config = await db.providerConfigs.get(providerStore.active);
      if (config?.systemPrompt) {
        // Zamenjaj {drzava} placeholder z dejansko državo
        return config.systemPrompt.replace(
          "{drzava}",
          country === "SI"
            ? "Slovenije"
            : country === "DE"
              ? "Nemčije"
              : country === "GB"
                ? "Združenega kraljestva"
                : country === "AT"
                  ? "Avstrije"
                  : country === "HR"
                    ? "Hrvaške"
                    : country,
        );
      }
    } catch (err) {
      console.warn("[ChatService] Napaka pri branju custom prompta:", err);
    }

    // Fallback na privzeti prompt
    return `Si AI pravni svetovalec. Tvoja naloga je odgovarjati na pravna vprašanja uporabnikov na podlagi zakonodaje njihove države.

PRAVILA:
1. Vedno odgovarjaj v jeziku, ki ga uporablja uporabnik (${language}).
2. Nanašaj se na konkretne zakone in člene, kadar je mogoče.
3. Jasno povej, da si AI in da tvoji nasveti NISO nadomestilo za odvetnika.
4. Če nisi prepričan, to izrecno povej.
5. Prikaži tudi izvorne člene zakonov, če so na voljo.

Država uporabnika: ${country}
Jezik odgovora: ${language}

OPOZORILO: Ta AI svetovalec ni nadomestilo za profesionalno pravno pomoč. Za pomembne pravne zadeve se posvetujte z odvetnikom.`;
  }

  /**
   * Pridobi shranjen izbrani model za provider
   */
  private async getSelectedModel(): Promise<string | undefined> {
    try {
      const db = await getDB();
      const config = await db.providerConfigs.get(providerStore.active);
      return config?.selectedModel;
    } catch {
      return undefined;
    }
  }

  /**
   * Pošlji sporočilo (non-streaming)
   */
  async send(
    question: string,
    options: ChatOptions = {},
  ): Promise<ConsultationResponse> {
    if (!browser) {
      throw new Error("Chat je na voljo le v brskalniku");
    }

    const service = await this.initChatService();
    const selectedModel = await this.getSelectedModel();

    const request: ConsultationRequest = {
      question,
      country: userStore.country,
      language: userStore.language,
      model: options.model || selectedModel,
      stream: options.stream ?? false,
    };

    return service.chat(request);
  }

  /**
   * Pošlji sporočilo z streaming
   */
  async sendStream(
    question: string,
    callbacks: StreamingCallbacks,
    options: ChatOptions = {},
  ): Promise<void> {
    if (!browser) {
      throw new Error("Chat je na voljo le v brskalniku");
    }

    try {
      const service = await this.initChatService();
      const selectedModel = await this.getSelectedModel();

      const request: ConsultationRequest = {
        question,
        country: userStore.country,
        language: userStore.language,
        model: options.model || selectedModel,
        stream: true,
      };

      let fullResponse = "";

      // Uporabi generator za streaming
      for await (const token of service.chatStreamText(request)) {
        fullResponse += token;
        callbacks.onToken(token);
      }

      callbacks.onComplete(fullResponse);
    } catch (error) {
      callbacks.onError(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  }

  /**
   * Prost dostopni "demo" način (brez API key)
   */
  async sendDemo(
    question: string,
    callbacks: StreamingCallbacks,
  ): Promise<void> {
    // Simuliraj streaming za demo
    const demoResponse = `To je demo odgovor. Za polno funkcionalnost prosim vnesite API ključ v nastavitvah.

Vaše vprašanje: "${question}"

**Demo omejitve:**
- Brez prave AI povezave
- Placeholder odgovori

**Kako aktivirati:**
1. Pojdite na Nastavitve
2. Izberite provider: Groq (brezplačno), OpenRouter, ali Ollama (lokalno)
3. Vnesite API ključ
4. Začnite posvetovanje`;

    // Simuliraj streaming
    const delay = 20;
    for (let i = 0; i < demoResponse.length; i += 5) {
      const chunk = demoResponse.slice(i, i + 5);
      callbacks.onToken(chunk);
      await new Promise((r) => setTimeout(r, delay));
    }

    callbacks.onComplete(demoResponse);
  }

  /**
   * Ali ima uporabnik aktiviran provider?
   */
  isReady(): boolean {
    const activeProvider = providerStore.active;
    const hasKey = providerStore.hasApiKey[activeProvider];
    const isOnline = providerStore.status[activeProvider] === "online";

    // Ollama ne potrebuje API key
    if (activeProvider === "ollama") {
      return isOnline;
    }

    return hasKey && isOnline;
  }

  /**
   * Ponastavi servis (npr. ob spremembi nastavitev)
   */
  reset(): void {
    this.chatService = null;
  }
}

// ============================================
// SINGLETON EXPORT
// ============================================

export const frontendChatService = new FrontendChatService();
