/**
 * Retry Logic z Exponential Backoff
 *
 * Avtomatsko ponavljanje neuspelih API klicov s postopnim
 * povečevanjem zakasnitve med poskusi.
 *
 * Strategija:
 * - Exponential backoff: 1s, 2s, 4s, 8s...
 * - Jitter: Nakjučni odmik prepreči "thundering herd"
 * - Retryable errors: 429 (rate limit), 500+ (server errors)
 * - Non-retryable: 401 (auth), 400 (bad request), 404
 */

import { ProviderError } from "./providers/base";

// ============================================
// TYPES
// ============================================

export interface RetryOptions {
  /** Maksimalno število poskusov (vključno s prvim) */
  maxRetries?: number;

  /** Začetna zakasnitev v ms */
  backoffMs?: number;

  /** Množitelj zakasnitve (2 = exponential) */
  backoffMultiplier?: number;

  /** Maksimalna zakasnitev v ms (cap) */
  maxBackoffMs?: number;

  /** Naj dodamo jitter? (prepreči istčasne retry-je) */
  jitter?: boolean;

  /** Ali naj poskusimo znova tudi pri non-retryable napakah? */
  forceRetry?: boolean;

  /** Callback pred vsakim poskusom */
  onRetry?: (attempt: number, error: Error, delayMs: number) => void;
}

export interface RetryResult<T> {
  /** Rezultat uspešnega klica */
  result: T;

  /** Število poskusov (vključno s prvim) */
  attempts: number;

  /** Ali je bilo potrebno ponavljanje? */
  retried: boolean;

  /** Skupen čas čakanja v ms (zaradi backoff) */
  totalWaitMs: number;
}

// ============================================
// DEFAULTS
// ============================================

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  backoffMs: 1000,
  backoffMultiplier: 2,
  maxBackoffMs: 30_000, // 30s cap
  jitter: true,
  forceRetry: false,
  onRetry: () => {},
};

// ============================================
// HELPERS
// ============================================

/**
 * Izračunaj zakasnitev za dani poskus z exponential backoff
 */
function calculateBackoff(
  attempt: number,
  options: Required<RetryOptions>,
): number {
  // Exponential backoff: delay * multiplier^attempt
  let delay = options.backoffMs * Math.pow(options.backoffMultiplier, attempt);

  // Uporabi maksimalno zakasnitev
  delay = Math.min(delay, options.maxBackoffMs);

  // Dodaj jitter (naključni odmik ±25%)
  if (options.jitter) {
    const jitterRange = delay * 0.25;
    delay += (Math.random() - 0.5) * 2 * jitterRange;
  }

  return Math.max(0, Math.round(delay));
}

/**
 * Ali naj poskusimo znova pri tej napaki?
 */
function isRetryableError(error: unknown, forceRetry: boolean): boolean {
  if (forceRetry) return true;

  if (error instanceof ProviderError) {
    return error.retryable;
  }

  // Network errors (timeout, CORS, itd.) - retry
  if (error instanceof TypeError && error.message.includes("fetch")) {
    return true;
  }

  // Network error
  if (error instanceof Error && error.name === "AbortError") {
    return false; // Timeout = ne retry
  }

  return false;
}

/**
 * Spi za določen čas
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Izvedi funkcijo z retry logiko in exponential backoff
 *
 * @param fn - Funkcija, ki jo želimo izvesti
 * @param options - Retry nastavitve
 * @returns Rezultat uspešnega klica + metapodatki
 *
 * @example
 * ```typescript
 * const result = await withRetry(
 *   () => provider.chat(request),
 *   { maxRetries: 3, backoffMs: 1000 }
 * );
 * ```
 */
export function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const p = (async () => {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    let lastError: Error | undefined;
    let totalWaitMs = 0;

    for (let attempt = 0; attempt < opts.maxRetries; attempt++) {
      try {
        const result = await fn();
        return result;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Ali naj poskusimo znova?
        const shouldRetry =
          attempt < opts.maxRetries - 1 &&
          isRetryableError(error, opts.forceRetry);

        if (!shouldRetry) {
          throw lastError;
        }

        // Izračunaj zakasnitev
        const delay = calculateBackoff(attempt, opts);
        totalWaitMs += delay;

        // Obvesti o ponovnem poskusu
        opts.onRetry(attempt + 1, lastError, delay);

        // Počakaj
        await sleep(delay);
      }
    }

    // Vsi poskusi so bili neuspešni
    throw lastError ?? new Error("Vsi retry poskusi so bili neuspešni");
  })();

  // Attach a catch handler immediately to avoid Node unhandled rejection warnings
  // in environments where the caller might attach handlers later (e.g., tests
  // that advance timers before awaiting). The original promise is still
  // returned so callers can await and observe rejections.
  p.catch(() => {});
  return p;
}

/**
 * Izvedi funkcijo z retry in vrni podrobne metapodatke
 */
export function withRetryDetailed<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<RetryResult<T>> {
  const p = (async () => {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    let lastError: Error | undefined;
    let totalWaitMs = 0;
    let attempts = 0;

    for (let attempt = 0; attempt < opts.maxRetries; attempt++) {
      attempts++;
      try {
        const result = await fn();
        return {
          result,
          attempts,
          retried: attempt > 0,
          totalWaitMs,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        const shouldRetry =
          attempt < opts.maxRetries - 1 &&
          isRetryableError(error, opts.forceRetry);

        if (!shouldRetry) {
          throw lastError;
        }

        const delay = calculateBackoff(attempt, opts);
        totalWaitMs += delay;
        opts.onRetry(attempt + 1, lastError, delay);
        await sleep(delay);
      }
    }

    throw lastError ?? new Error("Vsi retry poskusi so bili neuspešni");
  })();

  p.catch(() => {});
  return p;
}
