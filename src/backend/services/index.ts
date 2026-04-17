/**
 * Shared Exports
 *
 * Centralni izvoz vseh backend storitev.
 */

// Provider Factory
export {
  createProvider,
  createProviders,
  getDefaultProviderConfigs,
  getProviderDisplayName,
  providerRequiresKey,
  type SupportedProvider,
} from "./providers/factory";

// Provider Implementations
export { OpenAIProvider } from "./providers/openai";
export { GroqProvider } from "./providers/groq";
export { OllamaProvider } from "./providers/ollama";
export { OpenRouterProvider } from "./providers/openrouter";

// Base Types & Errors
export {
  BaseAIProvider,
  ProviderError,
  type AIProvider,
} from "./providers/base";

// Retry Logic
export {
  withRetry,
  withRetryDetailed,
  type RetryOptions,
  type RetryResult,
} from "./retry";

// Fallback Chain
export {
  FallbackProvider,
  AllProvidersFailedError,
  type FallbackOptions,
  type FallbackError,
} from "./fallback";

// Chat Service
export {
  ChatService,
  type ChatServiceConfig,
  type ConsultationRequest,
  type ConsultationResponse,
} from "./chat";
