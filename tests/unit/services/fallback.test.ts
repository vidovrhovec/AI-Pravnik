/**
 * Tests for Fallback Chain
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  FallbackProvider,
  AllProvidersFailedError,
} from "$backend/services/fallback";
import { ProviderError } from "$backend/services/providers/base";
import type { AIProvider } from "$backend/services/providers/base";
import type { ChatCompletionResponse, ModelsResponse } from "$shared/types/api";

// ============================================
// MOCK PROVIDER
// ============================================

class MockProvider implements AIProvider {
  constructor(
    public readonly name: string,
    public readonly baseUrl: string,
    public readonly requiresApiKey: boolean,
    public readonly available: boolean,
    private chatResponse?: ChatCompletionResponse,
    private shouldFail?: Error,
  ) {}

  async chat(): Promise<ChatCompletionResponse> {
    if (this.shouldFail) throw this.shouldFail;
    if (!this.chatResponse) throw new Error("No mock response");
    return this.chatResponse;
  }

  async *chatStream(): AsyncGenerator<never, void, unknown> {
    if (this.shouldFail) throw this.shouldFail;
    yield {} as never;
  }

  async models(): Promise<ModelsResponse> {
    return { object: "list", data: [] };
  }

  async checkHealth(): Promise<boolean> {
    return this.available;
  }
}

// ============================================
// TEST HELPERS
// ============================================

function makeMockResponse(
  model: string = "test-model",
): ChatCompletionResponse {
  return {
    id: "test-id",
    object: "chat.completion",
    created: Date.now(),
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: "Test response" },
        finish_reason: "stop",
      },
    ],
    usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
  };
}

// ============================================
// TESTS
// ============================================

describe("FallbackProvider", () => {
  it("should throw if no providers given", () => {
    expect(() => new FallbackProvider([])).toThrow("vsaj enega providerja");
  });

  it("should return first available provider result", async () => {
    const provider1 = new MockProvider(
      "P1",
      "http://p1",
      false,
      true,
      makeMockResponse("model-1"),
    );
    const fallback = new FallbackProvider([provider1]);

    const result = await fallback.chat({ model: "test", messages: [] });
    expect(result.model).toBe("model-1");
  });

  it("should fallback to next provider on failure", async () => {
    const provider1 = new MockProvider(
      "P1",
      "http://p1",
      false,
      true,
      undefined,
      new ProviderError("Rate limited", "P1", 429, true),
    );
    const provider2 = new MockProvider(
      "P2",
      "http://p2",
      false,
      true,
      makeMockResponse("model-2"),
    );

    const onFallback = vi.fn();
    const fallback = new FallbackProvider([provider1, provider2], {
      retryBeforeFallback: false,
      onFallback,
    });

    const result = await fallback.chat({ model: "test", messages: [] });
    expect(result.model).toBe("model-2");
    expect(onFallback).toHaveBeenCalled();
  });

  it("should skip unavailable providers", async () => {
    const provider1 = new MockProvider("P1", "http://p1", false, false);
    const provider2 = new MockProvider(
      "P2",
      "http://p2",
      false,
      true,
      makeMockResponse(),
    );

    const fallback = new FallbackProvider([provider1, provider2], {
      retryBeforeFallback: false,
    });
    const result = await fallback.chat({ model: "test", messages: [] });
    expect(result.model).toBe("test-model");
  });

  it("should throw AllProvidersFailedError when all fail", async () => {
    const provider1 = new MockProvider(
      "P1",
      "http://p1",
      false,
      true,
      undefined,
      new ProviderError("Error 1", "P1", 500, true),
    );
    const provider2 = new MockProvider(
      "P2",
      "http://p2",
      false,
      true,
      undefined,
      new ProviderError("Error 2", "P2", 500, true),
    );

    const fallback = new FallbackProvider([provider1, provider2], {
      retryBeforeFallback: false,
    });

    await expect(
      fallback.chat({ model: "test", messages: [] }),
    ).rejects.toThrow();
  });

  it("should report availability correctly", () => {
    const provider1 = new MockProvider("P1", "http://p1", true, false);
    const provider2 = new MockProvider("P2", "http://p2", false, true);

    const fallback = new FallbackProvider([provider1, provider2]);
    expect(fallback.available).toBe(true);
    expect(fallback.activeProvider.name).toBe("P2");
  });

  it("should build correct name from provider chain", () => {
    const provider1 = new MockProvider("Groq", "http://groq", true, true);
    const provider2 = new MockProvider("Ollama", "http://ollama", false, true);

    const fallback = new FallbackProvider([provider1, provider2]);
    expect(fallback.name).toBe("Fallback(Groq → Ollama)");
  });

  it("should add and remove providers", () => {
    const provider1 = new MockProvider("P1", "http://p1", false, true);
    const provider2 = new MockProvider("P2", "http://p2", false, true);

    const fallback = new FallbackProvider([provider1]);

    fallback.addProvider(provider2);
    expect(fallback.allProviders).toHaveLength(2);

    fallback.removeProvider("P2");
    expect(fallback.allProviders).toHaveLength(1);
  });

  it("should call onAllFailed callback", async () => {
    const onAllFailed = vi.fn();
    const provider1 = new MockProvider(
      "P1",
      "http://p1",
      false,
      true,
      undefined,
      new ProviderError("Failed", "P1", 500, true),
    );

    const fallback = new FallbackProvider([provider1], {
      retryBeforeFallback: false,
      onAllFailed,
    });

    try {
      await fallback.chat({ model: "test", messages: [] });
    } catch {
      // Expected
    }

    expect(onAllFailed).toHaveBeenCalled();
  });
});
