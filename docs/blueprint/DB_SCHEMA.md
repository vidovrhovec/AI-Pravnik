# Database Schema - AI-Pravnik

**Verzija:** 1.0.0  
**Datum:** 17. April 2026  
**Status:** Blueprint

---

## 1. PREGLED

AI-Pravnik uporablja **IndexedDB** kot primarno podatkovno bazo (client-side). Vsi podatki so shranjeni lokalno na napravi uporabnika.

### 1.1 Zakaj IndexedDB?

| Lastnost | IndexedDB | localStorage | SQLite |
|----------|-----------|--------------|--------|
| Kapaciteta | ~500MB+ | ~5-10MB | Neomejena (server) |
| Strukturirani podatki | ✅ | ❌ | ✅ |
| Indeksi | ✅ | ❌ | ✅ |
| Transakcije | ✅ | ❌ | ✅ |
| Browser support | ✅ | ✅ | ❌ (ne v browser) |
| Service Worker | ✅ | ❌ | ❌ |
| Asinhrono | ✅ | ❌ | ✅ |

### 1.2 Library: Dexie.js

Dexie.js je wrapper okoli IndexedDB, ki ponuja:
- Enostaven API z obljubami (Promises)
- Avtomatska migracija sheme
- Syncable API (za optional cloud sync)
- TypeScript podpora

---

## 2. SCHEMA DEFINITION

### 2.1 Main Database

