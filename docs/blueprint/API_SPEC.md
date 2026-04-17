# API Specification - AI-Pravnik

**Verzija:** 1.0.0  
**Datum:** 17. April 2026

---

## 1. PREGLED

AI-Pravnik je **client-side only** aplikacija. Vsi API klici so usmerjeni proti zunanjim AI ponudnikom (OpenAI-kompatibilni).

**Pomembno:** Vse API ključe vnese uporabnik v nastavitvah. Aplikacija ne vsebuje trdo-kodiranih ključev.

---

## 2. OPENAI-COMPATIBILE API ENDPOINTI

### 2.1 Chat Completions

**Endpoint:** `POST /v1/chat/completions`

**Opis:** Generiranje odgovorov na uporabnikova vprašanja.

**Base URL (primeri):**
- OpenAI: `https://api.openai.com`
- Groq: `https://api.groq.com/openai`
- OpenRouter: `https://openrouter.ai/api/v1`

#### Request

```typescript
interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  temperature?: number;        // 0-2, default: 1
  max_tokens?: number;         // default: 4096
  top_p?: number;              // 0-1, default: 1
  frequency_penalty?: number;  // 0-2, default: 0
  presence_penalty?: number;   // 0-2, default: 0
  stream?: boolean;            // default: false
  user?: string;               // identifier for abuse monitoring
}

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}
```

#### Primer Klica

```javascript
const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userApiKey}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'llama-3.1-8b-instant',
    messages: [
      {
        role: 'system',
        content: 'Si pravni svetovalec. Odgovarjaj v slovenščini na podlagi zakonov.'
      },
      {
        role: 'user',
        content: 'Kako dolgo je odpovedni rok v Sloveniji?'
      }
    ],
    temperature: 0.7,
    max_tokens: 2000
  })
});
```

#### Response

```typescript
interface ChatCompletionResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Choice[];
  usage: Usage;
  system_fingerprint?: string;
}

interface Choice {
  index: number;
  message: Message;
  finish_reason: 'stop' | 'length' | 'content_filter' | null;
}

interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}
```

#### Streaming Response

```javascript
const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userApiKey}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'llama-3.1-8b-instant',
    messages: [...],
    stream: true
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = line.slice(6);
      if (data === '[DONE]') {
        // Stream ended
        break;
      }
      const parsed = JSON.parse(data);
      // Handle delta
    }
  }
}
```

---

### 2.2 Models List

**Endpoint:** `GET /v1/models`

**Opis:** Pridobitev seznama razpoložljivih modelov.

#### Primer Klica

```javascript
const response = await fetch('https://api.groq.com/openai/v1/models', {
  headers: {
    'Authorization': `Bearer ${userApiKey}`
  }
});

const data = await response.json();
```

#### Response

```typescript
interface ModelsResponse {
  object: 'list';
  data: Model[];
}

interface Model {
  id: string;              // npr. "llama-3.1-8b-instant"
  object: 'model';
  created: number;
  owned_by: string;        // npr. "meta-llama"
  permission?: any[];
  root?: string;
  parent?: string;
}
```

---

### 2.3 Embeddings

**Endpoint:** `POST /v1/embeddings`

**Opis:** Generiranje vektorjev za semantično iskanje.

#### Request

```typescript
interface EmbeddingRequest {
  model: string;            // npr. "text-embedding-3-small"
  input: string | string[];
  encoding_format?: 'float' | 'base64';
  dimensions?: number;      // za truncation
  user?: string;
}
```

#### Primer Klica

```javascript
const response = await fetch('https://api.openai.com/v1/embeddings', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userApiKey}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'text-embedding-3-small',
    input: 'Zakon o delovnih razmerjih'
  })
});
```

#### Response

```typescript
interface EmbeddingResponse {
  object: 'list';
  data: EmbeddingData[];
  model: string;
  usage: Usage;
}

interface EmbeddingData {
  object: 'embedding';
  index: number;
  embedding: number[];     // vector
}
```

---

## 3. LOKALNI MODEL API

### 3.1 OLLAMA API

OLlama izpostavlja OpenAI-kompatibilni endpoint na lokalnem portu.

**Base URL:** `http://localhost:11434/v1`

**Opis:** Enaka oblika kot OpenAI API, a lokalno.

#### Posebnosti

```javascript
// Lokalno ne potrebujemo API ključa
const response = await fetch('http://localhost:11434/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'llama3.1',
    messages: [...],
    temperature: 0.7
  })
});
```

