/**
 * Zakoni Queries - AI-Pravnik
 *
 * Poizvedbe za delo z zakoni: iskanje, filtriranje, nalaganje.
 *
 * @version 1.0.0
 */

import { db } from "../db";
import {
  Zakon,
  ZakonSearchResult,
  SearchLawsOptions,
  KategorijaZakona,
  Člen,
} from "../../../shared/types/database";

// ============================================
// OSNOVNE POIZVEDBE
// ============================================

/**
 * Pridobi vse zakone za določeno državo.
 *
 * @param drzava - ISO 3166-1 alpha-2 koda države
 * @param limit - Maksimalno število rezultatov (privzeto 50)
 * @returns Seznam zakonov
 */
export async function getLawsByCountry(
  drzava: string,
  limit: number = 50,
): Promise<Zakon[]> {
  try {
    return await db.zakoni
      .where("drzava")
      .equals(drzava)
      .limit(limit)
      .toArray();
  } catch (error) {
    console.error(
      `Napaka pri pridobivanju zakonov za državo ${drzava}:`,
      error,
    );
    return [];
  }
}

/**
 * Pridobi zakon po UUID.
 *
 * @param uuid - UUID zakona
 * @returns Zakon ali null
 */
export async function getLawByUuid(uuid: string): Promise<Zakon | undefined> {
  try {
    return await db.zakoni.where("uuid").equals(uuid).first();
  } catch (error) {
    console.error(`Napaka pri pridobivanju zakona ${uuid}:`, error);
    return undefined;
  }
}

/**
 * Pridobi zakon po kratici.
 *
 * @param kratica - Kratica zakona (npr. 'ZDR-1')
 * @param drzava - Država (opcijsko, za natančnejše iskanje)
 * @returns Zakon ali undefined
 */
export async function getLawByKratica(
  kratica: string,
  drzava?: string,
): Promise<Zakon | undefined> {
  try {
    let query = db.zakoni.where("kratica").equals(kratica);

    const results = await query.toArray();

    if (drzava) {
      return results.find((z) => z.drzava === drzava);
    }

    return results[0];
  } catch (error) {
    console.error(`Napaka pri iskanju zakona s kratico ${kratica}:`, error);
    return undefined;
  }
}

/**
 * Pridobi zakon s členi.
 * Členi so embedani v Zakon entiteto, zato ni potrebna ločena poizvedba.
 *
 * @param uuid - UUID zakona
 * @returns Zakon s členi ali null
 */
export async function getZakonWithCleni(uuid: string): Promise<Zakon | null> {
  const zakon = await getLawByUuid(uuid);

  if (!zakon) return null;

  // Členi so že v zakonu, posodobi dostop
  if (zakon.id !== undefined) {
    await db.zakoni.update(zakon.id, {
      zadnji_dostop: new Date(),
      dostop_count: zakon.dostop_count + 1,
    });
  }

  return zakon;
}

/**
 * Pridobi specifičen člen zakona.
 *
 * @param zakonUuid - UUID zakona
 * @param stevilka - Številka člena
 * @returns Člen ali null
 */
export async function getClen(
  zakonUuid: string,
  stevilka: string,
): Promise<Člen | null> {
  const zakon = await getLawByUuid(zakonUuid);

  if (!zakon) return null;

  const clen = zakon.cleni.find((c) => c.stevilka === stevilka);
  return clen ?? null;
}

// ============================================
// LAZY LOADING & PAGINATION
// ============================================

/**
 * Naloži več zakonov za infinite scroll.
 *
 * @param drzava - Država
 * @param offset - Offset (začetni položaj)
 * @param limit - Število rezultatov (privzeto 20)
 * @returns Seznam zakonov
 */
export async function loadMoreLaws(
  drzava: string,
  offset: number,
  limit: number = 20,
): Promise<Zakon[]> {
  try {
    return await db.zakoni
      .where("drzava")
      .equals(drzava)
      .offset(offset)
      .limit(limit)
      .toArray();
  } catch (error) {
    console.error("Napaka pri nalaganju zakonov:", error);
    return [];
  }
}

/**
 * Pridobi zakone po kategoriji.
 *
 * @param kategorija - Kategorija zakona
 * @param drzava - Država (opcijsko)
 * @returns Seznam zakonov
 */
export async function getLawsByCategory(
  kategorija: KategorijaZakona,
  drzava?: string,
): Promise<Zakon[]> {
  try {
    const results = await db.zakoni
      .where("kategorija")
      .equals(kategorija)
      .toArray();

    if (drzava) {
      return results.filter((z) => z.drzava === drzava);
    }

    return results;
  } catch (error) {
    console.error(
      `Napaka pri pridobivanju zakonov za kategorijo ${kategorija}:`,
      error,
    );
    return [];
  }
}

