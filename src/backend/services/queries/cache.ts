/**
 * Cache Queries - AI-Pravnik
 *
 * Upravljanje s cache-em: pridobivanje, shranjevanje, čiščenje.
 * API response caching z avtomatskim čiščenjem (eviction).
 *
 * @version 1.0.0
 */

import { db } from "../db";
import {
  CacheEntry,
  CacheTip,
  CacheOptions,
} from "../../../shared/types/database";
import { computeHash } from "../encryption";

// ============================================
// KONSTANTE
// ============================================

/** Privzeti TTL za cache (1 ura) */
const DEFAULT_TTL_MS = 3_600_000;

/** Privzeta prioriteta */
const DEFAULT_PRIORITY = 5;

/** Maksimalna velikost cache-ja (100 MB) */
const MAX_CACHE_SIZE_BYTES = 100 * 1024 * 1024;

/** Maksimalno število vnosov */
const MAX_CACHE_ENTRIES = 10_000;

/** Evikcijsko razmerje (izbriši spodnjo polovico) */
const EVICTION_RATIO = 0.5;

// ============================================
// PRIDOBIVANJE IZ CACHE-A
// ============================================

/**
 * Pridobi cached odgovor.
 *
 * @param key - Ključ (običajno hash zahtevka)
 * @returns Cached vsebina ali null, če ni na voljo ali je potekel
 */
export async function getCachedResponse<T = unknown>(
  key: string,
): Promise<T | null> {
  try {
    const entry = await db.cache
      .where("kljuc")
      .equals(key)
      .and((e) => new Date(e.velja_do) > new Date())
      .first();

    if (!entry) return null;

    return entry.vsebina as T;
  } catch (error) {
    console.error(`Napaka pri branju cache za ${key}:`, error);
    return null;
  }
}

/**
 * Pridobi cached odgovor iz API zahtevka.
 * Ustvari hash iz kombinacije parametra in ga uporabi kot ključ.
 *
 * @param params - Parametri zahteve (bodo hashirani)
 * @returns Cached odgovor ali null
 */
export async function getCachedApiResponse<T = unknown>(
  params: Record<string, unknown>,
): Promise<T | null> {
  const key = await generateCacheKey("api_response", params);
  return getCachedResponse<T>(key);
}

/**
 * Pridobi vse aktivne cache vnose določenega tipa.
 *
 * @param tip - Tip cache-ja
 * @returns Seznam aktivnih vnosov
 */
export async function getCacheByType(tip: CacheTip): Promise<CacheEntry[]> {
  try {
    const now = new Date();

    return await db.cache
      .where("tip")
      .equals(tip)
      .and((e) => new Date(e.velja_do) > now)
      .toArray();
  } catch (error) {
    console.error(`Napaka pri pridobivanju cache za tip ${tip}:`, error);
    return [];
  }
}

// ============================================
// SHRANJEVANJE V CACHE
// ============================================

/**
 * Shrani v cache.
 *
 * @param key - Ključ za cache
 * @param content - Vsebina za shranjevanje
 * @param options - Opcije (TTL, prioriteta)
 */
export async function setCachedResponse(
  key: string,
  content: unknown,
  options: CacheOptions = {},
): Promise<void> {
  const { ttlMs = DEFAULT_TTL_MS, priority = DEFAULT_PRIORITY } = options;

  try {
    const now = new Date();
    const contentStr = JSON.stringify(content);

    // Preveri, ali vnos že obstaja
    const existing = await db.cache.where("kljuc").equals(key).first();

    const entry: Omit<CacheEntry, "id"> = {
      tip: "api_response",
      kljuc: key,
      vsebina: content,
      ustvarjen: now,
      velja_do: new Date(now.getTime() + ttlMs),
      size_bytes: new Blob([contentStr]).size,
      priority,
    };

    if (existing?.id !== undefined) {
      // Posodobi obstoječega
      await db.cache.update(existing.id, entry);
    } else {
      // Dodaj novega
      await db.cache.add(entry);
    }

    // Preveri, ali je potrebno čiščenje
    await evictOldCache();
  } catch (error) {
    console.error(`Napaka pri shranjevanju cache za ${key}:`, error);
    // Cache napake niso kritične - ne throw
  }
}

/**
 * Shrani API odgovor v cache z avtomatskim ključem.
 *
 * @param params - Parametri zahteve (za generiranje ključa)
 * @param content - Vsebina za shranjevanje
 * @param options - Opcije
 */
