/**
 * Database Types - AI-Pravnik
 *
 * Vse entitete za IndexedDB bazo podatkov.
 * Uporablja Dexie.js kot wrapper okoli IndexedDB.
 *
 * @version 1.0.0
 * @author AI-Pravnik Team
 */

import type { Table } from "dexie";

// ============================================
// TIPI PONUDNIKOV
// ============================================

/**
 * Podprti AI ponudniki (OpenAI-compatible API)
 */
export type ProviderType =
  | "openai"
  | "groq"
  | "openrouter"
  | "together"
  | "ollama"
  | "anthropic"
  | "custom";

/**
 * Kategorije zakonov
 */
export type KategorijaZakona =
  | "delovno_pravo"
  | "davcno_pravo"
  | "druzbeno_pravo"
  | "kazenski_pravo"
  | "gradbeno_pravo"
  | "civilno_pravo"
  | "upravno_pravo"
  | "javno_pravo"
  | "potrosnisko_pravo"
  | "intelektualna_lastnina"
  | "mednarodno_pravo"
  | "drugo";

/**
 * Status zakona
 */
export type ZakonStatus =
  | "veljaven"
  | "neveljaven"
  | "delno_veljaven"
  | "prenehal"
  | "v_postopku";

/**
 * Status posvetovanja
 */
export type PosvetovanjeStatus = "active" | "archived" | "deleted";

/**
 * Tip sporočila
 */
export type TipSporocila = "user" | "ai" | "system";

/**
 * Tip cache vnosa
 */
export type CacheTip = "api_response" | "embedding" | "search" | "translation";

/**
 * Tip analitike
 */
export type AnalyticsTip = "search" | "posvetovanje" | "error" | "page_view";

/**
 * Entiteta za sinhronizacijo
 */
export type SyncEntiteta = "uporabnik" | "zakon" | "posvetovanje";

/**
 * Status sinhronizacije
 */
export type SyncStatus = "pending" | "synced" | "conflict";

// ============================================
// NASTAVITVE
// ============================================

/**
 * Nastavitve uporabnika
 */
export interface Nastavitve {
  /** Privzeti AI ponudnik */
  privzeti_provider: ProviderType;

  /** API ključi (enkriptirani) za vsakega ponudnika */
  api_keys: Record<ProviderType, string | null>;

  /** Jezik nastavitev ('auto' = avtomatska detekcija) */
  preferenc_jezik: "auto" | string;

  /** Temna tema */
  temna_tema: boolean;

  /** Glasovni vnos */
  glasovni_vnos: boolean;

  /** Obvestila */
  obvestila: boolean;

  /** Lokalno predpomnjenje zakonov */
  cache_zakonov: boolean;

  /** Debug način */
  debug_mode: boolean;
}

// ============================================
// UPORABNIK
// ============================================

/**
 * Glavna entiteta uporabnika
 */
export interface Uporabnik {
  /** Auto-increment ID (Dexie special) */
  id?: number;

  /** UUID za sinhronizacijo */
  uuid: string;

  /** ISO 3166-1 alpha-2 koda države (npr. 'SI') */
  drzava: string;

  /** ISO 639-1 koda jezika (npr. 'sl') */
  jezik: string;

  /** Opcijsko prikazno ime */
  ime?: string;

  /** Nastavitve uporabnika */
  nastavitve: Nastavitve;

  /** Datum ustvarjanja */
  ustvarjen: Date;

  /** Zadnji dostop */
  zadnji_dostop: Date;

  /** Ali je uporabnik aktiviral aplikacijo (sprejel pogoje) */
  aktiviran: boolean;
}

// ============================================
// ZAKON IN ČLENI
// ============================================

/**
 * Člen zakona (posamezen člen/odstavek)
 */
export interface Člen {
  /** ID člena */
  id: string;

  /** ID zakona */
  zakon_id: string;

  /** Številka člena (npr. '143' ali '143.a') */
  stevilka: string;

  /** Naslov člena (opcijsko) */
  naslov?: string;

