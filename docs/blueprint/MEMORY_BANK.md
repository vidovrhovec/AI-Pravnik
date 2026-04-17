# Memory Bank - AI-Pravnik

**Verzija:** 1.0.0  
**Datum:** 17. April 2026  
**Status:** Arhitektura finalizirana

---

## KRITIČNE ODLOČITVE (Critical Decisions)

### CD-001: Client-Side Only Arhitektura
**Datum:** 17. April 2026  
**Status:** APPROVED  

**Odločitev:** AI-Pravnik je client-side only aplikacija. Vsi podatki se shranjujejo lokalno v IndexedDB. Backend strežnik ni potreben.

**Razlog:**
- Ni stroškov vzdrževanja strežnika
- Popolna zasebnost uporabnikov
- Deluje tudi brez internetne povezave
- Preprosta skalabilnost (vsak uporabnik ima lastno bazo)

**Implikacije:**
- Zahtevana IndexedDB za shranjevanje podatkov
- Ni centralnega backup-a (uporabnik mora sam izvoziti podatke)
- Težje deljenje posvetovanj med napravami
- Omejena možnost naprednih AI funkcij (brez server-side processing)

---

### CD-002: OpenAI-Compatible API Standard
**Datum:** 17. April 2026  
**Status:** APPROVED  

**Odločitev:** Vsi AI providerji morajo slediti OpenAI API standardu. Uporabljamo adapter pattern za preklop med ponudniki.

**Razlog:**
- Standardiziran format (enostavna integracija)
- Velika izbira ponudnikov (OpenAI, Groq, Together AI, OpenRouter, Ollama)
- Preprosta zamenjava ponudnikov brez sprememb kode
- Support za streaming responses

**Implikacije:**
- Vsi API klici morajo slediti `/v1/chat/completions` formatu
- Nekateri napredni features (function calling) so lahko omejeni pri določenih ponudnikih
- Embeddings API je lahko drugačen pri različnih ponudnikih

---

### CD-003: Local-First Philosophy
**Datum:** 17. April 2026  
**Status:** APPROVED  

**Odločitev:** Aplikacija mora delovati tudi brez internetne povezave (offline-first). Vse ključne funkcije so dostopne lokalno.

**Razlog:**
- Uporabnik ima vedno dostop do svojih podatkov
- Brezplačna uporaba (brez API stroškov v offline načinu)
- Hitrost (ni omrežne zakasnitve)
- Zasebnost (podatki ne zapustijo naprave)

**Implikacije:**
- Service Worker za caching
- IndexedDB za lokalno shranjevanje
- OLLAMA ali drug lokalni model za offline AI
- Zakoni morajo biti pred-naloženi ali sync-ani

---

### CD-004: Multi-Provider Support
**Datum:** 17. April 2026  
**Status:** APPROVED  

**Odločitev:** Aplikacija podpira več AI ponudnikov hkrati. Uporabnik lahko preklaplja med ponudniki v nastavitvah.

**Razlog:**
- Izogibanje vendor lock-in
- Izbira glede na ceno/kakovost/ščlost
- Fallback možnost pri napakah
- Brezplačne tier opcije (Groq, OpenRouter)

**Implikacije:**
- Abstraktna Provider interface
- Factory pattern za ustvarjanje provider-jev
- Fallback mehanizem pri napakah
- Različni modeli imajo različne omejitve (token limit, rate limit)

---

### CD-005: Progressive Web App (PWA)
**Datum:** 17. April 2026  
**Status:** APPROVED  

**Odločitev:** Aplikacija je Progressive Web App, namestljiva na vse platforme (Desktop, iOS, Android).

**Razlog:**
- Ena koda za vse platforme
- Ni App Store/Play Store zahtev (hitri update-ji)
- Native-like experience
- Ni potreben native razvoj

**Implikacije:**
- Service Worker za offline funkcionalnost
- Web App Manifest za namestitev
- HTTPS obvezen (razen localhost)
- Browser compatibility testa

---

## ARHITEKTURA SISTEMA