export async function setCachedApiResponse(
  params: Record<string, unknown>,
  content: unknown,
  options: CacheOptions = {},
): Promise<void> {
  const key = await generateCacheKey("api_response", params);
  await setCachedResponse(key, content, options);
}

/**
 * Shrani embedding v cache.
 *
 * @param text - Izvirno besedilo
 * @param embedding - Vektor embeddinga
 * @param model - Model embeddinga
 * @param ttlMs - TTL (privzeto 24 ur)
 */
export async function setCachedEmbedding(
  text: string,
  embedding: number[],
  model: string,
  ttlMs: number = 24 * 3_600_000,
): Promise<void> {
  try {
    const key = await generateCacheKey("embedding", { text, model });

    const entry: Omit<CacheEntry, "id"> = {
      tip: "embedding",
      kljuc: key,
      vsebina: { text, embedding, model },
      ustvarjen: new Date(),
      velja_do: new Date(Date.now() + ttlMs),
      size_bytes: embedding.length * 4, // float32 = 4 bytes
      priority: 8, // Embeddingi so dragoceni
    };

    await db.cache.put(entry);
  } catch (error) {
    console.error("Napaka pri shranjevanju embedding cache:", error);
  }
}

/**
 * Pridobi cached embedding.
 *
 * @param text - Izvirno besedilo
 * @param model - Model embeddinga
 * @returns Embedding vektor ali null
 */
export async function getCachedEmbedding(
  text: string,
  model: string,
): Promise<number[] | null> {
  try {
    const key = await generateCacheKey("embedding", { text, model });
    const entry = await db.cache
      .where("kljuc")
      .equals(key)
      .and((e) => new Date(e.velja_do) > new Date())
      .first();

    if (!entry) return null;

    const data = entry.vsebina as { embedding: number[] };
    return data.embedding ?? null;
  } catch (error) {
    console.error("Napaka pri branju embedding cache:", error);
    return null;
  }
}

// ============================================
// GENERIRANJE KLJUČEV
// ============================================

/**
 * Generiraj cache ključ iz tipa in parametrov.
 * Uporabi SHA-256 hash za konsistentne ključe.
 *
 * @param tip - Tip cache-ja
 * @param params - Parametri za hashiranje
 * @returns Hash string
 */
async function generateCacheKey(
  tip: string,
  params: Record<string, unknown>,
): Promise<string> {
  const serializable = JSON.stringify({ tip, ...params });
  const hash = await computeHash(serializable);
  return `${tip}:${hash}`;
}

// ============================================
// EVICTION ( čiščenje)
// ============================================

/**
 * Preveri velikost cache-ja in po potrebi izbriši stare vnose.
 * Uporabi LRU (Least Recently Used) strategijo s prioriteto.
 *
 * Evikcijska pravila:
 * 1. Najprej izbriši potekle vnose
 * 2. Če je še vedno preveliko, izbriši vnose z najnižjo prioriteto
 * 3. Če je še vedno preveliko, izbriši najstarejše vnose
 */
export async function evictOldCache(): Promise<void> {
  try {
    // KORAK 1: Izbriši vse potekle vnose
    const now = new Date();
    const expiredCount = await db.cache.where("velja_do").below(now).delete();

    if (expiredCount > 0) {
      console.debug(`Cache: izbrisanih ${expiredCount} poteklih vnosov`);
    }

    // KORAK 2: Preveri skupno velikost
    const allEntries = await db.cache.toArray();
    const totalBytes = allEntries.reduce((sum, e) => sum + e.size_bytes, 0);
    const totalEntries = allEntries.length;

    if (
      totalBytes <= MAX_CACHE_SIZE_BYTES &&
      totalEntries <= MAX_CACHE_ENTRIES
    ) {
      return; // Ni potrebno čiščenje
    }

    // KORAK 3: Evikcija po prioriteti in starosti
    // Sortiraj: najprej po prioriteti (najnižja first), potem po datumu (najstarejši first)
    const sorted = [...allEntries].sort((a, b) => {
      const priorityDiff = a.priority - b.priority;
      if (priorityDiff !== 0) return priorityDiff;

      return new Date(a.ustvarjen).getTime() - new Date(b.ustvarjen).getTime();
    });

    // Izbriši spodnjo polovico
    const toDelete = sorted.slice(
      0,
      Math.floor(sorted.length * EVICTION_RATIO),
    );

    if (toDelete.length > 0) {
      const idsToDelete = toDelete
        .map((e) => e.id)
        .filter((id): id is number => id !== undefined);

      await db.cache.bulkDelete(idsToDelete);

      console.debug(
        `Cache: evict ${idsToDelete.length} vnosov ` +
          `(${Math.round(totalBytes / 1024 / 1024)}MB -> ocenjeno ` +
          `${Math.round((totalBytes - toDelete.reduce((s, e) => s + e.size_bytes, 0)) / 1024 / 1024)}MB)`,
      );
    }
  } catch (error) {
    console.error("Napaka pri evikciji cache-ja:", error);
  }
}