  /** Vsebina člena */
  vsebina: string;

  /** Številka odstavka (opcijsko) */
  odstavek?: number;

  /** Točke člena (če ima alineje) */
  tocke?: string[];

  /** Vektor za semantic search (opcijsko) */
  embedding?: number[];
}

/**
 * Glavna entiteta zakona
 */
export interface Zakon {
  /** Auto-increment ID */
  id?: number;

  /** UUID za sinhronizacijo */
  uuid: string;

  /** Država (ISO 3166-1 alpha-2) */
  drzava: string;

  /** Jezik (ISO 639-1) */
  jezik: string;

  // Osnovni podatki

  /** Naslov zakona */
  naslov: string;

  /** Kratica zakona (npr. 'ZDR-1') */
  kratica: string;

  /** Polno ime zakona */
  polno_ime: string;

  /** Kategorija zakona */
  kategorija: KategorijaZakona;

  // Vsebina

  /** Povzetek zakona (AI-generiran ali ročni) */
  povzetek: string;

  /** Polno besedilo zakona */
  vsebina: string;

  /** Parsani členi */
  cleni: Člen[];

  // Metadata

  /** Status zakona */
  status: ZakonStatus;

  /** Datum začetka veljave */
  datum_veljave: Date;

  /** Datum objave */
  datum_objave: Date;

  /** URL uradnega vira (opcijsko) */
  url_vir?: string;

  // Search & Embeddings

  /** Normalizirano besedilo za iskanje */
  iskanje_tekst: string;

  /** Vektor embedding (opcijsko) */
  embedding?: number[];

  /** Model, ki je generiral embedding */
  embedding_model?: string;

  // Cache metadata

  /** Datum shranitve */
  shranjen: Date;

  /** Datum poteka cache-ja (opcijsko) */
  velja_do?: Date;

  /** Zadnji dostop */
  zadnji_dostop: Date;

  /** Število dostopov */
  dostop_count: number;
}

// ============================================
// POSVETOVANJE
// ============================================

/**
 * Token metadata za AI odgovore
 */
export interface TokenMetadata {
  /** Tokeni prompt-a */
  prompt: number;

  /** Tokeni completion-a */
  completion: number;

  /** Skupno število tokenov */
  total: number;
}

/**
 * Sporočilo v posvetovanju
 */
export interface Sporočilo {
  /** ID sporočila */
  id: string;

  /** ID posvetovanja (referenca na UUID, ne ID) */
  posvetovanje_id: string;

  /** Tip sporočila */
  tip: TipSporocila;

  /** Vsebina sporočila */
  vsebina: string;

  // AI metadata (če je AI sporočilo)

  /** Model, ki je generiral odgovor */
  model?: string;

  /** Porabljeni tokeni */
  tokens?: TokenMetadata;

  /** Čas generiranja (ms) */
  latency_ms?: number;

  /** Confidence score (0-1) */
  confidence?: number;

  /** Čas sporočila */
  cas: Date;
}

/**
 * Referenca na zakon v posvetovanju
 */
export interface Referenca {
  /** ID reference */
  id: string;

  /** ID posvetovanja (UUID) */
  posvetovanje_id: string;

  /** ID zakona (UUID) */
  zakon_id: string;

  // Specific reference

  /** Številka člena (opcijsko) */
  clen_stevilka?: string;

  /** Številka odstavka (opcijsko) */
  odstavek?: number;

  /** Črka točke (opcijsko) */
  tocka?: string;

  // Relevance

  /** Similarity score (0-1) */
  relevantnost: number;

  /** Zakaj je ta zakon relevanten (opcijsko) */
  kontekst?: string;

  /** Datum dodajanja */
  dodan: Date;
}

/**
 * Glavna entiteta posvetovanja
 */
export interface Posvetovanje {
  /** Auto-increment ID */
  id?: number;

  /** UUID za sinhronizacijo */
  uuid: string;

  /** ID uporabnika (UUID) */
  uporabnik_id: string;

