/**
 * Provider Factory
 *
 * Ustvari pravilen AIProvider glede na konfiguracijo.
 * Factory pattern omogoča enostavno dodajanje novih providerjev.
 *
 * Uporaba:
 * ```typescript
 * const provider = createProvider({ type: 'groq', apiKey: 'gsk_...' });
 * const response = await provider.chat({ ... });
 * ```
 */

import type { ProviderConfig } from "$shared/types/api";
import type { AIProvider } from "./base";
import { OpenAIProvider } from "./openai";
import { GroqProvider } from "./groq";
import { OllamaProvider } from "./ollama";
import { OpenRouterProvider } from "./openrouter";

// Podprti provider ID-ji (za easy autocomplete)
export type SupportedProvider = "openai" | "groq" | "ollama" | "openrouter";

/** Podrazred providerjev, ki potrebujejo API ključ */
const PROVIDERS_REQUIRING_KEY: ReadonlySet<string> = new Set([
  "openai",
  "groq",
  "openrouter",
]);

/**
 * Ustvari AIProvider glede na konfiguracijo
 *
 * @param config - Konfiguracija providerja (tip, API ključ, optional base URL)
 * @returns Instanca ustreznega AIProvider-ja
 * @throws Error če tip providerja ni poznan
 */
export function createProvider(config: ProviderConfig): AIProvider {
  switch (config.type) {
    case "openai":
      if (!config.apiKey) {
        throw new Error("OpenAI zahteva API ključ. Vnesite ga v nastavitvah.");
      }
      return new OpenAIProvider(config.apiKey);

    case "groq":
      if (!config.apiKey) {
        throw new Error("Groq zahteva API ključ. Vnesite ga v nastavitvah.");
      }
      return new GroqProvider(config.apiKey);

    case "ollama":
      return new OllamaProvider(config.baseUrl);

    case "openrouter":
      if (!config.apiKey) {
        throw new Error(
          "OpenRouter zahteva API ključ. Vnesite ga v nastavitvah.",
        );
      }
      return new OpenRouterProvider(config.apiKey);

    default:
      throw new Error(
        `Neznan provider: "${config.type}". Podprti: openai, groq, ollama, openrouter`,
      );
  }
}

/**
 * Ustvari več providerjev hkrati
 *
 * @param configs - Seznam konfiguracij
 * @returns Seznam ustvarjenih providerjev (preskoči tiste z napako)
 */
export function createProviders(configs: ProviderConfig[]): AIProvider[] {
  const providers: AIProvider[] = [];

  for (const config of configs) {
    try {
      const provider = createProvider(config);
      providers.push(provider);
    } catch (error) {
      console.warn(
        `[Factory] Ne morem ustvariti provider "${config.type}":`,
        error,
      );
    }
  }

  return providers;
}

/**
 * Ali provider zahteva API ključ?
 */
export function providerRequiresKey(type: SupportedProvider): boolean {
  return PROVIDERS_REQUIRING_KEY.has(type);
}

/**
 * Vrni privzete konfiguracije za vse podprte providerje
 * (brez API ključev - te mora uporabnik vnesti)
 */
export function getDefaultProviderConfigs(): ProviderConfig[] {
  return [
    { type: "groq" },
    { type: "openrouter" },
    { type: "ollama" },
    { type: "openai" },
  ];
}

/**
 * Vrni prikazno ime providerja
 */
export function getProviderDisplayName(type: SupportedProvider): string {
  const names: Record<SupportedProvider, string> = {
    openai: "OpenAI",
    groq: "Groq",
    ollama: "Ollama (Lokalni)",
    openrouter: "OpenRouter",
  };
  return names[type];
}