### AS-001: Visokonivojska Arhitektura

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser PWA)                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                        │
│   ┌──────────────┐     ┌──────────────┐     ┌──────────────┐        │
│   │              │     │              │     │              │         │
│   │   Frontend   │◄───►│   State      │◄───►│   Services   │         │
│   │   (SvelteKit)│     │   (Stores)   │     │   (Business) │         │
│   │              │     │              │     │              │         │
│   └──────┬───────┘     └──────┬───────┘     └──────┬───────┘        │
│          │                     │                     │                │
│          │                     │                     │                │
│          │                     ▼                     ▼                │
│          │            ┌────────────────┐    ┌────────────────┐        │
│          │            │ IndexedDB      │    │ AI Providers   │        │
│          │            │ (Dexie.js)     │    │ (Adapters)     │        │
│          │            └────────────────┘    └────────┬───────┘        │
│          │                                           │                 │
│          │                     ┌─────────────────────┘                 │
│          │                     │                                        │
│          ▼                     ▼                                        │
│   ┌────────────────────────────────────────────────────┐              │
│   │              Service Worker (PWA)                  │              │
│   │  - Offline caching                                  │              │
│   │  - Background sync                                  │              │
│   │  - Push notifications (future)                      │              │
│   └────────────────────────────────────────────────────┘              │
│                                                                        │
└───────────────────────────────────┬─────────────────────────────────┘
                                    │
                                    │ HTTP/HTTPS
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
                    ▼               ▼               ▼
               ┌────────┐     ┌────────┐     ┌────────┐
               │ OpenAI │     │  Groq  │     │ Ollama │
               │  API   │     │  API   │     │ Local  │
               └────────┘     └────────┘     └────────┘
```

### AS-002: Directory Structure

```
AI-Pravnik/
├── docs/                          # Dokumentacija
│   ├── requirements.md            # Zahteve (ta dokument)
│   └── blueprint/                 # Arhitekturni dokumenti
│       ├── API_SPEC.md            # API specifikacija
│       ├── DB_SCHEMA.md           # Database schema
│       └── MEMORY_BANK.md         # Ta dokument
│
├── src/                           # Source code
│   ├── frontend/                  # Frontend code (SvelteKit)
│   │   ├── lib/                   # Shared libraries
│   │   │   ├── components/        # UI komponente
│   │   │   ├── stores/            # Svelte stores (state)
│   │   │   ├── utils/             # Utility funkcije
│   │   │   └── i18n/              # Translacije
│   │   ├── routes/                # SvelteKit routes
│   │   │   ├── +page.svelte       # Home page
│   │   │   ├── +layout.svelte     # Layout
│   │   │   ├── posvetovanja/      # Posvetovanja
│   │   │   ├── zakoni/            # Zakoni
│   │   │   └── nastavitve/        # Nastavitve
│   │   ├── app.html               # HTML template
│   │   └── app.css                # Global styles
│   │
│   ├── backend/                   # Backend services (client-side)
│   │   ├── services/              # Business logic
│   │   │   ├── providers/         # AI provider adapters
│   │   │   ├── laws/              # Zakoni service
│   │   │   ├── consultation/      # Posvetovanja service
│   │   │   ├── search/             # Search service
│   │   │   └── cache/              # Caching service
│   │   └── integrations/          # External integrations
│   │       ├── openai.ts          # OpenAI integration
│   │       ├── groq.ts            # Groq integration
│   │       ├── ollama.ts          # Ollama integration
│   │       └── embeddings.ts      # Local embeddings
│   │
│   └── shared/                    # Shared code
│       ├── types/                 # TypeScript types
│       │   ├── database.ts        # DB types
│       │   ├── api.ts             # API types
│       │   └── models.ts          # Domain models
│       └── constants/             # Konstante
│           ├── providers.ts       # Provider configs
│           └── messages.ts        # System prompts
│
├── public/                        # Static assets
│   ├── icons/                     # PWA icons
│   ├── fonts/                     # Fonts
│   ├── manifest.json              # PWA manifest
│   └── sw.js                      # Service Worker
│
├── data/                          # Data files
│   ├── laws/                     # Zakoni (seed data)
│   │   ├── sl/                    # Slovenija
│   │   ├── de/                    # Deutschland
│   │   └── en/                    # English
│   ├── vectors/                   # Pre-computed embeddings
│   └── cache/                     # Local cache
│
├── tests/                         # Testi
│   ├── unit/                      # Unit tests
│   ├── integration/               # Integration tests
│   └── e2e/                       # End-to-end tests
│
├── static/                        # SvelteKit static assets
│
├── package.json                   # Dependencies
├── svelte.config.js              # SvelteKit config
├── vite.config.ts                # Vite config
├── tsconfig.json                 # TypeScript config
└── README.md                     # Project readme