// ============================================
// FUZZY SEARCH
// ============================================

/**
 * Normaliziraj besedilo za iskanje.
 * Odstrani diakritiko, pretvori v male črke.
 *
 * @param text - Besedilo za normalizacijo
 * @returns Normalizirano besedilo
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Odstrani diakritiko
    .replace(/[^\w\s]/g, " ") // Samo alfanumerični in presledki
    .replace(/\s+/g, " ") // Združi presledke
    .trim();
}

/**
 * Izračunaj simple relevance score.
 * Temelji na številu ujemajočih besed in poziciji.
 *
 * @param query - Iskalni niz (normaliziran)
 * @param text - Besedilo za primerjavo (normalizirano)
 * @returns Score 0-1
 */
function calculateRelevanceScore(query: string, text: string): number {
  const queryWords = query.split(" ").filter((w) => w.length > 1);
  if (queryWords.length === 0) return 0;

  let matches = 0;
  let exactMatches = 0;

  for (const word of queryWords) {
    if (text.includes(word)) {
      matches++;
      // Bonus za natančen match na začetku besede
      const wordBoundaryRegex = new RegExp(`\\b${escapeRegex(word)}`, "i");
      if (wordBoundaryRegex.test(text)) {
        exactMatches++;
      }
    }
  }

  // Utež: natančni matchi so vrednejši
  const wordScore = matches / queryWords.length;
  const exactBonus = exactMatches / queryWords.length;

  return Math.min(1, wordScore * 0.6 + exactBonus * 0.4);
}

/**
 * Escape regex special characters.
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Poišči zakone po ključnih besedah (fuzzy search).
 *
 * Iskanje deluje po:
 * 1. Naslov zakona
 * 2. Kratica zakona
 * 3. Polno ime
 * 4. Iskalno besedilo (normalizirano)
 *
 * @param query - Iskalni niz
 * @param options - Opcije za filtriranje
 * @returns Seznam rezultatov s score-ji
 */
export async function searchLaws(
  query: string,
  options: SearchLawsOptions = {},
): Promise<ZakonSearchResult[]> {
  const { drzava, jezik, kategorija, limit = 20, offset = 0 } = options;

  if (!query.trim()) {
    return [];
  }

  const normalizedQuery = normalizeText(query);

  try {
    // Začni s predfiltrom po državi (najhitrejši indeks)
    let collection = drzava
      ? db.zakoni.where("drzava").equals(drzava)
      : db.zakoni.toCollection();

    let results = await collection.toArray();

    // Dodatni filtri
    if (jezik) {
      results = results.filter((z) => z.jezik === jezik);
    }

    if (kategorija) {
      results = results.filter((z) => z.kategorija === kategorija);
    }

    // Fuzzy search - izračunaj score za vsak zakon
    const scored: ZakonSearchResult[] = [];

    for (const zakon of results) {
      const titleScore = calculateRelevanceScore(
        normalizedQuery,
        normalizeText(zakon.naslov),
      );
      const kraticaScore = calculateRelevanceScore(
        normalizedQuery,
        normalizeText(zakon.kratica),
      );
      const fullNameScore = calculateRelevanceScore(
        normalizedQuery,
        normalizeText(zakon.polno_ime),
      );
      const searchTextScore = calculateRelevanceScore(
        normalizedQuery,
        normalizeText(zakon.iskanje_tekst),
      );

      // Uteženi povprečni score
      const maxScore = Math.max(
        titleScore,
        kraticaScore,
        fullNameScore,
        searchTextScore,
      );
      const weightedScore =
        kraticaScore * 0.3 + // Kratica je zelo pomembna
        titleScore * 0.3 + // Naslov je pomemben
        fullNameScore * 0.2 + // Polno ime
        searchTextScore * 0.2; // Iskalno besedilo

      const finalScore = Math.max(maxScore, weightedScore);

      if (finalScore > 0) {
        // Poišči ujemajoče fragmente za prikaz
        const fragments = findFragments(normalizedQuery, zakon);

        scored.push({
          zakon,
          score: finalScore,
          fragments,
        });
      }
    }

    // Sortiraj po score (najvišji najprej)
    scored.sort((a, b) => b.score - a.score);

    // Paginacija
    return scored.slice(offset, offset + limit);
  } catch (error) {
    console.error("Napaka pri iskanju zakonov:", error);
    return [];
  }
}

/**
 * Poišči ujemajoče fragmente v zakonu za prikaz.
 *
 * @param query - Normaliziran iskalni niz
 * @param zakon - Zakon za iskanje fragmentov
 * @returns Seznam fragmentov
 */