```typescript
// src/shared/types/database.ts
import Dexie, { Table } from 'dexie';

// ============================================
// ENTITETE
// ============================================

export interface Uporabnik {
  id?: string;              // Auto-increment (Dexie special)
  uuid: string;             // UUID for sync
  drzava: string;           // ISO 3166-1 alpha-2 (npr. 'SI')
  jezik: string;            // ISO 639-1 (npr. 'sl')
  ime?: string;             // Optional display name
  nastavitve: Nastavitve;
  ustvarjen: Date;
  zadnji_dostop: Date;
  aktiviran: boolean;       // Did user accept terms?
}

export interface Nastavitve {
  privzeti_provider: ProviderType;
  api_keys: Record<ProviderType, string | null>; // Encrypted
  preferenc_jezik: 'auto' | string;
  temna_tema: boolean;
  glasovni_vnos: boolean;
  obvestila: boolean;
  cache_zakonov: boolean;   // Should we cache laws locally?
  debug_mode: boolean;
}

export type ProviderType = 
  | 'openai'
  | 'groq'
  | 'openrouter'
  | 'together'
  | 'ollama'
  | 'anthropic'
  | 'custom';

// ============================================
// ZAKONI
// ============================================

export interface Zakon {
  id?: string;
  uuid: string;
  drzava: string;
  jezik: string;
  
  // Osnovni podatki
  naslov: string;
  kratica: string;          // npr. 'ZDR-1'
  polno_ime: string;
  kategorija: KategorijaZakona;
  
  // Vsebina
  povzetek: string;         // AI-generated or manual summary
  vsebina: string;          // Full text
  cleni: Člen[];            // Parsed articles
  
  // Metadata
  status: ZakonStatus;
  datum_veljave: Date;
  datum_objave: Date;
  url_vir?: string;         // Official source URL
  
  // Search & Embeddings
  iskanje_tekst: string;    // Normalized for search
  embedding?: number[];     // Vector embedding (optional)
  embedding_model?: string; // Which model generated embedding
  
  // Cache metadata
  shranjen: Date;           // When cached locally
  velja_do?: Date;          // Cache expiry
  zadnji_dostop: Date;
  dostop_count: number;
}

export type KategorijaZakona =
  | 'delovno_pravo'
  | 'davcno_pravo'
  | 'drugiinski_pravo'
  | 'kazenski_pravo'
  | 'gradbeno_pravo'
  | 'civilno_pravo'
  | 'upravno_pravo'
  | 'druzbeno_pravo'
  | 'potrosnisko_pravo'
  | 'intelektualna_lastnina'
  | 'mednarodno_pravo'
  | 'drugo';

export type ZakonStatus =
  | 'veljaven'
  | 'neveljaven'
  | 'delno_veljaven'
  | 'prenehal'
  | 'v_postopku';

export interface Člen {
  id: string;
  zakon_id: string;
  stevilka: string;         // npr. '143' ali '143.a'
  naslov?: string;
  vsebina: string;
  odstavek?: number;
  tocke?: string[];         // If article has bullet points
  
  // For search
  embedding?: number[];
}

// ============================================
// POSVETOANJE
// ============================================

export interface Posvetovanje {
  id?: string;
  uuid: string;
  uporabnik_id: string;
  
  // Osnovno
  naslov?: string;          // Auto-generated or user-defined
  vprasanje: string;        // Original user question
  odgovor: string;          // Final AI answer
  
  // Kontekst
  drzava: string;
  jezik: string;
  kategorija?: KategorijaZakona;
  
  // Conversation history
  sporocila: Sporočilo[];
  
  // References
  reference: Referenca[];
  
  // Metadata
  status: 'active' | 'archived' | 'deleted';
  model: string;            // Which model was used
  provider: ProviderType;
  tokens_used: number;
  
  // Timestamps
  ustvarjen: Date;
  posodobljen: Date;
  
  // Privacy
  encrypted: boolean;        // Is content encrypted?
}

export interface Sporočilo {
  id: string;
  posvetovanje_id: string;
  
  // Vsebina
  tip: 'user' | 'ai' | 'system';
  vsebina: string;
  
  // AI metadata (if applicable)
  model?: string;
  tokens?: {
    prompt: number;
    completion: number;
    total: number;
  };
  latency_ms?: number;
  confidence?: number;      // 0-1
  
  // Timestamp
  cas: Date;
}

export interface Referenca {
  id: string;
  posvetovanje_id: string;
  zakon_id: string;
  
  // Specific reference
  clen_stevilka?: string;   // Which article
  odstavek?: number;
  tocka?: string;
  
  // Relevance
  relevantnost: number;      // 0-1 similarity score
  kontekst?: string;         // Why this law is relevant
  
  // Timestamp
  dodan: Date;
}

// ============================================
// CACHE & PERFORMANCE
// ============================================

export interface CacheEntry {
  id?: string;
  
  // Cache key
  tip: 'api_response' | 'embedding' | 'search' | 'translation';
  kljuc: string;            // Hash of request
  
  // Content
  vsebina: any;             // Cached data (JSON)
  
  // Expiry
  ustvarjen: Date;
  velja_do: Date;
  
  // Metadata
  size_bytes: number;
  priority: number;         // Eviction priority (higher = keep longer)
}

export interface SearchIndex {
  id?: string;
  zakon_id: string;
  
  // Search data
  besede: string[];         // Tokenized words
  tf_idf: Record<string, number>; // Term frequency-inverse document frequency
  
  // Index metadata
  zadnja_posodobitev: Date;
}

// ============================================
// ANALYTICS (Optional, local only)
// ============================================

export interface AnalyticsEvent {
  id?: string;
  
  // Event data
  tip: 'search' | 'posvetovanje' | 'error' | 'page_view';
  kategorija?: string;
  
  // Details
  podatki: Record<string, any>;
  
  // Timestamp
  cas: Date;
  
  // Session
  session_id: string;
}

// ============================================
// SYNC (Optional, for cloud backup)
// ============================================

export interface SyncMetadata {
  id?: string;
  
  // Entity reference
  entiteta: 'uporabnik' | 'zakon' | 'posvetovanje';
  entiteta_id: string;
  
  // Sync status
  zadnja_sinhronizacija: Date;
  verzija: number;
  sync_status: 'pending' | 'synced' | 'conflict';
  
  // Conflict resolution
  conflict_data?: any;
}

// ============================================
// DATABASE CLASS
// ============================================

export class AIPravnikDB extends Dexie {
  uporabniki!: Table<Uporabnik, string>;
  zakoni!: Table<Zakon, string>;
  posvetovanja!: Table<Posvetovanje, string>;
  sporocila!: Table<Sporočilo, string>;
  reference!: Table<Referenca, string>;
  cache!: Table<CacheEntry, string>;
  searchIndex!: Table<SearchIndex, string>;
  analytics!: Table<AnalyticsEvent, string>;
  sync!: Table<SyncMetadata, string>;
  
  constructor() {
    super('AI-Pravnik');
    
    this.version(1).stores({
      uporabniki: '++id, uuid, drzava, jezik',
      zakoni: '++id, uuid, drzava, jezik, kategorija, kratica, naslov, *iskanje_tekst',
      posvetovanja: '++id, uuid, uporabnik_id, status, ustvarjen, posodobljen',
      sporocila: '++id, posvetovanje_id, tip, cas',
      reference: '++id, posvetovanje_id, zakon_id, relevantnost',
      cache: '++id, tip, kljuc, velja_do',
      searchIndex: '++id, zakon_id',
      analytics: '++id, tip, cas, session_id',
      sync: '++id, entiteta, entiteta_id, sync_status'
    });
    
    // Version 2: Add embedding indexes
    this.version(2).stores({
      zakoni: '++id, uuid, drzava, jezik, kategorija, kratica, naslov, *iskanje_tekst, embedding'
    });
  }
}

export const db = new AIPravnikDB();
```