```

### AS-003: Data Flow

```
User Input
    │
    ▼
┌────────────────┐
│ Validation     │  ← Input sanitization
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ Service Layer  │  ← Business logic
│                │
│ ┌────────────┐ │
│ │ Detect      │ │  ← Country & language detection
│ │ Country/Lang│ │
│ └────────────┘ │
│                │
│ ┌────────────┐ │
│ │ Retrieve    │ │  ← Get relevant laws from IndexedDB
│ │ Context     │ │
│ └────────────┘ │
│                │
│ ┌────────────┐ │
│ │ Build       │ │  ← Assemble system prompt
│ │ Prompt      │ │
│ └────────────┘ │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ AI Adapter     │  ← Choose provider
│                │
│ ┌────────────┐ │
│ │ Check       │ │  ← Check cache first
│ │ Cache       │ │
│ └────────────┘ │
│                │
│ ┌────────────┐ │
│ │ Call        │ │  ← API call or local model
│ │ Provider    │ │
│ └────────────┘ │
│                │
│ ┌────────────┐ │
│ │ Parse       │ │  ← Parse response
│ │ Response    │ │
│ └────────────┘ │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ Storage Layer  │  ← Save to IndexedDB
│                │
│ ┌────────────┐ │
│ │ Save        │ │  ← Save consultation
│ │ Consultation│ │
│ └────────────┘ │
│                │
│ ┌────────────┐ │
│ │ Update      │ │  ← Update cache
│ │ Cache       │ │
│ └────────────┘ │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ UI Update      │  ← Svelte reactivity
└────────────────┘
```

---

## TEHNOLOŠKI STACK

### TS-001: Frontend

| Kategorija | Izbira | Verzija | Razlog |
|------------|--------|---------|--------|
| Framework | SvelteKit | 2.x | Lightweight, fast, reaktivne komponente |
| UI Library | Skeleton | 3.x | Tailwind-based, a11y, PWA komponente |
| CSS | Tailwind CSS | 3.x | Utility-first, enostaven styling |
| State Management | Svelte Stores | Built-in | Enostavno, reaktivno |
| Routing | SvelteKit Routing | Built-in | File-based routing |
| Build Tool | Vite | 5.x | Fast, HMR, SvelteKit default |

### TS-002: Backend (Client-Side)

| Kategorija | Izbira | Verzija | Razlog |
|------------|--------|---------|--------|
| Database | Dexie.js (IndexedDB) | 4.x | Wrapper za IndexedDB |
| Vector DB | sqlite-vec | Latest | Lightweight vector search |
| HTTP Client | Fetch API | Built-in | Native browser API |
| Validation | Zod | 3.x | Type-safe validation |
| Encryption | Web Crypto API | Built-in | Native, secure |

### TS-003: AI Integration

| Kategorija | Izbira | Verzija | Razlog |
|------------|--------|---------|--------|
| Local LLM | OLLAMA | Latest | OpenAI-compatible, enostavna namestitev |
| Embeddings | Transformers.js | Latest | Local embeddings v browserju |
| API SDK | OpenAI SDK | 4.x | Standard, enostaven preklop |

### TS-004: Razvojno Orodje

| Kategorija | Izbira | Verzija | Razlog |
|------------|--------|---------|--------|
| Language | TypeScript | 5.x | Type safety |
| Package Manager | pnpm | 9.x | Fast, efficient |
| Testing | Vitest + Playwright | Latest | Unit + E2E |
| Linting | ESLint + Prettier | Latest | Code quality |
| Bundling | Vite | 5.x | Fast builds |

---

## OMEJITVE IN RIZIKI

### OR-001: Browser Storage Limitations

**Omejitev:** IndexedDB je omejen na ~500MB-1GB, odvisno od browserja.

**Mitigacija:**
- Implementirati eviction policy (odstranjevanje starih podatkov)
- Uporabnik lahko izbere, katere države se prednaložijo
- Omogočiti izvoz podatkov na disk (OPFS - Origin Private File System)

### OR-002: Local Model Performance

**Omejitev:** Lokalni modeli so počasnejši in manj zmogljivi kot cloud modeli.

**Mitigacija:**
- Priporočiti uporabo Groq (brezplačen, hiter API)
- Implementirati progress indicator med generiranjem
- Omogočiti streaming responses za boljšo UX
- Implementirati Fallback Chain (Groq → OpenRouter → Ollama)

### OR-003: Legal Accuracy

**Omejitev:** AI lahko naredi napake pri interpretaciji zakonov.

**Mitigacija:**
- Vedno prikazati disclaimer: "NI NADOMESTILO ZA ODVETNIKA"
- Prikazati izvorne člene zakonov (da lahko uporabnik preveri)
- Omogočiti "pridobi vir" funkcijo (link do uradnega vira)
- Implementirati confidence score pri odgovorih

### OR-004: Rate Limits

**Omejitev:** Brezplačne API imajo rate limite (npr. Groq: 30 req/min).

**Mitigacija:**
- Implementirati client-side rate limiter
- Prikazati uporabniku, kdaj bo lahko poslal novo vprašanje
- Caching pogostih vprašanj/odgovorov
- Fallback na lokalni model ob dosegu limite

### OR-005: Multi-Language Support

**Omejitev:** Zakonodaja je v različnih jezikih, nekateri modeli so boljši v angleščini.

**Mitigacija:**
- Uporabiti multilingual embedding modele
- Implementirati prevajanje (optional)
- Pripraviti prompt template specifične za vsak jezik
- Uporabnika opozoriti, če je model manj natančen v določenem jeziku

---

## IMPLEMENTACIJSKI PLAN

### IP-001: Faze Razvoja

#### Faza 1: Foundation (4 tedne)
- [ ] Project setup (SvelteKit + Tailwind + Skeleton)
- [ ] IndexedDB schema (Dexie.js)
- [ ] Basic PWA (manifest + service worker)
- [ ] Provider adapter pattern
- [ ] Basic UI components

#### Faza 2: Core Features (4 tedne)
- [ ] Country/language detection
- [ ] Basic AI integration (Groq + OpenRouter)
- [ ] Consultation history
- [ ] Law search (basic)
- [ ] OLLAMA integration

#### Faza 3: Enhancements (4 tedne)
- [ ] Vector search (embeddings)
- [ ] Law comparison UI
- [ ] Advanced caching
- [ ] Error handling
- [ ] Performance optimization

#### Faza 4: Polish (4 tedne)
- [ ] Accessibility (WCAG 2.1 AA)
- [ ] Localization (i18n)
- [ ] Testing (unit + E2E)
- [ ] Documentation
- [ ] Deployment

### IP-002: Zakonodaja Seeding

**Problem:** Potrebno je pridobiti in indeksirati zakonodajo za različne države.

**Rešitev:**
1. **MVP:** Manual entry + JSON import (za Slovenijo)
2. **V2:** Scraping javnih baz (EUR-Lex za EU)
3. **V3:** Partnerstvo z legal API services

**Konfiguracija:**
```javascript
// config/laws.ts
export const LAW_SOURCES = {
  SI: {
    source: 'manual', // initially
    url: 'https://www.uradni-list.si',
    categories: ['ZDR-1', 'ZDDZI', ...],
    languages: ['sl', 'en']
  },
  DE: {
    source: 'manual',
    url: 'https://www.gesetze-im-internet.de',
    categories: ['BGB', 'StGB', ...],
    languages: ['de']
  },
  // ...
};
```

### IP-003: Testing Strategy

```javascript
// tests/unit/chat.test.ts
import { describe, it, expect } from 'vitest';
import { ChatService } from '@/backend/services/chat';