function findFragments(query: string, zakon: Zakon): string[] {
  const fragments: string[] = [];
  const queryWords = query.split(" ").filter((w) => w.length > 2);

  // Išči v naslovu
  const normaliziranNaslov = normalizeText(zakon.naslov);
  for (const word of queryWords) {
    if (normaliziranNaslov.includes(word)) {
      fragments.push(zakon.naslov);
      break;
    }
  }

  // Išči v členih (max 3 fragmenti)
  for (const clen of zakon.cleni.slice(0, 50)) {
    if (fragments.length >= 3) break;

    const normalizedContent = normalizeText(clen.vsebina);
    for (const word of queryWords) {
      if (normalizedContent.includes(word)) {
        // Vzemi max 150 znakov okoli ujemanja
        const idx = clen.vsebina.toLowerCase().indexOf(word);
        if (idx !== -1) {
          const start = Math.max(0, idx - 50);
          const end = Math.min(clen.vsebina.length, idx + word.length + 50);
          let fragment = clen.vsebina.substring(start, end);
          if (start > 0) fragment = "..." + fragment;
          if (end < clen.vsebina.length) fragment = fragment + "...";
          fragments.push(`Člen ${clen.stevilka}: ${fragment}`);
        }
        break;
      }
    }
  }

  return fragments;
}

// ============================================
// SHRANJEVANJE ZAKONOV
// ============================================

/**
 * Shrani zakon v bazo.
 * Če zakon z istim UUID že obstaja, ga posodobi.
 *
 * @param zakon - Zakon za shranjevanje
 * @returns ID shranjenega zakona
 */
export async function saveLaw(zakon: Zakon): Promise<number> {
  try {
    // Preveri, ali zakon že obstaja
    const existing = await db.zakoni.where("uuid").equals(zakon.uuid).first();

    if (existing?.id !== undefined) {
      // Posodobi obstoječega
      await db.zakoni.update(existing.id, {
        ...zakon,
        id: existing.id,
        zadnji_dostop: new Date(),
        dostop_count: existing.dostop_count + 1,
      });
      return existing.id;
    }

    // Dodaj novega
    const id = await db.zakoni.add({
      ...zakon,
      shranjen: new Date(),
      zadnji_dostop: new Date(),
      dostop_count: 0,
    });

    return id as number;
  } catch (error) {
    console.error("Napaka pri shranjevanju zakona:", error);
    throw new Error(
      `Napaka pri shranjevanju zakona: ${(error as Error).message}`,
    );
  }
}

/**
 * Množično shrani zakone (bulk add).
 *
 * @param zakoni - Seznam zakonov za shranjevanje
 * @returns Število shranjenih zakonov
 */
export async function bulkSaveLaws(zakoni: Zakon[]): Promise<number> {
  try {
    // Preveri existing UUIDs
    const existingUuids = new Set(
      (await db.zakoni.toArray()).map((z) => z.uuid),
    );

    const newLaws = zakoni.filter((z) => !existingUuids.has(z.uuid));
    const updatedLaws = zakoni.filter((z) => existingUuids.has(z.uuid));

    // Bulk add novih
    if (newLaws.length > 0) {
      await db.zakoni.bulkAdd(
        newLaws.map((z) => ({
          ...z,
          shranjen: new Date(),
          zadnji_dostop: new Date(),
          dostop_count: 0,
        })),
      );
    }

    // Bulk update obstoječih
    for (const zakon of updatedLaws) {
      const existing = await db.zakoni.where("uuid").equals(zakon.uuid).first();

      if (existing?.id !== undefined) {
        await db.zakoni.update(existing.id, zakon);
      }
    }

    return newLaws.length + updatedLaws.length;
  } catch (error) {
    console.error("Napaka pri množičnem shranjevanju zakonov:", error);
    throw new Error(
      `Napaka pri množičnem shranjevanju: ${(error as Error).message}`,
    );
  }
}

/**
 * Izbriši zakon iz baze.
 *
 * @param uuid - UUID zakona
 */
export async function deleteLaw(uuid: string): Promise<void> {
  try {
    await db.zakoni.where("uuid").equals(uuid).delete();
  } catch (error) {
    console.error(`Napaka pri brisanju zakona ${uuid}:`, error);
    throw new Error(`Napaka pri brisanju zakona: ${(error as Error).message}`);
  }
}

/**
 * Pridobi število zakonov po državah.
 *
 * @returns Record z državo in številom zakonov
 */
export async function getLawCountByCountry(): Promise<Record<string, number>> {
  try {
    const allLaws = await db.zakoni.toArray();
    const counts: Record<string, number> = {};

    for (const zakon of allLaws) {
      counts[zakon.drzava] = (counts[zakon.drzava] || 0) + 1;
    }

    return counts;
  } catch (error) {
    console.error("Napaka pri štetju zakonov:", error);
    return {};
  }
}
