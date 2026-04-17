/**
 * API Types - OpenAI-Compatible Types
 *
 * Vsi tipi so skladni z OpenAI API standardom.
 * Podprti providerji: OpenAI, Groq, OpenRouter, Ollama
 */

// ============================================
// MESSAGE TYPES
// ============================================

export type MessageRole = "system" | "user" | "assistant";

export interface Message {
  role: MessageRole;
  content: string;
  name?: string;
}

// ============================================
// CHAT COMPLETION TYPES
// ============================================

export interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  temperature?: number; // 0-2, default: 1
  max_tokens?: number; // default: 4096
  top_p?: number; // 0-1, default: 1
  frequency_penalty?: number; // 0-2, default: 0
  presence_penalty?: number; // 0-2, default: 0
  stream?: boolean; // default: false
  user?: string; // identifier for abuse monitoring
  stop?: string | string[]; // stop sequences
}

export interface ChatCompletionChoice {
  index: number;
  message: Message;
  finish_reason: "stop" | "length" | "content_filter" | null;
}

export interface UsageInfo {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ChatCompletionResponse {
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  choices: ChatCompletionChoice[];
  usage: UsageInfo;
  system_fingerprint?: string;
}

// ============================================
// STREAMING TYPES
// ============================================

export interface ChatCompletionChunk {
  id: string;
  object: "chat.completion.chunk";
  created: number;
  model: string;
  system_fingerprint?: string;
  choices: ChatCompletionChunkChoice[];
}

export interface ChatCompletionChunkChoice {
  index: number;
  delta: ChatCompletionDelta;
  finish_reason: "stop" | "length" | "content_filter" | null;
}

export interface ChatCompletionDelta {
  role?: MessageRole;
  content?: string;
}

// ============================================
// MODEL TYPES
// ============================================

export interface ModelInfo {
  id: string; // npr. "llama-3.1-8b-instant"
  object: "model";
  created: number;
  owned_by: string; // npr. "meta-llama"
  permission?: unknown[];
  root?: string;
  parent?: string;
}

export interface ModelsResponse {
  object: "list";
  data: ModelInfo[];
}

// ============================================
// EMBEDDING TYPES
// ============================================

export interface EmbeddingRequest {
  model: string; // npr. "text-embedding-3-small"
  input: string | string[];
  encoding_format?: "float" | "base64";
  dimensions?: number; // za truncation
  user?: string;
}

export interface EmbeddingData {
  object: "embedding";
  index: number;
  embedding: number[]; // vector
}

export interface EmbeddingResponse {
  object: "list";
  data: EmbeddingData[];
  model: string;
  usage: UsageInfo;
}

// ============================================
// ERROR TYPES
// ============================================

export interface APIError {
  message: string;
  type: string;
  code?: string;
  param?: string;
}

export interface APIErrorResponse {
  error: APIError;
}

// ============================================
// PROVIDER TYPES
// ============================================

export type ProviderType = "openai" | "groq" | "ollama" | "openrouter";

export interface ProviderConfig {
  type: ProviderType;
  apiKey?: string;
  baseUrl?: string;
  defaultModel?: string;
}

// ============================================
// UTILITY TYPES
// ============================================

export type AsyncGeneratorFunction<T> = () => AsyncGenerator<T, void, unknown>;

export interface StreamCallbacks {
  onToken?: (token: string) => void;
  onComplete?: (fullResponse: string) => void;
  onError?: (error: Error) => void;
}