---

## 3. INDEKSI

### 3.1 Primarni indeksi

Vsaka tabela ima primarni ključ `++id` (auto-increment) in sekundarni indeks `uuid` za sinhnizacijo.

### 3.2 Sekundarni indeksi

```typescript
// Zakoni
zakoni: '++id, uuid, drzava, jezik, kategorija, kratica, naslov, *iskanje_tekst'
//               ^^^^^^   ^^^^^^^^^ za hitro filtriranje po državi
//                                 ^^^^^^^^ za fuzzy search

// Posvetovanja
posvetovanja: '++id, uuid, uporabnik_id, status, ustvarjen, posodobljen'
//                                ^^^^^^^^ za prikaz zgodovine
//                                             ^^^^^^^^ za sortiranje

// Reference
reference: '++id, posvetovanje_id, zakon_id, relevantnost'
//                       ^^^^^^^^^^^^^^^^ za povezovanje
//                                         ^^^^^^^^^^^^ za ranking
```

### 3.3 Multi-entry indeksi

```typescript
// Za full-text search
zaplet: '++id, naslov, *kljucne_besede'  // * označuje multi-entry
```

---

## 4. RELACIJE

### 4.1 Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│   UPORABNIK (1) ──────────► (N) POSVETOVANJE               │
│        │                         │                          │
│        │                         │                          │
│        │                         ├─► (N) SPOROČILO         │
│        │                         │                          │
│        │                         └─► (N) REFERENCA         │
│        │                                   │               │
│        │                                   │               │
│        └───────────────────────────────────────────────┐   │
│                                                        │   │
│                                                        ▼   │
│                         ZAKON (1) ◄─────────────── (N)   │
│                              │                            │
│                              ▼                            │
│                           (N) ČLEN                         │
│                                                        │   │
└─────────────────────────────────────────────────────────┘
```

### 4.2 Relacijske poizvedbe

```typescript
// Pridobi posvetovanje z vsemi sorodnimi entitetami
export async function getPosvetovanjeWithDetails(uuid: string) {
  const posvetovanje = await db.posvetovanja
    .where('uuid')
    .equals(uuid)
    .first();
  
  if (!posvetovanje) return null;
  
  const sporocila = await db.sporocila
    .where('posvetovanje_id')
    .equals(posvetovanje.id!)
    .sortBy('cas');
  
  const reference = await db.reference
    .where('posvetovanje_id')
    .equals(posvetovanje.id!)
    .toArray();
  
  const zakoni = await Promise.all(
    reference.map(r => db.zakoni.get(r.zakon_id))
  );
  
  return {
    ...posvetovanje,
    sporocila,
    reference,
    zakoni: zakoni.filter(Boolean)
  };
}

// Pridobi zakon s členi
export async function getZakonWithCleni(uuid: string) {
  const zakon = await db.zakoni
    .where('uuid')
    .equals(uuid)
    .first();
  
  if (!zakon) return null;
  
  const cleni = await db.zakoni
    .where('zakon_id')
    .equals(zakon.id!)
    .toArray();
  
  return {
    ...zakon,
    cleni
  };
}
```

---

## 5. SHranjevanje API KLJUČEV

### 5.1 Enkripcija

```typescript
// src/backend/services/encryption.ts
const ENCRYPTION_ALGORITHM = 'AES-GCM';

