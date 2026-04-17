import type { Table } from "dexie";
import type {
  Uporabnik,
  Zakon,
  Posvetovanje,
  Sporočilo,
  Referenca,
  CacheEntry,
  SearchIndex,
  AnalyticsEvent,
  SyncMetadata,
  Document,
  ProviderConfiguration,
} from "../../shared/types/database";

/**
 * Factory to create the runtime Dexie-backed DB class.
 * Dexie is imported lazily here to avoid touching IndexedDB at module load time
 * which makes tests and server-side environments more reliable.
 */
export async function createAIPravnikDBClass() {
  const Dexie = (await import("dexie")).default;

  return class AIPravnikDB extends Dexie {
    uporabniki!: Table<Uporabnik, number>;
    zakoni!: Table<Zakon, number>;
    posvetovanja!: Table<Posvetovanje, number>;
    sporocila!: Table<Sporočilo, string>;
    reference!: Table<Referenca, string>;
    cache!: Table<CacheEntry, number>;
    searchIndex!: Table<SearchIndex, number>;
    analytics!: Table<AnalyticsEvent, number>;
    sync!: Table<SyncMetadata, number>;
    dokumenti!: Table<Document, number>;
    providerConfigs!: Table<ProviderConfiguration, string>;

    constructor() {
      super("AI-Pravnik");

      // Version 1: Initial schema
      this.version(1).stores({
        uporabniki: "++id, uuid, drzava, jezik",
        zakoni:
          "++id, uuid, drzava, jezik, kategorija, kratica, naslov, *iskanje_tekst",
        posvetovanja: "++id, uuid, uporabnik_id, status, ustvarjen, posodobljen",
        sporocila: "++id, posvetovanje_id, tip, cas",
        reference: "++id, posvetovanje_id, zakon_id, relevantnost",
        cache: "++id, tip, kljuc, velja_do",
        searchIndex: "++id, zakon_id",
        analytics: "++id, tip, cas, session_id",
        sync: "++id, entiteta, entiteta_id, sync_status",
      });

      // Version 2: Add embedding support (future)
      this.version(2).stores({
        zakoni:
          "++id, uuid, drzava, jezik, kategorija, kratica, naslov, *iskanje_tekst, embedding",
      });

      // Version 3: Add analytics enhancements (future)
      this.version(3).stores({
        analytics: "++id, tip, kategorija, cas, session_id",
      });

      // Version 4: Add documents and provider configs
      this.version(4).stores({
        dokumenti: "++id, uuid, name, type, source, uploadedAt, uporabnik_id",
        providerConfigs: "provider, updatedAt",
      });
    }
  };
}