#### Preverjanje razpoložljivosti

```javascript
// Seznam lokalnih modelov
const response = await fetch('http://localhost:11434/api/tags');
const { models } = await response.json();
```

---

## 4. INTERNAL API (Client-Side)

### 4.1 IndexedDB Queries

Vsi ti klici so lokalni in ne potrebujejo omrežja.

#### Zakoni

```typescript
// Pridobi zakon po ID-ju
const zakon = await db.zakoni.get(zakonId);

// Išči po zakonih
const results = await db.zakoni
  .where('drzava')
  .equals('SI')
  .and(zakon => zakon.kategorija === 'delovno pravo')
  .toArray();

// Fuzzy search
const results = await db.zakoni
  .filter(zakon => fuzzyMatch(query, zakon.naslov))
  .limit(20)
  .toArray();
```

#### Posvetovanja

```typescript
// Shrani novo posvetovanje
await db.posvetovanja.add({
  id: nanoid(),
  uporabnik_id: currentUser.id,
  naslov: 'Delovni čas',
  drzava: 'SI',
  jezik: 'sl',
  status: 'active',
  ustvarjen: new Date(),
  posodobljen: new Date()
});

// Pridobi zgodovino
const history = await db.posvetovanja
  .where('uporabnik_id')
  .equals(currentUser.id)
  .reverse()
  .sortBy('ustvarjen');
```

### 4.2 Vector Search

```typescript
// Ustvari embedding za poizvedbo
const queryEmbedding = await embedder.encode(userQuery);

// Poišči similarne zakone
const results = await vectorDb.search({
  vector: queryEmbedding,
  topK: 10,
  filter: { drzava: 'SI' }
});
```

---

## 5. API ADAPTER PATTERN

Aplikacija uporablja adapter pattern za preklop med ponudniki.

### 5.1 Interface

```typescript
// src/shared/types/api.ts
export interface AIProvider {
  name: string;
  baseUrl: string;
  requiresApiKey: boolean;
  
  chat(request: ChatRequest): Promise<ChatResponse>;
  models(): Promise<Model[]>;
  embeddings?(request: EmbeddingRequest): Promise<EmbeddingResponse>;
}
```

### 5.2 Implementacije

```typescript
// src/backend/services/providers/openai.ts
export class OpenAIProvider implements AIProvider {
  name = 'OpenAI';
  baseUrl = 'https://api.openai.com/v1';
  requiresApiKey = true;
  
  async chat(request: ChatRequest): Promise<ChatResponse> {
    // Implementacija
  }
  
  async models(): Promise<Model[]> {
    // Implementacija
  }
  
  async embeddings(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    // Implementacija
  }
}

// src/backend/services/providers/groq.ts
export class GroqProvider implements AIProvider {
  name = 'Groq';
  baseUrl = 'https://api.groq.com/openai/v1';
  requiresApiKey = true;
  
  // ... implementacija
}

// src/backend/services/providers/ollama.ts
export class OllamaProvider implements AIProvider {
  name = 'Ollama (Local)';
  baseUrl = 'http://localhost:11434/v1';
  requiresApiKey = false;
  
  // ... implementacija
}
```

### 5.3 Factory

```typescript
// src/backend/services/providers/factory.ts
export function createProvider(config: ProviderConfig): AIProvider {
  switch (config.type) {
    case 'openai':
      return new OpenAIProvider(config.apiKey);
    case 'groq':
      return new GroqProvider(config.apiKey);
    case 'ollama':
      return new OllamaProvider();
    case 'openrouter':
      return new OpenRouterProvider(config.apiKey);
    case 'together':
      return new TogetherProvider(config.apiKey);
    default:
      throw new Error(`Unknown provider: ${config.type}`);
  }
}
```

---

## 6. RATE LIMITING & ERROR HANDLING

### 6.1 Error Codes

| Koda | Opis | Dejanje |
|------|------|---------|
| `400` | Bad Request | Preveri input format |
| `401` | Unauthorized | Preveri API key |
| `403` | Forbidden | Rate limit dosežen |
| `429` | Too Many Requests | Počakaj in poskusi znova |
| `500` | Server Error | Preklopi na drug provider |
| `503` | Service Unavailable | Uporabi local model |

### 6.2 Retry Strategy

