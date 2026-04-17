/**
 * Tests for Provider Factory
 */

import { describe, it, expect, vi } from "vitest";

// We test the factory logic and types, mocking the actual API calls
describe("Provider Factory", () => {
  it("should export createProvider function", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    expect(createProvider).toBeTypeOf("function");
  });

  it("should throw for unknown provider type", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    expect(() => createProvider({ type: "unknown" as never })).toThrow(
      "Neznan provider",
    );
  });

  it("should throw for OpenAI without API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    expect(() => createProvider({ type: "openai" })).toThrow("API ključ");
  });

  it("should throw for Groq without API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    expect(() => createProvider({ type: "groq" })).toThrow("API ključ");
  });

  it("should throw for OpenRouter without API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    expect(() => createProvider({ type: "openrouter" })).toThrow("API ključ");
  });

  it("should create OpenAI provider with valid API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    const provider = createProvider({ type: "openai", apiKey: "sk-test123" });
    expect(provider.name).toBe("OpenAI");
    expect(provider.requiresApiKey).toBe(true);
  });

  it("should create Groq provider with valid API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    const provider = createProvider({ type: "groq", apiKey: "gsk-test123" });
    expect(provider.name).toBe("Groq");
    expect(provider.requiresApiKey).toBe(true);
  });

  it("should create Ollama provider without API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    const provider = createProvider({ type: "ollama" });
    expect(provider.name).toBe("Ollama (Local)");
    expect(provider.requiresApiKey).toBe(false);
  });

  it("should create OpenRouter provider with valid API key", async () => {
    const { createProvider } =
      await import("$backend/services/providers/factory");
    const provider = createProvider({
      type: "openrouter",
      apiKey: "sk-or-test123",
    });
    expect(provider.name).toBe("OpenRouter");
    expect(provider.requiresApiKey).toBe(true);
  });

  it("should return provider display names", async () => {
    const { getProviderDisplayName } =
      await import("$backend/services/providers/factory");
    expect(getProviderDisplayName("groq")).toBe("Groq");
    expect(getProviderDisplayName("ollama")).toBe("Ollama (Lokalni)");
    expect(getProviderDisplayName("openai")).toBe("OpenAI");
    expect(getProviderDisplayName("openrouter")).toBe("OpenRouter");
  });

  it("should report which providers require keys", async () => {
    const { providerRequiresKey } =
      await import("$backend/services/providers/factory");
    expect(providerRequiresKey("openai")).toBe(true);
    expect(providerRequiresKey("groq")).toBe(true);
    expect(providerRequiresKey("openrouter")).toBe(true);
    expect(providerRequiresKey("ollama")).toBe(false);
  });

  it("should create multiple providers at once", async () => {
    const { createProviders } =
      await import("$backend/services/providers/factory");
    const providers = createProviders([
      { type: "groq", apiKey: "gsk-test" },
      { type: "ollama" },
    ]);
    expect(providers).toHaveLength(2);
    expect(providers[0]!.name).toBe("Groq");
    expect(providers[1]!.name).toBe("Ollama (Local)");
  });

  it("should skip invalid providers in createProviders", async () => {
    const { createProviders } =
      await import("$backend/services/providers/factory");
    const providers = createProviders([
      { type: "groq", apiKey: "gsk-test" },
      { type: "openai" }, // No API key - should be skipped
      { type: "ollama" },
    ]);
    expect(providers).toHaveLength(2);
  });

  it("should return default provider configs", async () => {
    const { getDefaultProviderConfigs } =
      await import("$backend/services/providers/factory");
    const configs = getDefaultProviderConfigs();
    expect(configs).toHaveLength(4);
    expect(configs.map((c) => c.type)).toEqual([
      "groq",
      "openrouter",
      "ollama",
      "openai",
    ]);
  });
});
