/**
 * Tests for Provider Error class
 */

import { describe, it, expect } from "vitest";
import { ProviderError } from "$backend/services/providers/base";

describe("ProviderError", () => {
  it("should create error with correct properties", () => {
    const error = new ProviderError(
      "Test error",
      "Groq",
      429,
      true,
      "RATE_LIMITED",
    );

    expect(error.message).toBe("Test error");
    expect(error.provider).toBe("Groq");
    expect(error.statusCode).toBe(429);
    expect(error.retryable).toBe(true);
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.name).toBe("ProviderError");
    expect(error).toBeInstanceOf(Error);
  });

  describe("shouldRetry", () => {
    it("should return true for retryable 5xx errors", () => {
      const error = new ProviderError("Server error", "OpenAI", 500, true);
      expect(error.shouldRetry).toBe(true);
    });

    it("should return false for non-retryable errors", () => {
      const error = new ProviderError("Bad request", "OpenAI", 400, false);
      expect(error.shouldRetry).toBe(false);
    });

    it("should return false when no status code", () => {
      const error = new ProviderError(
        "Unknown error",
        "OpenAI",
        undefined,
        true,
      );
      expect(error.shouldRetry).toBe(false);
    });
  });

  describe("shouldFallback", () => {
    it("should fallback on 429 rate limit", () => {
      const error = new ProviderError(
        "Rate limited",
        "Groq",
        429,
        true,
        "RATE_LIMITED",
      );
      expect(error.shouldFallback).toBe(true);
    });

    it("should fallback on 500 server error", () => {
      const error = new ProviderError("Server error", "OpenAI", 500, true);
      expect(error.shouldFallback).toBe(true);
    });

    it("should fallback on 401 unauthorized", () => {
      const error = new ProviderError("Unauthorized", "OpenAI", 401, false);
      expect(error.shouldFallback).toBe(true);
    });

    it("should fallback on 403 forbidden", () => {
      const error = new ProviderError("Forbidden", "OpenAI", 403, false);
      expect(error.shouldFallback).toBe(true);
    });

    it("should NOT fallback on 400 bad request", () => {
      const error = new ProviderError("Bad request", "OpenAI", 400, false);
      expect(error.shouldFallback).toBe(false);
    });

    it("should fallback when no status code", () => {
      const error = new ProviderError(
        "Network error",
        "OpenAI",
        undefined,
        true,
      );
      expect(error.shouldFallback).toBe(true);
    });
  });
});
