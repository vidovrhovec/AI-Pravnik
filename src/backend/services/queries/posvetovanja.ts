/**
 * Posvetovanja Queries - AI-Pravnik
 *
 * Poizvedbe za delo s posvetovanji: zgodovina, shranjevanje, brisanje.
 *
 * @version 1.0.0
 */

import { db } from "../db";
import {
  Posvetovanje,
  Sporočilo,
  Referenca,
  PosvetovanjeWithDetails,
  PosvetovanjeStatus,
  ProviderType,
  KategorijaZakona,
} from "../../../shared/types/database";

// ============================================
// OSNOVNE POIZVEDBE
// ============================================

/**
 * Pridobi posvetovanje po ID.
 *
 * @param id - ID posvetovanja (auto-increment)
 * @returns Posvetovanje ali undefined
 */
export async function getConsultationById(
  id: number,
): Promise<Posvetovanje | undefined> {
  try {
    return await db.posvetovanja.get(id);
  } catch (error) {
    console.error(`Napaka pri pridobivanju posvetovanja ${id}:`, error);
    return undefined;
  }
}

/**
 * Pridobi posvetovanje po UUID.
 *
 * @param uuid - UUID posvetovanja
 * @returns Posvetovanje ali undefined
 */
export async function getConsultationByUuid(
  uuid: string,
): Promise<Posvetovanje | undefined> {
  try {
    return await db.posvetovanja.where("uuid").equals(uuid).first();
  } catch (error) {
    console.error(`Napaka pri pridobivanju posvetovanja ${uuid}:`, error);
    return undefined;
  }
}

/**
 * Pridobi zadnja posvetovanja uporabnika.
 *
 * @param userId - ID uporabnika (UUID)
 * @param limit - Maksimalno število (privzeto 10)
 * @returns Seznam posvetovanj, sortiranih po datumu (najnovejši najprej)
 */
export async function getConsultationHistory(
  userId: string,
  limit: number = 10,
): Promise<Posvetovanje[]> {
  try {
    const allConsultations = await db.posvetovanja
      .where("uporabnik_id")
      .equals(userId)
      .toArray();

    // Filtriraj izbrisana in sortiraj po datumu
    return allConsultations
      .filter((p) => p.status !== "deleted")
      .sort(
        (a, b) =>
          new Date(b.ustvarjen).getTime() - new Date(a.ustvarjen).getTime(),
      )
      .slice(0, limit);
  } catch (error) {
    console.error(`Napaka pri pridobivanju zgodovine za ${userId}:`, error);
    return [];
  }
}

/**
 * Pridobi posvetovanje z vsemi sorodnimi entitetami.
 * Vključuje sporočila, reference in zakone.
 *
 * @param uuid - UUID posvetovanja
 * @returns Posvetovanje z detajli ali null
 */
export async function getConsultationWithDetails(
  uuid: string,
): Promise<PosvetovanjeWithDetails | null> {
  try {
    const posvetovanje = await getConsultationByUuid(uuid);

    if (!posvetovanje) return null;

    // Sporočila so embedana v entiteto, a lahko jih poiščemo tudi ločeno
    // za starejše posvetovanja, kjer so bila shranjena ločeno
    let sporocila = posvetovanje.sporocila || [];

    if (sporocila.length === 0 && posvetovanje.id !== undefined) {
      // Fallback: poizvedi iz tabele sporočil
      sporocila = await db.sporocila
        .where("posvetovanje_id")
        .equals(String(posvetovanje.id))
        .sortBy("cas");
    }

    // Reference so embedane v entiteto
    let reference = posvetovanje.reference || [];

    if (reference.length === 0 && posvetovanje.id !== undefined) {
      reference = await db.reference
        .where("posvetovanje_id")
        .equals(String(posvetovanje.id))
        .toArray();
    }

    // Pridobi zakone za reference
    const zakonIds = [...new Set(reference.map((r) => r.zakon_id))];
    const zakoni = [];

    for (const zakonId of zakonIds) {
      const zakon = await db.zakoni.where("uuid").equals(zakonId).first();

      if (zakon) {
        zakoni.push(zakon);
      }
    }

    return {
      posvetovanje,
      sporocila,
      reference,
      zakoni,
    };
  } catch (error) {
    console.error(`Napaka pri pridobivanju detajlov za ${uuid}:`, error);
    return null;
  }
}

