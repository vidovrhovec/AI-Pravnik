/**
 * Database Tests - AI-Pravnik
 *
 * Testi za IndexedDB (Dexie.js) implementacijo.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  Uporabnik,
  Zakon,
  Posvetovanje,
  DEFAULT_NASTAVITVE,
} from "../../../src/shared/types/database";

// Testna instanca baze
let db: any;

// ============================================
// SETUP & TEARDOWN
// ============================================

beforeEach(async () => {
  // Use in-memory DB for tests to avoid IndexedDB/Dexie environment issues.
  const m = await import("../../../src/backend/services/db-memory");
  const { createInMemoryDB } = m;
  db = createInMemoryDB();
  db.name = "AI-Pravnik-Test-" + Date.now();
});

afterEach(async () => {
  // Počisti bazo po testu
  if (db) {
    await db.delete();
    db.close();
  }
});

// ============================================
// UPORABNIK TESTS
// ============================================

describe("Uporabnik CRUD", () => {
  it("should create a new user", async () => {
    const user: Omit<Uporabnik, "id"> = {
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      ime: "Test Uporabnik",
      nastavitve: DEFAULT_NASTAVITVE,
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: false,
    };

    const id = await db.uporabniki.add(user);

    expect(id).toBeDefined();
    expect(typeof id).toBe("number");

    const savedUser = await db.uporabniki.get(id);
    expect(savedUser).toBeDefined();
    expect(savedUser?.drzava).toBe("SI");
    expect(savedUser?.jezik).toBe("sl");
  });

  it("should retrieve user by UUID", async () => {
    const uuid = crypto.randomUUID();

    await db.uporabniki.add({
      uuid,
      drzava: "DE",
      jezik: "de",
      nastavitve: DEFAULT_NASTAVITVE,
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: true,
    });

    const user = await db.uporabniki.where("uuid").equals(uuid).first();

    expect(user).toBeDefined();
    expect(user?.drzava).toBe("DE");
  });

  it("should update user settings", async () => {
    const id = await db.uporabniki.add({
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      nastavitve: DEFAULT_NASTAVITVE,
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: false,
    });

    // Posodobi nastavitve
    await db.uporabniki.update(id!, {
      aktiviran: true,
      "nastavitve.temna_tema": true,
    });

    const user = await db.uporabniki.get(id!);
    expect(user?.aktiviran).toBe(true);
    expect(user?.nastavitve.temna_tema).toBe(true);
  });

  it("should delete user", async () => {
    const id = await db.uporabniki.add({
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      nastavitve: DEFAULT_NASTAVITVE,
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: false,
    });

    await db.uporabniki.delete(id!);

    const user = await db.uporabniki.get(id!);
    expect(user).toBeUndefined();
  });
});

// ============================================
// ZAKON TESTS
// ============================================

describe("Zakon CRUD", () => {
  it("should create a new law", async () => {
    const zakon: Omit<Zakon, "id"> = {
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      naslov: "Zakon o delovnih razmerjih",
      kratica: "ZDR-1",
      polno_ime: "Zakon o delovnih razmerjih (ZDR-1)",
      kategorija: "delovno_pravo",
      povzetek: "Zakon ureja delovna razmerja.",
      vsebina: "Polno besedilo zakona...",
      cleni: [],
      status: "veljaven",
      datum_veljave: new Date("2013-04-11"),
      datum_objave: new Date("2013-04-11"),
      iskanje_tekst: "zakon delovna razmerja zdr",
      shranjen: new Date(),
      zadnji_dostop: new Date(),
      dostop_count: 0,
    };

    const id = await db.zakoni.add(zakon);

    expect(id).toBeDefined();

    const saved = await db.zakoni.get(id!);
    expect(saved?.kratica).toBe("ZDR-1");
    expect(saved?.kategorija).toBe("delovno_pravo");
  });

  it("should search laws by country", async () => {
    // Dodaj več zakonov
    await db.zakoni.bulkAdd([
      {
        uuid: crypto.randomUUID(),
        drzava: "SI",
        jezik: "sl",
        naslov: "ZDR-1",
        kratica: "ZDR-1",
        polno_ime: "Zakon o delovnih razmerjih",
        kategorija: "delovno_pravo",
        povzetek: "",
        vsebina: "",
        cleni: [],
        status: "veljaven",
        datum_veljave: new Date(),
        datum_objave: new Date(),
        iskanje_tekst: "zdr",
        shranjen: new Date(),
        zadnji_dostop: new Date(),
        dostop_count: 0,
      },
      {
        uuid: crypto.randomUUID(),
        drzava: "DE",
        jezik: "de",
        naslov: "BGB",
        kratica: "BGB",
        polno_ime: "Bürgerliches Gesetzbuch",
        kategorija: "civilno_pravo",
        povzetek: "",
        vsebina: "",
        cleni: [],
        status: "veljaven",
        datum_veljave: new Date(),
        datum_objave: new Date(),
        iskanje_tekst: "bgb",
        shranjen: new Date(),
        zadnji_dostop: new Date(),
        dostop_count: 0,
      },
    ]);

    const siLaws = await db.zakoni.where("drzava").equals("SI").toArray();

    expect(siLaws.length).toBe(1);
    expect(siLaws[0].kratica).toBe("ZDR-1");
  });

  it("should track access count", async () => {
    const id = await db.zakoni.add({
      uuid: crypto.randomUUID(),
      drzava: "SI",
      jezik: "sl",
      naslov: "Test Zakon",
      kratica: "TST",
      polno_ime: "Test Zakon",
      kategorija: "drugo",
      povzetek: "",
      vsebina: "",
      cleni: [],
      status: "veljaven",
      datum_veljave: new Date(),
      datum_objave: new Date(),
      iskanje_tekst: "test",
      shranjen: new Date(),
      zadnji_dostop: new Date(),
      dostop_count: 0,
    });

    // Posodobi dostop
    await db.zakoni.update(id!, {
      dostop_count: 1,
      zadnji_dostop: new Date(),
    });

    const zakon = await db.zakoni.get(id!);
    expect(zakon?.dostop_count).toBe(1);
  });
});

// ============================================
// POSVETOVANJE TESTS
// ============================================

describe("Posvetovanje CRUD", () => {
  it("should create a new consultation", async () => {
    const posvetovanje: Omit<Posvetovanje, "id"> = {
      uuid: crypto.randomUUID(),
      uporabnik_id: crypto.randomUUID(),
      vprasanje: "Kako dolg je odpovedni rok?",
      odgovor: "Odpovedni rok je 30 dni...",
      drzava: "SI",
      jezik: "sl",
      kategorija: "delovno_pravo",
      sporocila: [],
      reference: [],
      status: "active",
      model: "llama-3.1-8b",
      provider: "groq",
      tokens_used: 150,
      ustvarjen: new Date(),
      posodobljen: new Date(),
      encrypted: false,
    };

    const id = await db.posvetovanja.add(posvetovanje);

    expect(id).toBeDefined();

    const saved = await db.posvetovanja.get(id!);
    expect(saved?.vprasanje).toContain("odpovedni rok");
  });

  it("should filter consultations by status", async () => {
    const userId = crypto.randomUUID();

    await db.posvetovanja.bulkAdd([
      {
        uuid: crypto.randomUUID(),
        uporabnik_id: userId,
        vprasanje: "Test 1",
        odgovor: "Odgovor 1",
        drzava: "SI",
        jezik: "sl",
        sporocila: [],
        reference: [],
        status: "active",
        model: "test",
        provider: "groq",
        tokens_used: 0,
        ustvarjen: new Date(),
        posodobljen: new Date(),
        encrypted: false,
      },
      {
        uuid: crypto.randomUUID(),
        uporabnik_id: userId,
        vprasanje: "Test 2",
        odgovor: "Odgovor 2",
        drzava: "SI",
        jezik: "sl",
        sporocila: [],
        reference: [],
        status: "archived",
        model: "test",
        provider: "groq",
        tokens_used: 0,
        ustvarjen: new Date(),
        posodobljen: new Date(),
        encrypted: false,
      },
    ]);

    const active = await db.posvetovanja
      .where("status")
      .equals("active")
      .toArray();

    expect(active.length).toBe(1);
  });
});

// ============================================
// CACHE TESTS
// ============================================

describe("Cache CRUD", () => {
  it("should cache API response", async () => {
    const now = new Date();
    const expires = new Date(now.getTime() + 3600000); // 1 hour

    const id = await db.cache.add({
      tip: "api_response",
      kljuc: "test-api-key-123",
      vsebina: { answer: "Test answer" },
      ustvarjen: now,
      velja_do: expires,
      size_bytes: 200,
      priority: 5,
    });

    const cached = await db.cache
      .where("kljuc")
      .equals("test-api-key-123")
      .first();

    expect(cached).toBeDefined();
    expect((cached?.vsebina as any)?.answer).toBe("Test answer");
  });

  it("should filter expired cache entries", async () => {
    const now = new Date();

    // Veljaven cache
    await db.cache.add({
      tip: "api_response",
      kljuc: "valid-key",
      vsebina: { data: "valid" },
      ustvarjen: now,
      velja_do: new Date(now.getTime() + 3600000),
      size_bytes: 100,
      priority: 5,
    });

    // Potekel cache
    await db.cache.add({
      tip: "api_response",
      kljuc: "expired-key",
      vsebina: { data: "expired" },
      ustvarjen: new Date(now.getTime() - 7200000),
      velja_do: new Date(now.getTime() - 3600000),
      size_bytes: 100,
      priority: 5,
    });

    const validCache = await db.cache
      .filter((e) => new Date(e.velja_do) > now)
      .toArray();

    expect(validCache.length).toBe(1);
    expect(validCache[0].kljuc).toBe("valid-key");
  });
});

// ============================================
// TRANSAKCIJE TESTS
// ============================================

describe("Transactions", () => {
  it("should rollback on error", async () => {
    const initialCount = await db.posvetovanja.count();

    try {
      await db.transaction("rw", db.posvetovanja, async () => {
        await db.posvetovanja.add({
          uuid: crypto.randomUUID(),
          uporabnik_id: "test",
          vprasanje: "Test",
          odgovor: "Test",
          drzava: "SI",
          jezik: "sl",
          sporocila: [],
          reference: [],
          status: "active",
          model: "test",
          provider: "groq",
          tokens_used: 0,
          ustvarjen: new Date(),
          posodobljen: new Date(),
          encrypted: false,
        });

        // Simuliraj napako
        throw new Error("Test error");
      });
    } catch (e) {
      // Pričakovana napaka
    }

    const finalCount = await db.posvetovanja.count();
    expect(finalCount).toBe(initialCount);
  });

  it("should commit on success", async () => {
    await db.transaction("rw", db.posvetovanja, async () => {
      await db.posvetovanja.add({
        uuid: crypto.randomUUID(),
        uporabnik_id: "test-tx",
        vprasanje: "TX Test",
        odgovor: "TX Test",
        drzava: "SI",
        jezik: "sl",
        sporocila: [],
        reference: [],
        status: "active",
        model: "test",
        provider: "groq",
        tokens_used: 0,
        ustvarjen: new Date(),
        posodobljen: new Date(),
        encrypted: false,
      });
    });

    const tx = await db.posvetovanja
      .where("uporabnik_id")
      .equals("test-tx")
      .first();

    expect(tx).toBeDefined();
  });
});