  // Osnovno

  /** Naslov (avto-generiran ali uporabnikov) */
  naslov?: string;

  /** Izvirno vprašanje uporabnika */
  vprasanje: string;

  /** Končni AI odgovor */
  odgovor: string;

  // Kontekst

  /** Država */
  drzava: string;

  /** Jezik */
  jezik: string;

  /** Kategorija zakona (opcijsko) */
  kategorija?: KategorijaZakona;

  // Conversation history

  /** Zgodovina sporočil (embedana v entiteto) */
  sporocila: Sporočilo[];

  // References (embedane v entiteto)

  /** Reference na zakone */
  reference: Referenca[];

  // Metadata

  /** Status */
  status: PosvetovanjeStatus;

  /** Uporabljeni model */
  model: string;

  /** Uporabljeni provider */
  provider: ProviderType;

  /** Skupno število tokenov */
  tokens_used: number;

  // Timestamps

  /** Datum ustvarjanja */
  ustvarjen: Date;

  /** Datum zadnje posodobitve */
  posodobljen: Date;

  // Privacy

  /** Ali je vsebina enkriptirana */
  encrypted: boolean;
}

// ============================================
// CACHE & PERFORMANCE
// ============================================

/**
 * Vnos v cache
 */
export interface CacheEntry {
  /** Auto-increment ID */
  id?: number;

  /** Tip cache-ja */
  tip: CacheTip;

  /** Ključ (hash zahtevka) */
  kljuc: string;

  /** Vsebina (JSON) */
  vsebina: unknown;

  /** Datum ustvarjanja */
  ustvarjen: Date;

  /** Datum poteka */
  velja_do: Date;

  // Metadata

  /** Velikost v bajtih */
  size_bytes: number;

  /** Prioriteta (višja = dlje ostane) */
  priority: number;
}

/**
 * Iskalni indeks za hitro iskanje
 */
export interface SearchIndex {
  /** Auto-increment ID */
  id?: number;

  /** ID zakona */
  zakon_id: string;

  // Search data

  /** Tokenizirane besede */
  besede: string[];

  /** TF-IDF vrednosti */
  tf_idf: Record<string, number>;

  // Index metadata

  /** Zadnja posodobitev */
  zadnja_posodobitev: Date;
}

// ============================================
// ANALYTICS (Optional, local only)
// ============================================

/**
 * Analitični dogodek
 */
export interface AnalyticsEvent {
  /** Auto-increment ID */
  id?: number;

  // Event data

  /** Tip dogodka */
  tip: AnalyticsTip;

  /** Kategorija (opcijsko) */
  kategorija?: string;

  // Details

  /** Podatki */
  podatki: Record<string, unknown>;

  // Timestamp

  /** Čas dogodka */
  cas: Date;

  // Session

  /** ID seje */
  session_id: string;
}

// ============================================
// SYNC (Optional, for cloud backup)
// ============================================

/**
 * Metadata za sinhronizacijo
 */
export interface SyncMetadata {
  /** Auto-increment ID */
  id?: number;

  // Entity reference

  /** Tip entitete */
  entiteta: SyncEntiteta;

  /** ID entitete */
  entiteta_id: string;

  // Sync status

  /** Zadnja sinhronizacija */
  zadnja_sinhronizacija: Date;

  /** Verzija */
  verzija: number;

  /** Status sinhronizacije */
  sync_status: SyncStatus;

  // Conflict resolution

  /** Podatki ob konfliktu (opcijsko) */
  conflict_data?: unknown;
}

// ============================================
// DOCUMENTS
// ============================================

/**
 * Tip dokumenta
 */
export type DocumentType = "pdf" | "txt" | "docx" | "web" | "markdown";

/**
 * Vir dokumenta
 */
export type DocumentSource = "upload" | "web" | "text";

/**
 * Entiteta dokumenta za RAG (Retrieval-Augmented Generation)
 */
export interface Document {
  /** Auto-increment ID */
  id?: number;

  /** UUID za sinhronizacijo */
  uuid: string;

