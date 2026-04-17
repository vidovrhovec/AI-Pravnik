/**
 * Database Service - AI-Pravnik
 *
 * Osrednja instanca Dexie.js baze podatkov.
 * Ustvarja konfigurirano povezavo in ponuja helper metode.
 *
 * @version 1.0.0
 */

import type {
  AIPravnikDB,
  Uporabnik,
  Zakon,
  Posvetovanje,
  Sporočilo,
  Referenca,
  CacheEntry,
  SearchIndex,
  AnalyticsEvent,
  SyncMetadata,
} from "../../shared/types/database";

let AIPravnikDBClass: any = null;

// ============================================
// SINGLETON DATABASE INSTANCE
// ============================================

/**
 * Globalna instanca baze podatkov.
 * Uporabljamo singleton pattern za enoinstanco.
 */
let _db: AIPravnikDB | null = null;

/**
 * Pridobi instanco baze podatkov.
 * Lazy initialization - baza se ustvari ob prvem klicu.
 *
 * @returns AIPravnikDB instanca
 */
export async function getDB(): Promise<AIPravnikDB> {
  // If running under Vitest (tests), use a lightweight in-memory DB shim to avoid
  // IndexedDB / Dexie timing and environment issues in the test runner.
  if (typeof process !== "undefined" && process.env && process.env.VITEST === "true") {
    if (!_db) {
      const m = await import("./db-memory");
      _db = m.createInMemoryDB();
    }
    return _db;
  }

  if (!_db) {
    if (!AIPravnikDBClass) {
      const m = await import('./db-runtime');
      // createAIPravnikDBClass returns the runtime class (Dexie-backed) lazily
      AIPravnikDBClass = await m.createAIPravnikDBClass();
    }
    _db = new AIPravnikDBClass();
  }
  return _db;
}

/**
 * Zapri povezavo z bazo podatkov.
 * Uporabno za cleanup v testih ali ob koncu seje.
 */
export async function closeDB(): Promise<void> {
  if (_db) {
    _db.close();
    _db = null;
  }
}

/**
 * Preveri, ali je baza podatkov na voljo.
 * Preveri, ali IndexedDB deluje v trenutnem brskalniku.
 *
 * @returns true, če je IndexedDB na voljo
 */
export function isDBAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

// ============================================
// DATABASE INITIALIZATION
// ============================================

/**
 * Inicializiraj bazo podatkov.
 * Ustvari default uporabnika, če ga ni.
 *
 * @returns ID privzetega uporabnika
 */
export async function initializeDatabase(): Promise<number> {
  const db = await getDB();

  // Preveri, ali že obstaja uporabnik
  const existingUsers = await db.uporabniki.count();

  if (existingUsers === 0) {
    // Ustvari privzetega uporabnika
    const id = await db.uporabniki.add({
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      nastavitve: {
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
      },
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: false,
    });

    return id as number;
  }

  // Vrni ID prvega uporabnika
  const firstUser = await db.uporabniki.toCollection().first();
  if (firstUser?.id !== undefined) {
    // Posodobi zadnji dostop
    await db.uporabniki.update(firstUser.id, {
      zadnji_dostop: new Date(),
    });
    return firstUser.id;
  }

  throw new Error(
    "Napaka pri inicializaciji baze: ni mogoče pridobiti uporabnika",
  );
}

// ============================================
// DATABASE EXPORT / IMPORT
// ============================================

/**
 * Podatki za izvoz baze
 */
export interface DatabaseExport {
  uporabniki: Uporabnik[];
  zakoni: Zakon[];
  posvetovanja: Posvetovanje[];
  sporocila: Sporočilo[];
  reference: Referenca[];
  exportDate: string;
  version: number;
  format: string;
}

/**
 * Izvozi celotno bazo v JSON.
 * Uporabno za backup in GDPR portability.
 *
 * @returns JSON string z vsemi podatki
 */
export async function exportDatabase(): Promise<string> {
  const db = await getDB();

  const data: DatabaseExport = {
    uporabniki: await db.uporabniki.toArray(),
    zakoni: await db.zakoni.toArray(),
    posvetovanja: await db.posvetovanja.toArray(),
    sporocila: await db.sporocila.toArray(),
    reference: await db.reference.toArray(),
    exportDate: new Date().toISOString(),
    version: db.verno,
    format: "AI-Pravnik-Export-v1",
  };

  return JSON.stringify(data, null, 2);
}

/**
 * Uvozi podatke v bazo iz JSON.
 * Pozor: pobriše obstoječe podatke!
 *
 * @param jsonData - JSON string z izvoženimi podatki
 * @throws Error ob napaki pri parsanju ali uvozu
 */
export async function importDatabase(jsonData: string): Promise<void> {
  const db = await getDB();

  let data: DatabaseExport;
  try {
    data = JSON.parse(jsonData);
  } catch (e) {
    throw new Error(`Napaka pri parsanju JSON: ${(e as Error).message}`);
  }

  // Validiraj format
  if (data.format !== "AI-Pravnik-Export-v1") {
    throw new Error("Nepodprt format izvoza");
  }

  // Transakcijsko uvozimo podatke
  await db.transaction(
    "rw",
    db.uporabniki,
    db.zakoni,
    db.posvetovanja,
    db.sporocila,
    db.reference,
    async () => {
      // Pobriši obstoječe podatke
      await db.uporabniki.clear();
      await db.zakoni.clear();
      await db.posvetovanja.clear();
      await db.sporocila.clear();
      await db.reference.clear();

      // Uvozi nove podatke
      if (data.uporabniki?.length) {
        await db.uporabniki.bulkAdd(data.uporabniki);
      }
      if (data.zakoni?.length) {
        await db.zakoni.bulkAdd(data.zakoni);
      }
      if (data.posvetovanja?.length) {
        await db.posvetovanja.bulkAdd(data.posvetovanja);
      }
      if (data.sporocila?.length) {
        await db.sporocila.bulkAdd(data.sporocila);
      }
      if (data.reference?.length) {
        await db.reference.bulkAdd(data.reference);
      }
    },
  );
}