describe('ChatService', () => {
  it('should detect country from IP', async () => {
    const service = new ChatService();
    const country = await service.detectCountry('193.2.1.1');
    expect(country).toBe('SI');
  });
  
  it('should build system prompt with context', () => {
    const service = new ChatService();
    const prompt = service.buildPrompt({
      country: 'SI',
      language: 'sl',
      context: 'Zakon o delovnih razmerjih'
    });
    expect(prompt).toContain('Slovenija');
    expect(prompt).toContain('slovenščina');
  });
});
```

```javascript
// tests/e2e/consultation.test.ts
import { test, expect } from '@playwright/test';

test('user can create consultation', async ({ page }) => {
  await page.goto('/');
  
  // Detect country
  await expect(page.locator('[data-testid=country-badge]')).toHaveText('SI');
  
  // Enter question
  await page.fill('[data-testid=question-input]', 'Kako dolgo traja odpovedni rok?');
  await page.click('[data-testid=submit-button]');
  
  // Wait for response
  await expect(page.locator('[data-testid=response-text]')).toBeVisible({ timeout: 30000 });
  
  // Check if references are shown
  await expect(page.locator('[data-testid=reference-link]')).toBeVisible();
});
```

---

## ODPRTA VPRAŠANJA

### OV-001: Vir Zakonodaje
**Status:** NEEDS DECISION  
**Vprašanje:** Kakšen je najboljši vir za pridobivanje zakonodaje? Manual entry je zamuden, scraping je pravno vprašljiv.

**Možnosti:**
1. Manual entry + JSON import (počasno, a varno)
2. Scraping javnih spletnih strani (hitro, a pravno tvegano)
3. Partnerstvo z legal API services (stroški)
4. Uporabniški prispevki (crowdsourcing)

### OV-002: Brezplačni API Ključi
**Status:** NEEDS DECISION  
**Vprašanje:** Ali naj aplikacija vsebuje demo API ključe za enostavnejši začetek?

**Možnosti:**
1. Da, vendar z omejitvami (npr. 10 vprašanj/dan)
2. Ne, uporabnik mora vnesti vlastiti ključ
3. Da, a samo za razvoj/ testiranje (ne za produkcijo)

### OV-003: Cenzura Neprimerne Vsebine
**Status:** NEEDS DECISION  
**Vprašanje:** Ali naj sistem filtrira neprimerne vprašanja?

**Možnosti:**
1. Da, hard-coded seznam prepovedanih tem
2. Da, AI-based content filtering
3. Ne, zaupamo uporabnikom

### OV-004: Podprte Države
**Status:** NEEDS CLARIFICATION  
**Vprašanje:** Katere države naj bojo podprte v MVP?

**Predlog:** 
- MVP: Slovenija (SI), Nemčija (DE), Združeno kraljestvo (GB)
- V2: Vse EU države
- V3: Globalno

---

## SPREMEMBE IN POSODOBITVE

### CHANGE LOG

| Datum | Sprememba | Razlog | Avtor |
|-------|-----------|--------|-------|
| 2026-04-17 | Ustvarjen dokument | Začetna arhitektura | Arhitekt |

### APPROVAL STATUS

| Komponenta | Status | Odobril | Datum |
|------------|--------|---------|-------|
| Requirements | APPROVED | Arhitekt | 2026-04-17 |
| API Spec | APPROVED | Arhitekt | 2026-04-17 |
| DB Schema | APPROVED | Arhitekt | 2026-04-17 |
| Memory Bank | APPROVED | Arhitekt | 2026-04-17 |

---

**Konec dokumenta**

*Verzija 1.0.0 | 17. April 2026*