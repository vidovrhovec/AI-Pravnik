import { describe, it, expect, vi } from "vitest";
import { FallbackProvider } from "$backend/services/fallback";
import { ProviderError } from "$backend/services/providers/base";
import type { AIProvider } from "$backend/services/providers/base";
import type { ChatCompletionResponse } from "$shared/types/api";

function makeMockResponse(model: string = "test-model"): ChatCompletionResponse {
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
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  };
}

class FlakyProvider implements AIProvider {
  public name: string;
  public baseUrl: string;
  public requiresApiKey: boolean;
  public available: boolean;
  private calls = 0;

  constructor(name = "Flaky", available = true) {
    this.name = name;
    this.baseUrl = "http://flaky";
    this.requiresApiKey = false;
    this.available = available;
  }

  async chat(): Promise<ChatCompletionResponse> {
    this.calls++;
    // First call fails with a retryable 500, second call succeeds
    if (this.calls === 1) {
      throw new ProviderError("Transient error", this.name, 500, true);
    }
    return makeMockResponse(`${this.name}-model`);
  }

  async *chatStream(): AsyncGenerator<never, void, unknown> {
    throw new Error("Not implemented");
  }

  async models() {
    return { object: "list", data: [] };
  }

  async checkHealth(): Promise<boolean> {
    return this.available;
  }
}

class GoodProvider implements AIProvider {
  constructor(public name = "Good", public available = true) {}
  public baseUrl = "http://good";
  public requiresApiKey = false;

  async chat(): Promise<ChatCompletionResponse> {
    return makeMockResponse("good-model");
  }

  async *chatStream(): AsyncGenerator<never, void, unknown> {
    throw new Error("Not implemented");
  }

  async models() {
    return { object: "list", data: [] };
  }

  async checkHealth(): Promise<boolean> {
    return this.available;
  }
}

describe("Provider resilience: retry then succeed", () => {
  it("retries transient errors and does not fallback when retry succeeds", async () => {
    const flaky = new FlakyProvider("Flaky");
    const good = new GoodProvider("Good");

    const onFallback = vi.fn();
    const onSuccess = vi.fn();

    const fallback = new FallbackProvider([flaky, good], {
      retryBeforeFallback: true,
      retryOptions: { maxRetries: 2, backoffMs: 0 },
      onFallback,
      onSuccess,
    });

    const res = await fallback.chat({ model: "x", messages: [] });

    expect(res.model).toBe("Flaky-model");
    expect(onFallback).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Flaky", 1);
  });
});