// ============================================
// SHRANJEVANJE
// ============================================

/**
 * Podatki za novo posvetovanje
 */
export interface NewConsultationData {
  /** ID uporabnika (UUID) */
  uporabnik_id: string;

  /** Vprašanje uporabnika */
  vprasanje: string;

  /** AI odgovor */
  odgovor: string;

  /** Država */
  drzava: string;

  /** Jezik */
  jezik: string;

  /** Uporabljeni model */
  model: string;

  /** Uporabljeni provider */
  provider: ProviderType;

  /** Kategorija (opcijsko) */
  kategorija?: KategorijaZakona;

  /** Sporočila */
  sporocila: Sporočilo[];

  /** Reference na zakone */
  reference: Referenca[];

  /** Skupni tokeni */
  tokens_used: number;
}

/**
 * Shrani novo posvetovanje.
 *
 * @param data - Podatki za novo posvetovanje
 * @returns ID shranjenega posvetovanja
 */
export async function saveConsultation(
  data: NewConsultationData,
): Promise<number> {
  try {
    const now = new Date();

    // Ustvari naslov iz vprašanja (max 80 znakov)
    const naslov =
      data.vprasanje.length > 80
        ? data.vprasanje.substring(0, 77) + "..."
        : data.vprasanje;

    const posvetovanje: Omit<Posvetovanje, "id"> = {
      uuid: crypto.randomUUID(),
      uporabnik_id: data.uporabnik_id,
      naslov,
      vprasanje: data.vprasanje,
      odgovor: data.odgovor,
      drzava: data.drzava,
      jezik: data.jezik,
      kategorija: data.kategorija,
      sporocila: data.sporocila,
      reference: data.reference,
      status: "active",
      model: data.model,
      provider: data.provider,
      tokens_used: data.tokens_used,
      ustvarjen: now,
      posodobljen: now,
      encrypted: false,
    };

    const id = await db.posvetovanja.add(posvetovanje);

    // Shrani tudi sporočila ločeno za hitrejše poizvedbe
    if (data.sporocila.length > 0 && id !== undefined) {
      const sporocilaWithId = data.sporocila.map((s) => ({
        ...s,
        posvetovanje_id: String(id),
      }));

      await db.sporocila.bulkAdd(sporocilaWithId);
    }

    // Shrani reference ločeno
    if (data.reference.length > 0 && id !== undefined) {
      const referenceWithId = data.reference.map((r) => ({
        ...r,
        posvetovanje_id: String(id),
      }));

      await db.reference.bulkAdd(referenceWithId);
    }

    return id as number;
  } catch (error) {
    console.error("Napaka pri shranjevanju posvetovanja:", error);
    throw new Error(`Napaka pri shranjevanju: ${(error as Error).message}`);
  }
}

/**
 * Dodaj sporočilo v obstoječe posvetovanje.
 *
 * @param posvetovanjeId - ID posvetovanja
 * @param sporočilo - Novo sporočilo
 */
export async function addMessage(
  posvetovanjeId: number,
  sporočilo: Omit<Sporočilo, "posvetovanje_id">,
): Promise<void> {
  try {
    const posvetovanje = await db.posvetovanja.get(posvetovanjeId);
    if (!posvetovanje) {
      throw new Error(`Posvetovanje ${posvetovanjeId} ne obstaja`);
    }

    const fullSporočilo: Sporočilo = {
      ...sporočilo,
      posvetovanje_id: String(posvetovanjeId),
    };

    // Posodobi embedana sporočila
    const updatedSporocila = [...posvetovanje.sporocila, fullSporočilo];

    await db.posvetovanja.update(posvetovanjeId, {
      sporocila: updatedSporocila,
      posodobljen: new Date(),
      tokens_used: posvetovanje.tokens_used + (sporočilo.tokens?.total ?? 0),
    });

    // Shrani tudi ločeno
    await db.sporocila.add(fullSporočilo);
  } catch (error) {
    console.error(`Napaka pri dodajanju sporočila v ${posvetovanjeId}:`, error);
    throw new Error(
      `Napaka pri dodajanju sporočila: ${(error as Error).message}`,
    );
  }
}

// ============================================
// POSODABLJANJE STATUSA
// ============================================