/**
 * Izbriši ves cache.
 * Uporabno ob spremembi verzije ali uporabnikovi zahtevi.
 *
 * @param tip - Izbriši samo določen tip (opcijsko)
 */
export async function clearCache(tip?: CacheTip): Promise<void> {
  try {
    if (tip) {
      await db.cache.where("tip").equals(tip).delete();
    } else {
      await db.cache.clear();
    }
  } catch (error) {
    console.error("Napaka pri čiščenju cache-ja:", error);
    throw new Error(
      `Napaka pri čiščenju cache-ja: ${(error as Error).message}`,
    );
  }
}

// ============================================
// STATISTIKA CACHE-A
// ============================================

/**
 * Statistika cache-ja
 */
export interface CacheStats {
  /** Skupno število vnosov */
  totalEntries: number;

  /** Skupna velikost v bajtih */
  totalSizeBytes: number;

  /** Velikost v MB */
  totalSizeMB: number;

  /** Število vnosov po tipu */
  byType: Record<CacheTip, { count: number; sizeBytes: number }>;

  /** Najstarejši vnos */
  oldestEntry: Date | null;

  /** Potekli vnosi */
  expiredEntries: number;
}

/**
 * Pridobi statistiko cache-ja.
 *
 * @returns Statistika
 */
export async function getCacheStats(): Promise<CacheStats> {
  try {
    const allEntries = await db.cache.toArray();
    const now = new Date();

    const byType: Record<CacheTip, { count: number; sizeBytes: number }> = {
      api_response: { count: 0, sizeBytes: 0 },
      embedding: { count: 0, sizeBytes: 0 },
      search: { count: 0, sizeBytes: 0 },
      translation: { count: 0, sizeBytes: 0 },
    };

    let oldestDate: Date | null = null;
    let expiredCount = 0;
    let totalBytes = 0;

    for (const entry of allEntries) {
      totalBytes += entry.size_bytes;

      byType[entry.tip].count++;
      byType[entry.tip].sizeBytes += entry.size_bytes;

      const created = new Date(entry.ustvarjen);
      if (!oldestDate || created < oldestDate) {
        oldestDate = created;
      }

      if (new Date(entry.velja_do) <= now) {
        expiredCount++;
      }
    }

    return {
      totalEntries: allEntries.length,
      totalSizeBytes: totalBytes,
      totalSizeMB: Math.round((totalBytes / 1024 / 1024) * 100) / 100,
      byType,
      oldestEntry: oldestDate,
      expiredEntries: expiredCount,
    };
  } catch (error) {
    console.error("Napaka pri pridobivanju statistike cache-ja:", error);
    return {
      totalEntries: 0,
      totalSizeBytes: 0,
      totalSizeMB: 0,
      byType: {
        api_response: { count: 0, sizeBytes: 0 },
        embedding: { count: 0, sizeBytes: 0 },
        search: { count: 0, sizeBytes: 0 },
        translation: { count: 0, sizeBytes: 0 },
      },
      oldestEntry: null,
      expiredEntries: 0,
    };
  }
}

// ============================================
// CACHE INVALIDATION
// ============================================

/**
 * Invalidiraj cache za specifičen vzorec.
 *
 * @param prefix - Prefix ključev za invalidacijo
 * @returns Število izbrisanih vnosov
 */
export async function invalidateCacheByPrefix(prefix: string): Promise<number> {
  try {
    // Dexie ne podpira regex neposredno, zato uporabimo filter
    const entries = await db.cache
      .filter((e) => e.kljuc.startsWith(prefix))
      .toArray();

    const ids = entries
      .map((e) => e.id)
      .filter((id): id is number => id !== undefined);

    await db.cache.bulkDelete(ids);

    return ids.length;
  } catch (error) {
    console.error(`Napaka pri invalidaciji cache za prefix ${prefix}:`, error);
    return 0;
  }
}

/**
 * Invalidiraj vse API response cache za določeno državo.
 * Uporabno, ko se zakonodaja spremeni.
 *
 * @param drzava - Koda države
 * @returns Število izbrisanih vnosov
 */
export async function invalidateCountryCache(drzava: string): Promise<number> {
  return invalidateCacheByPrefix(`api_response:*:${drzava}:`);
}