  /** Ime dokumenta */
  name: string;

  /** Tip dokumenta */
  type: DocumentType;

  /** Vsebina dokumenta (extracted text) */
  content: string;

  /** Vir dokumenta */
  source: DocumentSource;

  /** URL (če je source='web') */
  url?: string;

  /** Datum nalaganja */
  uploadedAt: Date;

  /** Velikost v bajtih (opcijsko) */
  size?: number;

  /** Vektor embedding za semantic search (opcijsko) */
  embedding?: number[];

  /** ID uporabnika (UUID) */
  uporabnik_id?: string;

  /** Ali je dokument aktiven v kontekstu */
  isActive?: boolean;
}

// ============================================
// PROVIDER CONFIG (Extended)
// ============================================

/**
 * Konfiguracija ponudnika z vsemi nastavitvami
 */
export interface ProviderConfiguration {
  /** Tip providerja */
  provider: ProviderType;

  /** API endpoint URL */
  endpoint: string;

  /** API ključ (enkriptiran) */
  apiKey: string | null;

  /** Izbrani model */
  selectedModel: string;

  /** System prompt */
  systemPrompt: string;

  /** Izbran preset prompt ID */
  presetPromptId?: string;

  /** Datum zadnje posodobitve */
  updatedAt: Date;
}

/**
 * Preset sistemski prompt
 */
export interface PresetPrompt {
  /** ID preset-a */
  id: string;

  /** Ime preset-a */
  name: string;

  /** Opis */
  description: string;

  /** Sistemski prompt */
  prompt: string;

  /** Kategorija */
  category: "legal" | "general" | "custom";

  /** Ali je privzeti */
  isDefault?: boolean;
}

// ============================================
// DATABASE CLASS
// ============================================

export interface AIPravnikDB {
  uporabniki: Table<Uporabnik, number>;
  zakoni: Table<Zakon, number>;
  posvetovanja: Table<Posvetovanje, number>;
  sporocila: Table<Sporočilo, string>;
  reference: Table<Referenca, string>;
  cache: Table<CacheEntry, number>;
  searchIndex: Table<SearchIndex, number>;
  analytics: Table<AnalyticsEvent, number>;
  sync: Table<SyncMetadata, number>;
  dokumenti: Table<Document, number>;
  providerConfigs: Table<ProviderConfiguration, string>;
}

// ============================================
// HELPER TYPES
// ============================================

/**
 * Rezultat iskanja zakonov
 */
export interface ZakonSearchResult {
  /** Najden zakon */
  zakon: Zakon;

  /** Score relevantnosti (0-1) */
  score: number;

  /** Ujemajoči se fragmenti */
  fragments: string[];
}

/**
 * Popoln posvetovanje z vsemi sorodnimi entitetami
 */
export interface PosvetovanjeWithDetails {
  /** Posvetovanje */
  posvetovanje: Posvetovanje;

  /** Sporočila */
  sporocila: Sporočilo[];

  /** Reference */
  reference: Referenca[];

  /** Zakoni */
  zakoni: Zakon[];
}

/**
 * Opcije za iskanje zakonov
 */
export interface SearchLawsOptions {
  /** Filtriranje po državi */
  drzava?: string;

  /** Filtriranje po jeziku */
  jezik?: string;

  /** Filtriranje po kategoriji */
  kategorija?: KategorijaZakona;

  /** Maksimalno število rezultatov */
  limit?: number;

  /** Offset za paginacijo */
  offset?: number;
}

/**
 * Opcije za shranjevanje posvetovanja
 */
export interface SaveConsultationOptions {
  /** Ali naj bo vsebina enkriptirana */
  encrypt?: boolean;

  /** Geslo za enkripcijo (če je encrypt=true) */
  password?: string;
}

/**
 * Cache options
 */
export interface CacheOptions {
  /** Time-to-live v milisekundah */
  ttlMs?: number;

  /** Prioriteta (0-10) */
  priority?: number;
}