/**
 * Arhiviraj posvetovanje.
 *
 * @param id - ID posvetovanja
 */
export async function archiveConsultation(id: number): Promise<void> {
  try {
    await db.posvetovanja.update(id, {
      status: "archived" as PosvetovanjeStatus,
      posodobljen: new Date(),
    });
  } catch (error) {
    console.error(`Napaka pri arhiviranju posvetovanja ${id}:`, error);
    throw new Error(`Napaka pri arhiviranju: ${(error as Error).message}`);
  }
}

/**
 * Označi posvetovanje kot izbrisano (soft delete).
 *
 * @param id - ID posvetovanja
 */
export async function deleteConsultation(id: number): Promise<void> {
  try {
    await db.posvetovanja.update(id, {
      status: "deleted" as PosvetovanjeStatus,
      posodobljen: new Date(),
    });
  } catch (error) {
    console.error(`Napaka pri brisanju posvetovanja ${id}:`, error);
    throw new Error(`Napaka pri brisanju: ${(error as Error).message}`);
  }
}

/**
 * Trajno izbriši posvetovanje in vse sorodne entitete.
 *
 * @param id - ID posvetovanja
 */
export async function permanentlyDeleteConsultation(id: number): Promise<void> {
  try {
    const posvetovanje = await db.posvetovanja.get(id);
    if (!posvetovanje) return;

    await db.transaction(
      "rw",
      db.posvetovanja,
      db.sporocila,
      db.reference,
      async () => {
        // Izbriši sporočila
        await db.sporocila.where("posvetovanje_id").equals(String(id)).delete();

        // Izbriši reference
        await db.reference.where("posvetovanje_id").equals(String(id)).delete();

        // Izbriši posvetovanje
        await db.posvetovanja.delete(id);
      },
    );
  } catch (error) {
    console.error(`Napaka pri trajnem brisanju posvetovanja ${id}:`, error);
    throw new Error(`Napaka pri trajnem brisanju: ${(error as Error).message}`);
  }
}

// ============================================
// STATISTIKA
// ============================================

/**
 * Statistika posvetovanj
 */
export interface ConsultationStats {
  /** Skupno število aktivnih */
  active: number;

  /** Skupno število arhiviranih */
  archived: number;

  /** Skupno število izbrisanih */
  deleted: number;

  /** Skupni tokeni */
  totalTokens: number;

  /** Povprečni tokeni na posvetovanje */
  avgTokens: number;

  /** Najpogostejši provider */
  topProvider: ProviderType | null;

  /** Najpogostejša kategorija */
  topCategory: KategorijaZakona | null;
}

/**
 * Pridobi statistiko posvetovanj za uporabnika.
 *
 * @param userId - ID uporabnika (UUID)
 * @returns Statistika
 */
export async function getConsultationStats(
  userId: string,
): Promise<ConsultationStats> {
  try {
    const all = await db.posvetovanja
      .where("uporabnik_id")
      .equals(userId)
      .toArray();

    const active = all.filter((p) => p.status === "active").length;
    const archived = all.filter((p) => p.status === "archived").length;
    const deleted = all.filter((p) => p.status === "deleted").length;
    const totalTokens = all.reduce((sum, p) => sum + p.tokens_used, 0);

    // Najdi najpogostejšega providerja
    const providerCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};

    for (const p of all) {
      providerCounts[p.provider] = (providerCounts[p.provider] || 0) + 1;
      if (p.kategorija) {
        categoryCounts[p.kategorija] = (categoryCounts[p.kategorija] || 0) + 1;
      }
    }

    const topProvider =
      (Object.entries(providerCounts).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] as ProviderType | null) ?? null;

    const topCategory =
      (Object.entries(categoryCounts).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] as KategorijaZakona | null) ?? null;

    return {
      active,
      archived,
      deleted,
      totalTokens,
      avgTokens: all.length > 0 ? Math.round(totalTokens / all.length) : 0,
      topProvider,
      topCategory,
    };
  } catch (error) {
    console.error("Napaka pri pridobivanju statistike:", error);
    return {
      active: 0,
      archived: 0,
      deleted: 0,
      totalTokens: 0,
      avgTokens: 0,
      topProvider: null,
      topCategory: null,
    };
  }
}