export async function encryptApiKey(
  apiKey: string,
  password: string
): Promise<{ encrypted: string; salt: string; iv: string }> {
  // Generate salt
  const salt = crypto.getRandomValues(new Uint8Array(16));
  
  // Derive key from password
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: ENCRYPTION_ALGORITHM, length: 256 },
    false,
    ['encrypt']
  );
  
  // Generate IV
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  // Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: ENCRYPTION_ALGORITHM, iv },
    key,
    new TextEncoder().encode(apiKey)
  );
  
  return {
    encrypted: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    salt: btoa(String.fromCharCode(...salt)),
    iv: btoa(String.fromCharCode(...iv))
  };
}

export async function decryptApiKey(
  encrypted: string,
  salt: string,
  iv: string,
  password: string
): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: Uint8Array.from(atob(salt), c => c.charCodeAt(0)),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: ENCRYPTION_ALGORITHM, length: 256 },
    false,
    ['decrypt']
  );
  
  const decrypted = await crypto.subtle.decrypt(
    { name: ENCRYPTION_ALGORITHM, iv: Uint8Array.from(atob(iv), c => c.charCodeAt(0)) },
    key,
    Uint8Array.from(atob(encrypted), c => c.charCodeAt(0))
  );
  
  return new TextDecoder().decode(decrypted);
}
```

---

## 6. MIGRACIJE

### 6.1 Version Management

```typescript
// Ko dodajamo novo verzijo baze
export class AIPravnikDB extends Dexie {
  constructor() {
    super('AI-Pravnik');
    
    // Version 1: Initial schema
    this.version(1).stores({
      uporabniki: '++id, uuid, drzava, jezik',
      zakoni: '++id, uuid, drzava, jezik, kategorija, kratica, naslov',
      posvetovanja: '++id, uuid, uporabnik_id, status, ustvarjen'
    });
    
    // Version 2: Add embeddings
    this.version(2).stores({
      zakoni: '++id, uuid, drzava, jezik, kategorija, kratica, naslov, embedding'
    });
    
    // Version 3: Add analytics
    this.version(3).stores({
      analytics: '++id, tip, cas, session_id'
    });
    
    // Version 4: Add sync metadata
    this.version(4).stores({
      sync: '++id, entiteta, entiteta_id, sync_status'
    });
  }
}
```

### 6.2 Data Migration

```typescript
// Optional: Run migration logic
db.version(4).upgrade(async (tx) => {
  // Populate embeddings for existing laws
  const zakoni = await tx.table('zakoni').toArray();
  
  for (const zakon of zakoni) {
    if (!zakon.embedding) {
      const embedding = await generateEmbedding(zakon.vsebina);
      await tx.table('zakoni').update(zakon.id, { embedding });
    }
  }
});
```

---

## 7. PERFORMANCE OPTIMIZATIONS

### 7.1 Lazy Loading

```typescript
// Naloži samo zakone, ki jih uporabnik potrebuje
export async function loadLawsByCountry(drzava: string) {
  return db.zakoni
    .where('drzava')
    .equals(drzava)
    .limit(50) // Initial load
    .toArray();
}

// Naloži več po potrebi (infinite scroll)
export async function loadMoreLaws(drzava: string, offset: number) {
  return db.zakoni
    .where('drzava')
    .equals(drzava)
    .offset(offset)
    .limit(20)
    .toArray();
}
```

### 7.2 Caching Strategy

```typescript
// Cache API responses
export async function getCachedResponse(key: string): Promise<any | null> {
  const entry = await db.cache
    .where('kljuc')
    .equals(key)
    .and(e => e.velja_do > new Date())
    .first();
  
  return entry?.vsebina ?? null;
}

