/**
 * Shared Types - Re-exports
 */

// API Types
export type {
  MessageRole,
  Message,
  ChatCompletionRequest,
  ChatCompletionChoice,
  UsageInfo,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ChatCompletionChunkChoice,
  ChatCompletionDelta,
  ModelInfo,
  ModelsResponse,
  EmbeddingRequest,
  EmbeddingData,
  EmbeddingResponse,
  APIError,
  APIErrorResponse,
  ProviderType,
  ProviderConfig,
  StreamCallbacks,
} from "./api";

// Database Types
export type {
  KategorijaZakona,
  ZakonStatus,
  PosvetovanjeStatus,
  TipSporocila,
  CacheTip,
  AnalyticsTip,
  SyncEntiteta,
  SyncStatus,
  Nastavitve,
  Uporabnik,
  Člen,
  Zakon,
  TokenMetadata,
  Sporočilo,
  Referenca,
  Posvetovanje,
  CacheEntry,
  SearchIndex,
  AnalyticsEvent,
  SyncMetadata,
  ZakonSearchResult,
  PosvetovanjeWithDetails,
  SearchLawsOptions,
  SaveConsultationOptions,
  CacheOptions,
  // New types
  DocumentType,
  DocumentSource,
  Document,
  ProviderConfiguration,
  PresetPrompt,
} from "./database";

// Export runtime defaults only (types are re-exported above)
export { DEFAULT_NASTAVITVE, DEFAULT_PRESET_PROMPTS } from "./database";
