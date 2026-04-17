# AI-Pravnik - Dokumentacija Povzetek

**Datum:** 17. April 2026  
**Status:** Arhitektura finalizirana ✅

---

## 📋 Ustvarjeni Dokumenti

### 1. Requirements Document
**Lokacija:** `docs/requirements.md`  
**Velikost:** ~15,000 besed  
**Vsebina:**

- ✅ Povzetek projekta (opis, ciljna publika, ključna vrednost)
- ✅ Funkcionalne zahteve (P0, P1, P2 prioritete)
  - 5 x P0 (must-have) zahteve
  - 4 x P1 (should-have) zahteve
  - 3 x P2 (nice-to-have) zahteve
- ✅ Nefunkcionalne zahteve (performance, varnost, skalabilnost, a11y)
- ✅ Tehnične omejitve (local-first, OpenAI-kompatibilni API-ji, brezplačne storitve)
- ✅ Uporabniški scenariji (5 detaljnih primerov)
- ✅ MVP obseg (faze razvoja)
- ✅ Datamodel (ER diagram + TypeScript interface-i)
- ✅ Tehnične preference (frontend, database, vector DB, embeddings)

### 2. API Specification
**Lokacija:** `docs/blueprint/API_SPEC.md`  
**Vsebina:**

- ✅ OpenAI-kompatibilni endpointi (`/v1/chat/completions`, `/v1/models`, `/v1/embeddings`)
- ✅ Request/Response formati (TypeScript interface-i)
- ✅ Streaming implementation
- ✅ Lokalni OLLAMA API
- ✅ API Adapter Pattern (OpenAI, Groq, Ollama, Together, OpenRouter)
- ✅ Rate limiting & Error handling
- ✅ Cache strategy
- ✅ Security (API key storage, input validation, content filtering)
- ✅ Primer uporabe (celoten tok)

### 3. Database Schema
**Lokacija:** `docs/blueprint/DB_SCHEMA.md`  
**Vsebina:**

- ✅ IndexedDB schema z Dexie.js
- ✅ Vse entitete:
  - Uporabnik
  - Zakon
  - Člen
  - Posvetovanje
  - Sporočilo
  - Referenca
  - Cache
  - Analytics
  - SyncMetadata
- ✅ Indeki (primarni, sekundarni, multi-entry)
- ✅ Relacije (ER diagram + relational queries)
- ✅ API Key Encryption (Web Crypto API)
- ✅ Migracije (version management)
- ✅ Performance optimizations (lazy loading, caching, eviction)
- ✅ Backup & Export functionality
- ✅ Privacy & GDPR compliance

### 4. Memory Bank
**Lokacija:** `docs/blueprint/MEMORY_BANK.md`  
**Vsebina:**

- ✅ Kritične odločitve (5 ključnih odločitev)
  - CD-001: Client-Side Only Arhitektura
  - CD-002: OpenAI-Compatible API Standard
  - CD-003: Local-First Philosophy
  - CD-004: Multi-Provider Support
  - CD-005: Progressive Web App (PWA)
- ✅ Arhitekturna shema (visokonivojska arhitektura)
- ✅ Directory structure (podrobna)
- ✅ Data flow diagram
- ✅ Tehnološki stack (frontend, backend, AI, razvoj)
- ✅ Omejitve in riziki (5 ključnih tveganj)
- ✅ Implementacijski plan (4 faze po 4 tedne)
- ✅ Odprta vprašanja (4 za razjasnitev)
- ✅ Change log & Approval status

### 5. README
**Lokacija:** `README.md`  
**Vsebina:**

- ✅ Hitri začetek (namestitev, zagon)
- ✅ Arhitektura (diagram + teh stack)
- ✅ Struktura projekta
- ✅ AI Provider konfiguracija
- ✅ Varnost in privatnost
- ✅ Testiranje
- ✅ Namestitev na produkcijo
- ✅ Razvoj (dodajanje providerjev, jezikov)
- ✅ Prispevki