// ============================================
// DEFAULTS
// ============================================

/**
 * Privzete nastavitve
 */
export const DEFAULT_NASTAVITVE: Nastavitve = {
  privzeti_provider: "groq",
  api_keys: {
    openai: null,
    groq: null,
    openrouter: null,
    together: null,
    ollama: null,
    anthropic: null,
    custom: null,
  },
  preferenc_jezik: "auto",
  temna_tema: false,
  glasovni_vnos: false,
  obvestila: true,
  cache_zakonov: true,
  debug_mode: false,
};

/**
 * Privzeti sistemski prompti
 */
export const DEFAULT_PRESET_PROMPTS: PresetPrompt[] = [
  {
    id: "legal-advisor",
    name: "Pravni svetovalec",
    description:
      "Splošni pravni svetovalec z osredotočenostjo na zakonodajo izbrane države",
    category: "legal",
    isDefault: true,
    prompt: `Si pravni svetovalec specializiran za zakonodajo {drzava}.

Tvoje naloge:
- Odgovarjaš jasno in natančno na pravna vprašanja
- Pri odgovorih se sklicuješ na konkretne zakone in člene
- Opuščaš strokovno žargon in uporabljaš razumljiv jezik
- Priporočaš nadaljnje korake ali alternative, ko je primerno
- Vedno opozoriš, da tvoji nasveti niso nadomestilo za profesionalno pravno pomoč

Format odgovora:
1. Neposreden odgovor na vprašanje
2. Sklic na relevantne zakone (če so znani)
3. Praktični nasveti
4. Morebitne omejitve in opozorila

Odgovarjaš v jeziku, v katerem je zastavljeno vprašanje.`,
  },
  {
    id: "contract-reviewer",
    name: "Pregledovalec pogodb",
    description: "Specializiran za analizo in pregled pogodb",
    category: "legal",
    prompt: `Si specialist za pregled in analizo pogodb v okviru zakonodaje {drzava}.

Tvoje naloge:
- Prepoznaš ključne klavzule v pogodbah
- Opozoriš na morebitne tvebane ali nepravične pogoje
- Svetuješ glede pogajanj in morebitnih sprememb
- Preveriš skladnost z zakonodajo

Format analize:
1. Povzetek pogodbe
2. Ključne klavzule in njihov pomen
3. Morebitna tveganja
4. Priporočila`,
  },
  {
    id: "employment-law",
    name: "Delovno pravo",
    description: "Specialist za delovno pravo in delovna razmerja",
    category: "legal",
    prompt: `Si specialist za delovno pravo {drzava}.

Področja dela:
- Odpovedni roki in postopki
- Delovna razmerja
- Minimalna plača in nadomestila
- Delovni čas in dopusti
- Varstvo pri delu

Odgovarjaš jasno, s sklici na specifične zakone in člene.`,
  },
  {
    id: "general-assistant",
    name: "Splošni pomočnik",
    description: "Splošni AI pomočnik brez pravnega okvira",
    category: "general",
    prompt: `Si prijazen in učinkovit AI pomočnik.

Značilnosti:
- Odgovarjaš jasno in jedrnato
- Pomagaš pri različnih nalogah
- Si vljuden in spoštljiv
- Priznaš, če česa ne veš

Odgovarjaš v jeziku, v katerem je zastavljeno vprašanje.`,
  },
  {
    id: "translation-assistant",
    name: "Prevajalec",
    description: "Specialist za prevajanje med jeziki",
    category: "general",
    prompt: `Si profesionalni prevajalec.

Tvoje naloge:
- Prevajaš besedila med jeziki
- Ohranjaš stil in ton izvirnika
- Prilagajaš kulturne reference
- Pojasnjuješ morebitne dvoumnosti

Vedno vprašaš za jezika (iz in v), če nista jasna.`,
  },
];

/**
 * Izvozi database instanco
 */
// Runtime DB instance is created lazily in src/backend/services/db.ts via getDB().
// This file only contains type declarations to avoid importing Dexie at module load-time.