// ============================================
// DATABASE STATS
// ============================================

/**
 * Statistika baze podatkov
 */
export interface DatabaseStats {
  uporabniki: number;
  zakoni: number;
  posvetovanja: number;
  sporocila: number;
  reference: number;
  cache: number;
  searchIndex: number;
  analytics: number;
  sync: number;
  totalSizeEstimate: number;
}

/**
 * Pridobi statistiko baze podatkov.
 *
 * @returns Statistika vseh tabel
 */
export async function getDatabaseStats(): Promise<DatabaseStats> {
  const db = await getDB();

  const [
    uporabniki,
    zakoni,
    posvetovanja,
    sporocila,
    reference,
    cache,
    searchIndex,
    analytics,
    sync,
  ] = await Promise.all([
    db.uporabniki.count(),
    db.zakoni.count(),
    db.posvetovanja.count(),
    db.sporocila.count(),
    db.reference.count(),
    db.cache.count(),
    db.searchIndex.count(),
    db.analytics.count(),
    db.sync.count(),
  ]);

  return {
    uporabniki,
    zakoni,
    posvetovanja,
    sporocila,
    reference,
    cache,
    searchIndex,
    analytics,
    sync,
    // Groba ocena velikosti (povprečna velikost vnosa * število vnosov)
    totalSizeEstimate:
      uporabniki * 1024 +
      zakoni * 51200 +
      posvetovanja * 8192 +
      sporocila * 2048 +
      reference * 512 +
      cache * 4096,
  };
}

// ============================================
// GDPR - RIGHT TO ERASURE
// ============================================

/**
 * Izbriši vse uporabnikove podatke (GDPR Art. 17).
 * Pusti anonimne podatke (zakoni, cache).
 *
 * @param userId - ID uporabnika (auto-increment)
 * @throws Error če uporabnik ne obstaja
 */
export async function deleteAllUserData(userId: number): Promise<void> {
  const db = await getDB();

  // Preveri, ali uporabnik obstaja
  const user = await db.uporabniki.get(userId);
  if (!user) {
    throw new Error(`Uporabnik z ID ${userId} ne obstaja`);
  }

  const userUuid = user.uuid;

  await db.transaction(
    "rw",
    db.uporabniki,
    db.posvetovanja,
    db.sporocila,
    db.reference,
    db.analytics,
    db.sync,
    async () => {
      // 1. Pridobi vsa posvetovanja uporabnika
      const consultationIds = await db.posvetovanja
        .where("uporabnik_id")
        .equals(userUuid)
        .toArray()
        .then((arr) => arr.map((p) => p.id!));

      // 2. Izbriši sporočila za ta posvetovanja
      for (const cId of consultationIds) {
        await db.sporocila
          .where("posvetovanje_id")
          .equals(String(cId))
          .delete();
      }

      // 3. Izbriši reference za ta posvetovanja
      for (const cId of consultationIds) {
        await db.reference
          .where("posvetovanje_id")
          .equals(String(cId))
          .delete();
      }

      // 4. Izbriši posvetovanja
      await db.posvetovanja.where("uporabnik_id").equals(userUuid).delete();

      // 5. Izbriši analitiko (session_id vsebuje userUuid)
      await db.analytics.where("session_id").startsWith(userUuid).delete();

      // 6. Izbriši sync metadata
      await db.sync.where("entiteta_id").equals(userUuid).delete();

      // 7. Izbriši uporabnika
      await db.uporabniki.delete(userId);

      // Opomba: Zakoni in cache se NE brišejo - to je javna/anonimna vsebina
    },
  );
}

/**
 * Izvozi uporabnikove podatke za GDPR portability (Art. 20).
 *
 * @param userId - ID uporabnika
 * @returns Blob z JSON podatki
 */
export async function exportUserData(userId: number): Promise<Blob> {
  const db = await getDB();

  const user = await db.uporabniki.get(userId);
  if (!user) {
    throw new Error(`Uporabnik z ID ${userId} ne obstaja`);
  }

  const userUuid = user.uuid;

  // Pridobi vsa posvetovanja uporabnika
  const posvetovanja = await db.posvetovanja
    .where("uporabnik_id")
    .equals(userUuid)
    .toArray();

  // Pridobi sporočila za ta posvetovanja
  const posvetovanjeIds = posvetovanja.map((p) => String(p.id!));
  const sporocila = await db.sporocila
    .where("posvetovanje_id")
    .anyOf(posvetovanjeIds)
    .toArray();

  // Pridobi reference
  const reference = await db.reference
    .where("posvetovanje_id")
    .anyOf(posvetovanjeIds)
    .toArray();

  const exportData = {
    uporabnik: user,
    posvetovanja,
    sporocila,
    reference,
    exportDate: new Date().toISOString(),
    format: "AI-Pravnik-UserExport-v1",
  };

  const json = JSON.stringify(exportData, null, 2);
  return new Blob([json], { type: "application/json" });
}