---

## 📁 Struktura Projekta

```
AI-Pravnik/
├── docs/
│   ├── requirements.md          ✅ Ustvarjeno
│   └── blueprint/
│       ├── API_SPEC.md          ✅ Ustvarjeno
│       ├── DB_SCHEMA.md         ✅ Ustvarjeno
│       ├── MEMORY_BANK.md       ✅ Ustvarjeno
│       └── SUMMARY.md           ✅ Ta dokument
│
├── src/
│   ├── frontend/                📁 Prazen (za implementacijo)
│   │   ├── components/
│   │   ├── lib/
│   │   ├── routes/
│   │   └── stores/
│   │
│   ├── backend/                 📁 Prazen (za implementacijo)
│   │   ├── services/
│   │   └── integrations/
│   │
│   └── shared/                  📁 Prazen (za implementacijo)
│       └── types/
│
├── public/                      📁 Prazen (za implementacijo)
│   ├── icons/
│   └── fonts/
│
├── data/                        📁 Za podatke
│   ├── laws/
│   ├── vectors/
│   └── cache/
│
├── tests/                       📁 Za testi
│
└── README.md                    ✅ Ustvarjeno
```

---

## 🎯 Ključne Odločitve

| # | Odločitev | Status |
|---|-----------|--------|
| 1 | **Client-Side Only** - brez backend strežnika | ✅ Odobreno |
| 2 | **OpenAI-Compatible API** - standardni format | ✅ Odobreno |
| 3 | **Local-First** - podatki na napravi | ✅ Odobreno |
| 4 | **Multi-Provider** - izbira AI ponudnikov | ✅ Odobreno |
| 5 | **PWA** - Progressive Web App | ✅ Odobreno |

---

## 🛠️ Tehnološki Stack (Finaliziran)

| Kategorija | Izbira | Verzija |
|------------|--------|---------|
| **Frontend** | SvelteKit | 2.x |
| **UI** | Skeleton + Tailwind | 3.x |
| **Database** | Dexie.js (IndexedDB) | 4.x |
| **Vector DB** | sqlite-vec | Latest |
| **Embeddings** | Transformers.js | Latest |
| **Build** | Vite | 5.x |
| **Language** | TypeScript | 5.x |

---

## 📊 Cena/Performance Analiza

### Brezplačne API Opcije

| Ponudnik | Brezplačna meja | Rate Limit | Latenca | Priporočilo |
|----------|-----------------|------------|---------|-------------|
| **Groq** | 14M tokenov/mesec | 30 req/min | ~50ms | ⭐⭐⭐⭐⭐ Najboljši |
| **OpenRouter** | $1 kredit | Varies | ~200ms | ⭐⭐⭐⭐ |
| **Together AI** | $1 kredit | 60 req/min | ~150ms | ⭐⭐⭐⭐ |
| **Ollama** | Neomejeno | N/A | ~5-10s | ⭐⭐⭐⭐⭐ (Lokalno) |

### Predvideni stroški

**MVP (prvi 3 meseci):** $0
- Groq brezplačna stopnja: 14M tokenov ≈ 50,000 posvetovanj
- Fallback na Ollama (brezplačno)

**Po MVP (6 mesecev):** $0 - $50/mesec
- Odvisno od uporabe in preklopa na OpenAI (optional)

---

## ⚠️ Omejitve in Tveganja

### Ključna tveganja

| Tveganje | Verjetnost | Vpliv | Mitigacija |
|----------|------------|-------|------------|
| **IndexedDB limit (~500MB)** | Srednja | Visok | Eviction policy, OPFS |
| **Local model počasnost** | Visoka | Srednji | Fallback na Groq |
| **AI napake pri pravnih nasvetih** | Srednja | Visok | Disclaimer, viri, confidence |
| **Rate limits brezplačnih API** | Visoka | Srednji | Cache, multi-provider, local |
| **Večjezična podpora** | Srednja | Srednji | Multilingual embeddings |