export async function setCachedResponse(
  key: string,
  content: any,
  ttlMs: number = 3600000 // 1 hour
): Promise<void> {
  await db.cache.put({
    tip: 'api_response',
    kljuc: key,
    vsebina: content,
    ustvarjen: new Date(),
    velja_do: new Date(Date.now() + ttlMs),
    size_bytes: JSON.stringify(content).length,
    priority: 1
  });
}
```

### 7.3 Eviction Policy

```typescript
// Če cache preseže 100MB, odstrani najstarejše vnose
export async function evictOldCache(): Promise<void> {
  const cacheSize = await db.cache.toArray();
  const totalBytes = cacheSize.reduce((sum, e) => sum + e.size_bytes, 0);
  
  if (totalBytes > 100 * 1024 * 1024) { // 100MB
    const toDelete = await db.cache
      .orderBy('ustvarjen')
      .limit(Math.floor(cacheSize.length / 2))
      .toArray();
    
    await db.cache.bulkDelete(toDelete.map(e => e.id!));
  }
}
```

---

## 8. BACKUP & EXPORT

### 8.1 Export to JSON

```typescript
export async function exportDatabase(): Promise<string> {
  const data = {
    uporabniki: await db.uporabniki.toArray(),
    posvetovanja: await db.posvetovanja.toArray(),
    reference: await db.reference.toArray(),
    exportDate: new Date(),
    version: db.verno
  };
  
  return JSON.stringify(data, null, 2);
}
```

### 8.2 Import from JSON

```typescript
export async function importDatabase(jsonData: string): Promise<void> {
  const data = JSON.parse(jsonData);
  
  await db.transaction('rw', 
    db.uporabniki, 
    db.posvetovanja, 
    db.reference, 
    async () => {
      await db.uporabniki.clear();
      await db.posvetovanja.clear();
      await db.reference.clear();
      
      await db.uporabniki.bulkAdd(data.uporabniki);
      await db.posvetovanja.bulkAdd(data.posvetovanja);
      await db.reference.bulkAdd(data.reference);
    }
  );
}
```

---

## 9. PRIVACY & GDPR

### 9.1 Right to Erasure (Art. 17 GDPR)

```typescript
export async function deleteAllUserData(userId: string): Promise<void> {
  await db.transaction('rw',
    db.uporabniki,
    db.posvetovanja,
    db.sporocila,
    db.reference,
    db.analytics,
    async () => {
      // Delete all user data
      await db.uporabniki.delete(userId);
      await db.posvetovanja.where('uporabnik_id').equals(userId).delete();
      await db.analytics.where('session_id').anyOf(...getUserSessions(userId)).delete();
      
      // Keep cached laws (anonymous data)
    }
  );
}
```

### 9.2 Data Portability (Art. 20 GDPR)

```typescript
export async function exportUserData(userId: string): Promise<Blob> {
  const data = {
    uporabnik: await db.uporabniki.get(userId),
    posvetovanja: await db.posvetovanja.where('uporabnik_id').equals(userId).toArray(),
    sporocila: await db.sporocila.where('posvetovanje_id').anyOf(...).toArray(),
    exportDate: new Date(),
    format: 'AI-Pravnik-Export-v1'
  };
  
  const json = JSON.stringify(data, null, 2);
  return new Blob([json], { type: 'application/json' });
}
```

---

## DODATEK: PRIMERI POIZVEDB

### Poišči zakon po ključnih besedah

```typescript
export async function searchLaws(
  query: string,
  filters?: { drzava?: string; kategorija?: string }
): Promise<Zakon[]> {
  let results = db.zakoni;
  
  // Apply filters
  if (filters?.drzava) {
    results = results.where('drzava').equals(filters.drzava) as any;
  }
  
  if (filters?.kategorija) {
    results = results.filter(z => z.kategorija === filters.kategorija);
  }
  
  // Fuzzy search
  const normalizedQuery = query.toLowerCase();
  return results
    .filter(z => 
      z.naslov.toLowerCase().includes(normalizedQuery) ||
      z.kratica.toLowerCase().includes(normalizedQuery) ||
      z.iskanje_tekst.includes(normalizedQuery)
    )
    .limit(20)
    .toArray();
}
```

### Pridobi zadnja posvetovanja

```typescript
export async function getRecentConsultations(
  userId: string,
  limit: number = 10
): Promise<Posvetovanje[]> {
  return db.posvetovanja
    .where('uporabnik_id')
    .equals(userId)
    .filter(p => p.status !== 'deleted')
    .reverse()
    .sortBy('ustvarjen')
    .then(arr => arr.slice(0, limit));
}
```

---

**Konec sheme**

*Verzija 1.0.0 | 17. April 2026*