```typescript
// src/backend/services/retry.ts
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const backoffMs = options.backoffMs ?? 1000;
  const backoffMultiplier = options.backoffMultiplier ?? 2;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries - 1) throw error;
      
      // Exponential backoff
      await sleep(backoffMs * Math.pow(backoffMultiplier, attempt));
    }
  }
}
```

### 6.3 Fallback Chain

```typescript
// src/backend/services/fallback.ts
export class FallbackProvider {
  private providers: AIProvider[];
  private currentIndex = 0;
  
  constructor(providers: AIProvider[]) {
    this.providers = providers;
  }
  
  async chat(request: ChatRequest): Promise<ChatResponse> {
    for (const provider of this.providers) {
      try {
        return await withRetry(() => provider.chat(request));
      } catch (error) {
        console.warn(`Provider ${provider.name} failed, trying next...`);
        continue;
      }
    }
    
    throw new Error('All providers failed');
  }
}
```

---

## 7. CACHE STRATEGY

### 7.1 Response Cache

```typescript
// src/backend/services/cache.ts
interface CacheEntry {
  request: string;        // Hash of request
  response: ChatResponse;
  timestamp: number;
  ttl: number;            // Time to live in ms
}

export async function getCachedOrFetch(
  request: ChatRequest,
  options: CacheOptions = {}
): Promise<ChatResponse> {
  const cacheKey = hashRequest(request);
  
  // Check cache
  const cached = await db.cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.response;
  }
  
  // Fetch from provider
  const response = await provider.chat(request);
  
  // Store in cache
  await db.cache.put({
    id: cacheKey,
    request: JSON.stringify(request),
    response,
    timestamp: Date.now(),
    ttl: options.ttl ?? 3600000 // 1 hour default
  });
  
  return response;
}
```

---

## 8. BEZBEDNOST (Security)

### 8.1 API Key Storage

```typescript
// Nikoli ne shranjuj API ključev v kodo!
// Vedno uporabi varno shranjevanje

// DOBRO: Uporabi IndexedDB z enkripcijo
await db.nastavitve.put({
  key: 'api_keys',
  value: await encrypt(encryptedKey)
});

// DOBRO: Uporabi uporabnikov input
const apiKey = userEnteredKey; // iz UI input

// SLABO: Hardcoded keys
const apiKey = "sk-abc123..."; // NIKOLI!
```

### 8.2 Input Validation

```typescript
// src/backend/services/validation.ts
import { z } from 'zod';

export const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['system', 'user', 'assistant']),
    content: z.string().max(10000) // Limit message length
  })).min(1).max(50), // Reasonable conversation length
  
  temperature: z.number().min(0).max(2).optional(),
  max_tokens: z.number().int().min(1).max(16000).optional()
});

export function validateRequest(request: unknown): ChatRequest {
  return chatRequestSchema.parse(request);
}
```

### 8.3 Content Filtering

```typescript
// Prepreči zlorabo AI za nelegalne nasvete
const FORBIDDEN_KEYWORDS = [
  'kako se izogniti davkom',
  'kako utajiti',
  'kako priti do lažnega',
  // ... dodaj več
];

export function containsForbiddenContent(input: string): boolean {
  const normalized = input.toLowerCase();
  return FORBIDDEN_KEYWORDS.some(keyword => 
    normalized.includes(keyword)
  );
}
```

---

## DODATEK: PRIMER UPORABE

### Celoten tok posvetovanja

```typescript
// 1. Uporabnik vnese vprašanje
const userQuery = "Kako dolgo traja odpovedni rok v Sloveniji?";

// 2. Sistem pripravi prompt
const systemPrompt = await buildSystemPrompt({
  drzava: 'SI',
  jezik: 'sl',
  kontekst: await getRelevantLaws(userQuery)
});

// 3. Dobi provider
const provider = getProvider(); // glede na nastavitve uporabnika

// 4. Pošlje zahtevo
const response = await provider.chat({
  model: 'llama-3.1-8b-instant',
  messages: [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userQuery }
  ],
  temperature: 0.7,
  max_tokens: 2000
});

// 5. Shrani v zgodovino
await db.posvetovanja.add({
  id: nanoid(),
  vprasanje: userQuery,
  odgovor: response.choices[0].message.content,
  provider: provider.name,
  model: response.model,
  tokens: response.usage.total_tokens,
  timestamp: new Date()
});

// 6. Prikazuje odgovor UI-ju
return response.choices[0].message.content;
```

---

**Konec specifikacije**

*Verzija 1.0.0 | 17. April 2026*