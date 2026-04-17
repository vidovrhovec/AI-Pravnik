/**
 * Tests for Retry Logic
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { withRetry, withRetryDetailed } from "$backend/services/retry";
import { ProviderError } from "$backend/services/providers/base";

describe("withRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should return result on first successful attempt", async () => {
    const fn = vi.fn().mockResolvedValue("success");
    const result = await withRetry(fn, { maxRetries: 3, backoffMs: 100 });
    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledOnce();
  });

  it("should retry on retryable error", async () => {
    const retryableError = new ProviderError("Server error", "Test", 500, true);
    const fn = vi
      .fn()
      .mockRejectedValueOnce(retryableError)
      .mockResolvedValueOnce("success");

    const retryPromise = withRetry(fn, {
      maxRetries: 3,
      backoffMs: 100,
      jitter: false,
    });

    // Advance timers for backoff
    await vi.advanceTimersByTimeAsync(200);

    const result = await retryPromise;
    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("should NOT retry on non-retryable error", async () => {
    const nonRetryableError = new ProviderError(
      "Bad request",
      "Test",
      400,
      false,
    );
    const fn = vi.fn().mockRejectedValue(nonRetryableError);

    await expect(
      withRetry(fn, { maxRetries: 3, backoffMs: 100 }),
    ).rejects.toThrow("Bad request");
    expect(fn).toHaveBeenCalledOnce();
  });

  it("should exhaust all retries and throw", async () => {
    const retryableError = new ProviderError("Server error", "Test", 500, true);
    const fn = vi.fn().mockRejectedValue(retryableError);

    const retryPromise = withRetry(fn, {
      maxRetries: 2,
      backoffMs: 100,
      jitter: false,
    });

    // Advance timers for all backoff delays
    await vi.advanceTimersByTimeAsync(500);

    await expect(retryPromise).rejects.toThrow("Server error");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("should call onRetry callback", async () => {
    const retryableError = new ProviderError("Server error", "Test", 500, true);
    const onRetry = vi.fn();
    const fn = vi
      .fn()
      .mockRejectedValueOnce(retryableError)
      .mockResolvedValueOnce("success");

    const retryPromise = withRetry(fn, {
      maxRetries: 3,
      backoffMs: 100,
      jitter: false,
      onRetry,
    });

    await vi.advanceTimersByTimeAsync(200);
    await retryPromise;

    expect(onRetry).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledWith(1, retryableError, expect.any(Number));
  });

  it("should force retry even for non-retryable errors", async () => {
    const nonRetryableError = new ProviderError(
      "Bad request",
      "Test",
      400,
      false,
    );
    const fn = vi
      .fn()
      .mockRejectedValueOnce(nonRetryableError)
      .mockResolvedValueOnce("success");

    const retryPromise = withRetry(fn, {
      maxRetries: 3,
      backoffMs: 100,
      jitter: false,
      forceRetry: true,
    });

    await vi.advanceTimersByTimeAsync(200);
    const result = await retryPromise;

    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe("withRetryDetailed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should return detailed result on success", async () => {
    const fn = vi.fn().mockResolvedValue("success");
    const result = await withRetryDetailed(fn, {
      maxRetries: 3,
      backoffMs: 100,
    });

    expect(result.result).toBe("success");
    expect(result.attempts).toBe(1);
    expect(result.retried).toBe(false);
  });

  it("should report retried=true when retry was needed", async () => {
    const retryableError = new ProviderError("Server error", "Test", 500, true);
    const fn = vi
      .fn()
      .mockRejectedValueOnce(retryableError)
      .mockResolvedValueOnce("success");

    const retryPromise = withRetryDetailed(fn, {
      maxRetries: 3,
      backoffMs: 100,
      jitter: false,
    });

    await vi.advanceTimersByTimeAsync(200);
    const result = await retryPromise;

    expect(result.result).toBe("success");
    expect(result.retried).toBe(true);
    expect(result.attempts).toBe(2);
  });
});