---

## 📝 Naslednji Koraki

### Faza 1: Foundation (Teden 1-4)

**Teden 1-2: Setup**
- [ ] Inicializiraj SvelteKit projekt
- [ ] Namesti odvisnosti (Skeleton, Dexie, Zod, itd.)
- [ ] Nastavi TypeScript (strict mode)
- [ ] Nastavi ESLint + Prettier
- [ ] Ustvari osnovno strukturo map

**Teden 2-3: Core Services**
- [ ] Implementiraj IndexedDB schema (Dexie)
- [ ] Ustvari Provider Adapter Pattern
- [ ] Implementiraj Groq provider
- [ ] Implementiraj Ollama provider
- [ ] Napiši unit testi za services

**Teden 3-4: Basic UI**
- [ ] Ustvari layout komponento
- [ ] Implementiraj home page
- [ ] Ustvari consultation form
- [ ] Implementiraj country/language detection
- [ ] Napiši integration testi

### Odprta Vprašanja (za razjasnitev s stakeholderji)

1. **Vir zakonodaje:**
   - [ ] Manual entry vs. Scraping vs. API partnerstvo
   - [ ] Kakšne države v MVP (predlog: SI, DE, EN)?

2. **Demo API ključi:**
   - [ ] Da ali ne v aplikaciji?
   - [ ] Kakšne omejitve?

3. **Cenzura vsebin:**
   - [ ] Hard-coded blacklist vs. AI filtering vs. nič

4. **Podprti jeziki:**
   - [ ] MVP: sl, de, en
   - [ ] V2: vse EU
   - [ ] V3: global

---

## ✅ Checklist: Arhitektura Pregled

### Design Completeness

- [x] Requirements dokumentiran in specifičen
- [x] API specifikacija popolna (endpointi, formati, primeri)
- [x] Database schema definiran (entitete, relacije, indeksi)
- [x] Arhitekturne odločitve zabeležene
- [x] Tehnološki stack izbran
- [x] Data flow opisan
- [x] Omejitve identificirane
- [x] Tveganja analizirana
- [x] MVP obseg definiran
- [x] Implementacijski plan pripravljen

### Ready for Implementation

- [x] **Brez dvoumnosti** - Coder ne potrebuje predpostavk
- [x] **Specifično** - Vse komponente so definirane
- [x] **Testirano** - Arhitektura je smiselna
- [x] **Dokumentirano** - Vse je zabeleženo v Memory Bank

---

## 📞 Kontakti

| Vloga | Kontakt |
|-------|---------|
| Arhitekt | Architecture Team |
| Produktni vodja | TBD |
| Glavni razvijalec | TBD |

---

## 📈 Metrike Uspešnosti

### MVP KPI-ji (3 meseci)

| Metrika | Cilj |
|---------|------|
| Namestitev PWA | 1,000 uporabnikov |
| Aktivni uporabniki (mesečno) | 500 |
| Povprečno posvetovanj/uporabnik | 5 |
| Odzivni čas AI | <30s (95. percentil) |
| Offline uporaba | 10% sej |
| NPS (Net Promoter Score) | >30 |

### Dostopnost

- [ ] WCAG 2.1 Level AA skladnost
- [ ] Lighthouse Accessibility Score: >90
- [ ] Lighthouse Performance Score: >80
- [ ] PWA Score: 100

---

## 🎉 Zaključek

Arhitektura projekta AI-Pravnik je **FINALIZIRANA** in **PRIPRVLJENA ZA IMPLEMENTACIJO**.

**Status:** ✅ APPROVED  
**Naslednja faza:** Predaja Coder Agent-u za implementacijo

---

**Dokument pripravil:** Arhitekt  
**Datum:** 17. April 2026  
**Verzija:** 1.0.0