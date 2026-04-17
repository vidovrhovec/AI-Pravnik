# AI-Pravnik - Requirements Document

**Verzija:** 1.0.0  
**Datum:** 17. April 2026  
**Status:** Draft  
**Avtor:** Architecture Team

---

## 1. POVZETEK PROJEKTA

### 1.1 Opis
AI-Pravnik je Progressive Web App (PWA), ki deluje kot virtualni pravni svetovalec. Aplikacija omogoča uporabnikom, da zastavijo pravna vprašanja v njihovem maternem jeziku in prejmejo odgovore, ki temeljijo na zakonodaji njihove države. Sistem uporablja lokalne AI modele ali OpenAI-kompatibilne API-je za obdelavo vprašanj in zagotavlja odgovore z referencami na relevantne zakone.

### 1.2 Ciljna publika
- **Primarni uporabniki:** Posamezniki, ki potrebujejo hitre pravne informacije (najemniki, delojemalci, potrošniki)
- **Sekundarni uporabniki:** Mali podjetniki, svobodni delojemalci, študenti prava
- **Geografski doseg:** Globalno, s poudarkom na EU državah (GDPR primeren)

### 1.3 Ključna vrednost
| Vrednost | Opis |
|----------|------|
| **Dostopnost** | Brezplačno svetovanje 24/7 v maternem jeziku |
| **Lokalnost** | Uporabnikovi podatki ostanejo na njegovi napravi (privacy-first) |
| **Univerzalnost** | Podpora vsem zakonom v vseh jezikih |
| **Offline zmožnost** | Deluje brez interneta za osnovne funkcije |

---

## 2. FUNKCIONALNE ZAHTEVE

### 2.1 Prioriteta P0 (Must-Have) - MVP

#### F-P0-01: Zaznava države in jezika
**User Story:** Kot uporabnik želim, da sistem samodejno zazna mojo državo in jezik, da ne potrebujem ročno nastavljati parametrov.

**Sprejemni kriteriji:**
- [ ] Sistem zazna državo iz IP naslova (z uporabnikovim dovoljenjem)
- [ ] Sistem zazna jezik iz browser nastavitev
- [ ] Uporabnik lahko ročno spremeni zaznano državo/jezik
- [ ] Zaznava deluje z 90%+ natančnostjo

#### F-P0-02: Osnovno pravno vprašanje in odgovor
**User Story:** Kot uporabnik želim zastaviti pravno vprašanje v maternem jeziku in prejeti strukturiran odgovor z referencami na zakone.

**Sprejemni kriteriji:**
- [ ] Uporabnik vpiše vprašanje v naravnem jeziku
- [ ] Sistem vrne odgovor v 30 sekundah (online) ali 60 sekundah (lokalni model)
- [ ] Odgovor vsebuje: kratko razlago, relevantne zakonske člene, praktične nasvete
- [ ] Odgovor je v jeziku uporabnika

#### F-P0-03: Iskanje zakonov
**User Story:** Kot uporabnik želim iskati specifične zakone po imenu ali ključnih besedah.

**Sprejemni kriteriji:**
- [ ] Iskanje podpira fuzzy matching (napake v tipkanju)
- [ ] Rezultati prikažejo osnovne informacije o zakonu
- [ ] Uporabnik lahko odpre celoten zakon za branje
- [ ] Iskanje deluje tudi offline za predhodno ogledane zakone

#### F-P0-04: Lokalni AI model
**User Story:** Kot uporabnik, ki nima interneta ali želi zasebnost, želim uporabljati lokalni AI model za generiranje odgovorov.

**Sprejemni kriteriji:**
- [ ] Aplikacija podpira namestitev lokalnih modelov (OLLAMA, LM Studio)
- [ ] Uporabnik lahko izbira med lokalnim模型om in API
- [ ] Lokalni model deluje na povprečnem osebnem računalniku
- [ ] Preklop med modeli je brez izgube podatkov

#### F-P0-05: PWA instalacija
**User Story:** Kot uporabnik na mobilni napravi želim instalirati aplikacijo kot native app brez App Store/Play Store.

**Sprejemni kriteriji:**
- [ ] Aplikacija je namestljiva na iOS Safari
- [ ] Aplikacija je namestljiva na Android Chrome
- [ ] Aplikacija je namestljiva na Desktop Chrome/Edge
- [ ] Ikona aplikacije se prikaže na domačem zaslonu

---

### 2.2 Prioriteta P1 (Should-Have)

#### F-P1-01: Zgodovina posvetovanj
**User Story:** Kot uporabnik želim videti zgodovino mojih posvetovanj, da lahko sledim napredku primera.

**Sprejemni kriteriji:**
- [ ] Zgodovina je shranjena lokalno (IndexedDB)
- [ ] Uporabnik lahko iska po zgodovini
- [ ] Uporabnik lahko izvozi zgodovino (JSON/PDF)
- [ ] Zgodovina je šifrirana za zasebnost

#### F-P1-02: Primerjava zakonodaj
**User Story:** Kot uporabnik, ki se preseli v novo državo, želim primerjati zakone med državami za isto temo.

**Sprejemni kriteriji:**
- [ ] Uporabnik izbere dve ali več držav
- [ ] Sistem prikaže razlike v zakonodaji
- [ ] Primerjava je vizualno jasna (tabela, poudarki)
- [ ] Podpira vsaj 5 pogostih pravnih področij

#### F-P1-03: Pravni pojmovnik
**User Story:** Kot uporabnik brez pravnega znanja želim razlage pravnih izrazov v preprostem jeziku.

**Sprejemni kriteriji:**
- [ ] Sistem avtomatsko zazna pravne termine v vprašanju
- [ ] Ob kliku na termin se prikaže razlaga
- [ ] Razlaga je v istem jeziku kot vprašanje
- [ ] Povezave na sorodne pojme

#### F-P1-04: Več API ponudnikov
**User Story:** Kot uporabnik želim uporabljati različne AI ponudnike glede na ceno/ščlost/kakovost.

**Sprejemni kriteriji:**
- [ ] Podpora za OpenAI API
- [ ] Podpora za OpenRouter API
- [ ] Podpora za Together AI API
- [ ] Podpora za Groq API (free tier)
- [ ] Podpora za Anthropic Claude API
- [ ] Enostaven preklop med ponudniki v nastavitvah

---

### 2.3 Prioriteta P2 (Nice-to-Have)

#### F-P2-01: Glasovna interakcija
**User Story:** Kot uporabnik na poti želim uporabljati aplikacijo z glasom.

**Sprejemni kriteriji:**
- [ ] Speech-to-Text za vnos vprašanja
- [ ] Text-to-Speech za upanje odgovora
- [ ] Podpira več jezikov
- [ ] Deluje tudi offline (osnovna funkcionalnost)

#### F-P2-02: Skupna raba posvetovanja
**User Story:** Kot uporabnik želim deliti posvetovanje z odvetnikom za nadaljnjo pomoč.

**Sprejemni kriteriji:**
- [ ] Generacija javne povezave (shareable link)
- [ ] Povezava poteče po nastavljenem času
- [ ] Prejemnik ne potrebuje računa
- [ ] Možnost dodajanja komentarjev

#### F-P2-03: Nadgradnja z lokalnim vektorskim iskanjem
**User Story:** Kot napreden uporabnik želim imeti najnovejše zakone indeksirane lokalno za hitro iskanje.

**Sprejemni kriteriji:**
- [ ] Automatic embedding generation za izbrane države
- [ ] Vector similarity search za iskanje relevantnih členov
- [ ] Periodično posodabljanje embeddings
- [ ] Možnost izbire embedding modela

---

## 3. NEFUNKCIONALNE ZAHTEVE

### 3.1 Performance (Zmogljivost)

| Metrika | Zahteva | Meritev |
|---------|---------|---------|
| **Time to First Byte (TTFB)** | < 500ms | Za statične vire |
| **First Contentful Paint (FCP)** | < 1.5s | Na 3G povezavi |
| **Time to Interactive (TTI)** | < 3s | Na povprečni napravi |
| **Odzivni čas AI (online)** | < 30s | 95. percentil |
| **Odzivni čas AI (lokalni)** | < 60s | Na napravi z 8GB RAM |
| **Offline začetek** | < 2s | Brez omrežja |
| **Iskanje po zakonih** | < 500ms | Za 10,000+ zakonov |

### 3.2 Varnost

#### 3.2.1 Privatnost podatkov
- **Načelo:** Vsi uporabnikovi podatki ostanejo na napravi (local-first)
- **Shranjevanje:** IndexedDB + šifriranje z Web Crypto API
- **Ključi:** Derivirani iz uporabnikovega gesla (PBKDF2)

#### 3.2.2 API ključi
```javascript
// API ključi se NIKOLI ne shranjujejo v kodo
// Varovanje: Environment variables + Secure Storage
const config = {
  // Primer: uporabnik vnaša vlastiti API ključ
  OPENAI_API_KEY: null, // Vpraša uporabnika
  OPENROUTER_API_KEY: null,
  // Pomanjlivi brezplačni ključi (brez garancije)
  FREE_TIER_KEY: undefined
};
```

#### 3.2.3 HTTPS
- **Obvezno:** HTTPS za vse produkcije komunikacije
- **PWA zahteva:** Service Worker zahteva HTTPS (razen localhost)

### 3.3 Skalabilnost

| Kategorija | Pristop |
|------------|---------|
| **Horizontalna** | Client-side - ni server-side skaliranja |
| **Podatkovna** | IndexedDB + optional cloud sync |
| **AI modeli** | Switcheable providers - brez vendor lock-in |
| **Zakoni** | Lazy loading po državah - samo kar uporabnik potrebuje |

### 3.4 Dostopnost (A11y)

- **WCAG 2.1 Level AA** skladnost
- Podpora za screen readerje (NVDA, VoiceOver)
- Tipkovna navigacija brez miške
- Odmik od barv (barvna slepota)
- Prilagodljivo besedilo (zoom do 200%)
- Visok kontrast način

---

## 4. TEHNIČNE OMEJITVE

### 4.1 Local-First Arhitektura

#### 4.1.1 Offline zmožnosti
```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT-SIDE ONLY                           │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐ │
│  │  IndexedDB   │◄───►│  Service     │◄───►│   PWA        │ │
│  │  (Podatki)   │     │  Worker      │     │   UI         │ │
│  └──────────────┘     │  (Cache)     │     └──────────────┘ │
│                       └──────┬───────┘                       │
│                              │                               │
│                       ┌──────▼───────┐                       │
│                       │   API Layer  │                       │
│                       │ (Optional)   │                       │
│                       └──────────────┘                       │
└─────────────────────────────────────────────────────────────┘
```

#### 4.1.2 Brezplačne API omejitve

| Ponudnik | Brezplačna meja | Omejitve |
|----------|-----------------|----------|
| **Groq** | 14 milijonov token/mesec | Rate limit: 30 req/min |
| **Together AI** | $1 kredit | Potrebna registracija |
| **OpenRouter** | $1 kredit | Veljavno 7 dni |
| **Local OLLAMA** | Neomejeno | Zahteva lokalno namestitev |

### 4.2 OpenAI-Kompatibilni API-ji

**Standardna oblika zahtevka:**
```javascript
// OpenAI-compatibilni endpoint
const response = await fetch('/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'llama-3.1-8b-instant', // model se izbere glede na ponudnika
    messages: messages,
    temperature: 0.7,
    max_tokens: 2000
  })
});
```

**Podprti endpointi:**
- `/v1/chat/completions` - Glavni za generiranje odgovorov
- `/v1/models` - Seznam razpoložljivih modelov
- `/v1/embeddings` - Za vector search (optional)

### 4.3 Browser Compatibility

| Browser | Min verzija | Opomba |
|---------|-------------|--------|
| Chrome | 90+ | Polna podpora |
| Firefox | 88+ | Polna podpora |
| Safari | 14+ | Omejena podpora Service Worker |
| Edge | 90+ | Polna podpora |
| Samsung Internet | 15+ | Android prednaložene naprave |

---

## 5. UPORABNIŠKI SCENARIJI

### 5.1 Scenarij: Slovenski uporabnik vprašuje o delovnem pravu

**Kontekst:** Ana (32) iz Ljubljane dela v marketing agenciji. Želi vedeti, ali lahko delodajalec zahteva delo ob vikendih.

**Potek:**
1. Ana odpri PWA na telefonu
2. Sistem zazna: država = Slovenija, jezik = slovenščina
3. Ana vpiše: "Ali me lahko šef prisili da delam ob vikendih?"
4. Sistem:
   - Prepozna tematiko: delovno pravo, delovni čas
   - Poišče relevanten zakon: Zakon o delovnih razmerjih (ZDR-1)
   - Generira odgovor z lokalnim modelom (brezplačno)
5. Ana prejme:
   ```
   Kratka razlaga: Ne, delodajalec ne more enostransko odrediti
   dela ob vikendih brez vaše privolitve, razen v izjemnih primerih.
   
   Relevantni členi:
   - ZDR-1, 143. člen (Delovni čas)
   - ZDR-1, 148. člen (Dopust)
   
   Praktični nasvet: Če ste prisiljeni, lahko vložite pritožbo
   pri Inšpektoratu RS za delo.
   ```

### 5.2 Scenarij: Nemški uporabnik vprašuje o GDPR

**Kontekst:** Hans (45) iz Münchna upravlja majhno trgovino. Želi vedeti, katere podatke lahko zbira o strankah.

**Potek:**
1. Hans instalira PWA na tablico
2. Sistem zazna: država = Nemčija, jezik = nemščina
3. Hans vpraša: "Welche Kundendaten darf ich für meinen Online-Shop speichern?"
4. Sistem:
   - Uporabi OpenRouter API (brezplačen kredit)
   - Generira odgovor v nemščini
   - Referencira DSGVO (GDPR v nemščini)
5. Hans prejme strukturiran odgovor z:
   - Seznamom dovoljenih kategorij podatkov
   - Obveznostmi glede informiranja (Art. 13 DSGVO)
   - Template obrazca za privolitev

### 5.3 Scenarij: Uporabnik brez interneta

**Kontekst:** Marko na potovanju v tujini nima internetne povezave, želi pogledati zakon o potrošniških pravicah.

**Potek:**
1. Marko odpre aplikacijo v letalu (offline način)
2. Sistem preklopi na Service Worker cache
3. Marko išče: "potrošniki garancija"
4. Sistem:
   - Išče po lokalnem IndexedDB cache-ju
   - Pridobi že shranjen Zakon o varnosti potrošnikov
   - Prikazuje lokalni model (če nameščen)
   - ALI: prikaže samo statične zakone (brez AI interpretacije)
5. Marko dobi osnovne informacije s členi zakona

### 5.4 Scenarij: Uporabnik primerja zakonodajo med državami

**Kontekst:** Eva se seli iz Slovenije na Nizozemsko in želi primerjati zakone o najemu stanovanj.

**Potek:**
1. Eva izbere "Primerjava zakonodaj" v meniju
2. Izbere državi: Slovenija in Nizozemska
3. Izbere temo: "Najem stanovanj"
4. Sistem:
   - Nalene relevantne zakone iz obeh držav
   - Izvede prompt za primerjavo z API
   - Generira primerjalno tabelo
5. Eva vidi:
   - Razlike v trajanju najemnih pogodb
   - Razlike v varstvu pred izselitvijo
   - Razlike v najemninah in depozitih

### 5.5 Scenarij: Napreden uporabnik z lokalnim modelom

**Kontekst:** Primož je napreden uporabnik z močnim računalnikom (32GB RAM). Želi popolno zasebnost in hitrost.

**Potek:**
1. Primož prenese OLLAMA in model Llama-3.1-8B
2. V AI-Pravnik nastavi "Local Model" kot privzeti
3. Vsa posvetovanja potekajo lokalno
4. Izvozi vektorske embedinge za slovenske zakone
5. Naloži v lokalno vector database (sqlite-vec)
6. Rezultat:
   - Ni stroškov za API
   - Popolna zasebnost (podatki ne zapustijo naprave)
   - Hitrost: <5 sekund za odgovor
   - Deluje popolnoma offline

---

## 6. MVP OBSEG

### 6.1 Prva verzija (MVP - 3 meseci)

**Vključuje:**
- ✅ Osnovno PWA namestitev (manifest, service worker)
- ✅ Zaznavanje države in jezika
- ✅ Enostaven vnos vprašanja (text input)
- ✅ Podpora za 3 API ponudnike (Groq, OpenRouter, Together AI)
- ✅ Podpora za lokalni OLLAMA model
- ✅ Osnovno iskanje po zakonih (placeholder)
- ✅ Zgodovina posvetovanj (local storage)
- ✅ Podpora za slovenščino in angleščino

**Ne vključuje:**
- ❌ Glasovna interakcija
- ❌ Primerjava zakonodaj
- ❌ Vector database / embedding search
- ❌ Pravni pojmovnik
- ❌ Deljenje posvetovanj

### 6.2 Druga verzija (6 mesecev)

**Dodano:**
- ✅ Polna podpora za 10 najpogostejših jezikov EU
- ✅ Vector database za napredno iskanje
- ✅ Primerjava zakonodaj med državami
- ✅ Pravni pojmovnik
- ✅ Podpora za 5+ API ponudnikov
- ✅ Glasovna interakcija (osnovna)

### 6.3 Tretja verzija (12 mesecev)

**Dodano:**
- ✅ Napredni AI features (multi-turn conversations)
- ✅ Integracija z javnimi pravnimi bazami (EUR-Lex, itd.)
- ✅ Deljenje posvetovanj
- ✅ Skupna raba med odvetnikom in klientom
- ✅ Avtomatsko posodabljanje zakonov

---

## 7. DATAMODEL

### 7.1 Entitetni diagram

```
┌──────────────────┐       ┌──────────────────┐
│     UPORABNIK     │       │      ZAKON       │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │
│ drzava           │       │ drzava (FK)      │
│ jezik            │       │ naslov           │
│ nastavitve (JSON)│       │ kratica          │
│ ustvarjen        │       │ jezik            │
│ zadnji_dostop    │       │ kategorija       │
└────────┬─────────┘       │ vsebina (TEXT)   │
         │                  │ povzetek        │
         │                  │ datum_veljave   │
         │                  │ url_vir         │
         │                  │ embeddings (BLOB)│
         │                  └────────┬─────────┘
         │                           │
         │  ┌────────────────────────┼────────────────────────┐
         │  │                        │                        │
         │  │                        ▼                        ▼
         │  │              ┌──────────────────┐     ┌──────────────────┐
         │  │              │    KATEGORIJA    │     │      ČLEN        │
         │  │              ├──────────────────┤     ├──────────────────┤
         │  │              │ id (PK)          │     │ id (PK)          │
         │  │              │ ime              │     │ zakon_id (FK)    │
         │  │              │ opis             │     │ stevilka         │
         │  │              └──────────────────┘     │ naslov           │
         │  │                                       │ vsebina (TEXT)   │
         │  │                                       └──────────────────┘
         ▼  ▼
┌──────────────────┐       ┌──────────────────┐
│  POSVETOVANJE    │──────►│      SPOROČILO   │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │
│ uporabnik_id(FK) │       │ posvetovanje_id  │
│ naslov           │       │ tip (user/ai)    │
│ drzava           │       │ vsebina          │
│ jezik            │       │ cas              │
│ status           │       │ model (provider) │
│ ustvarjen        │       │ token_count      │
│ posodobljen      │       │ confidence       │
└──────────────────┘       └──────────────────┘
         │
         │
         ▼
┌──────────────────┐
│    REFERENCA     │
├──────────────────┤
│ id (PK)          │
│ posvetovanje_id  │
│ zakon_id         │
│ clen_stevilka    │
│ relevantnost     │
└──────────────────┘
```

### 7.2 Podatkovni model (JSON Schema)

```javascript
// IndexedDB Schema
const dbSchema = {
  // Glavne entitete
  uporabniki: {
    keyPath: 'id',
    indexes: ['drzava', 'jezik']
  },
  zakoni: {
    keyPath: 'id',
    indexes: ['drzava', 'jezik', 'kategorija', 'kratica']
  },
  posvetovanja: {
    keyPath: 'id',
    indexes: ['uporabnik_id', 'status', 'ustvarjen']
  },
  sporocila: {
    keyPath: 'id',
    indexes: ['posvetovanje_id', 'tip', 'cas']
  },
  reference: {
    keyPath: 'id',
    indexes: ['posvetovanje_id', 'zakon_id']
  },
  
  // Podpora
  nastavitve: {
    keyPath: 'key'
  },
  cache: {
    keyPath: 'id',
    indexes: ['tip', 'drzava', 'veljavnost']
  }
};
```

### 7.3 Model podatkov za API komunikacijo

```typescript
// TypeScript interfaces
interface Posvetovanje {
  id: string;
  uporabnik_id?: string; // optional (anonymous users)
  naslov?: string;
  drzava: string;
  jezik: string;
  status: 'active' | 'archived' | 'deleted';
  sporocila: Sporočilo[];
  reference: Referenca[];
  ustvarjen: Date;
  posodobljen: Date;
}

interface Sporočilo {
  id: string;
  tip: 'user' | 'ai';
  vsebina: string;
  model_info?: {
    provider: string;
    model: string;
    tokens_used: number;
    latency_ms: number;
  };
  cas: Date;
}

interface Zakon {
  id: string;
  drzava: string;
  jezik: string;
  naslov: string;
  kratica: string;
  kategorija: string;
  vsebina: string;
  povzetek?: string;
  datum_veljave: Date;
  url_vir?: string;
  cleni: Člen[];
}

interface Člen {
  id: string;
  zakon_id: string;
  stevilka: string;
  naslov?: string;
  vsebina: string;
}
```

---

## 8. TEHNIČNE PREFERENCE

### 8.1 Frontend Framework

**Priporočilo: SvelteKit + Skeleton**

| Kriterij | SvelteKit | Next.js | Nuxt.js |
|----------|-----------|---------|---------|
| **Bundle size** | ⭐⭐⭐⭐⭐ (najmanjši) | ⭐⭐⭐ | ⭐⭐⭐ |
| **PWA support** | ⭐⭐⭐⭐⭐ @sveltejs/adapter-static | ⭐⭐⭐ next-pwa | ⭐⭐⭐⭐ @vite-pwa/nuxt |
| **Learning curve** | ⭐⭐⭐⭐⭐ (enostaven) | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Performance** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Reactivity** | ⭐⭐⭐⭐⭐ (compile-time) | ⭐⭐⭐ (runtime) | ⭐⭐⭐⭐ |
| **TypeScript** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Povprečna ocena** | **4.8/5** | **3.8/5** | **4.0/5** |

**Obrazložitev:**
- SvelteKit ponuja najmanjši bundle size (pomembno za PWA)
- Native PWA podpora z @sveltejs/adapter-static
- Enostavno učenje za nove razvijalce
- Browser-native reaktivnost brez virtual DOM

**UI Framework: Skeleton (Tailwind-based)**
- Lightweight in modernen
- Dobra PWA komponentna knjižnica
- Accessibility vgrajen

### 8.2 Local Database

**Priporočilo: Dexie.js (IndexedDB wrapper)**

```typescript
// Primer uporabe
import Dexie from 'dexie';

class AIPravnikDB extends Dexie {
  zakoni: Dexie.Table<Zakon, string>;
  posvetovanja: Dexie.Table<Posvetovanje, string>;
  
  constructor() {
    super('AI-Pravnik');
    this.version(1).stores({
      zakoni: 'id, drzava, jezik, kategorija, kratica',
      posvetovanja: 'id, uporabnik_id, status, ustvarjen',
      sporocila: 'id, posvetovanje_id, tip, cas',
      reference: 'id, posvetovanje_id, zakon_id'
    });
  }
}
```

**Prednosti:**
- Enostaven API z obljubami (Promises)
- Podpora za kompleksne poizvedbe
- Avtomatska migracija sheme
- Deluje v Service Workerju

### 8.3 Vector Database

**Priporočilo: Sqlite-vec (za lokalno uporabo)**

| Rešitev | Velikost | Namestitev | Hitrost |
|---------|----------|------------|---------|
| **sqlite-vec** | ~2MB | Vgradnja v app | ⭐⭐⭐⭐⭐ |
| **LanceDB** | ~15MB | WASM | ⭐⭐⭐⭐ |
| **DuckDB-WASM** | ~10MB | WASM | ⭐⭐⭐⭐ |

**Obrazložitev:**
- Sqlite-vec je najlažja rešitev
- Integrira se z IndexedDB preko origin private file system
- Podpira vector similarity search
- Brez zunanjih odvisnosti

**Alternative za produkcijsko okolje:**
- Qdrant (cloud hosted)
- Pinecone (starter edition)
- Supabase pgvector

### 8.4 Embedding Model

**Priporočilo: all-MiniLM-L6-v2 (za lokalno)**

```javascript
// Uporaba z ONNX Runtime Web
import { pipeline } from '@xenova/transformers';

const embedder = await pipeline(
  'feature-extraction',
  'Xenova/all-MiniLM-L6-v2'
);

const embedding = await embedder('Zakon o delovnih razmerjih', {
  pooling: 'mean',
  normalize: true
});
```

| Model | Velikost | Dimenzije | Jeziki | Kvaliteta |
|-------|----------|-----------|--------|-----------|
| **all-MiniLM-L6-v2** | 80MB | 384 | Večjezični | ⭐⭐⭐⭐ |
| **all-mpnet-base-v2** | 400MB | 768 | Večjezični | ⭐⭐⭐⭐⭐ |
| **multilingual-e5-small** | 120MB | 384 | 100+ jezikov | ⭐⭐⭐⭐ |
| **OpenAI text-embedding-3-small** | API | 1536 | Večjezični | ⭐⭐⭐⭐⭐ |

**Obrazložitev:**
- all-MiniLM-L6-v2: optimalno razmerje velikost/kakovost
- Teče direktno v browserju (ONNX)
- Brezplačno in brez API stroškov
- Podpira skoraj vse jezike

**Za API uporabnike:**
- OpenAI text-embedding-3-small (najboljša kvaliteta, plačljivo)
- Cohere embed-multilingual-v3.0 (brezplačen tier na Cohere)

---

## 9. PRIPRAVA ZA IMPLEMENTACIJO

### 9.1 Tehnološki Stack (Povzetek)

| Kategorija | Izbira | Razlog |
|------------|--------|--------|
| **Frontend** | SvelteKit + Skeleton | Najmanjši bundle, native PWA |
| **Local DB** | Dexie.js (IndexedDB) | Enostaven, zmogljiv, Service Worker |
| **Vector DB** | sqlite-vec | Lažji, brez odvisnosti |
| **Embedding** | all-MiniLM-L6-v2 | Brezplačen, lokalno deluje |
| **Styling** | Tailwind CSS + Skeleton | Utility-first, a11y |
| **AI Integration** | OpenAI SDK + custom adapters | Standarden pristop |
| **Offline** | Service Worker + IndexedDB | PWA standardi |

### 9.2 Naslednji Koraki

1. **Teden 1-2:** Project setup + osnovna PWA struktura
2. **Teden 3-4:** IndexedDB shema + upravljalski moduli
3. **Teden 5-6:** AI integration layer (API + local)
4. **Teden 7-8:** Basic UI + iskanje po zakonih
5. **Teden 9-10:** Zakoni seeding + začetni podatki
6. **Teden 11-12:** Testing + dokumentacija

### 9.3 Odprite Vprašanja

- [ ] Katere države/jezike podpreti v MVP (predlog: SI, DE, EN)?
- [ ] Kakšen naj bo vir zakonodaj (scraping, API, manual entry)?
- [ ] Kakšna naj bo strategija za brezplačne API ključe (demo mode)?
- [ ] Kakšna naj bo cenzura/filtriranje neprimernih vsebin?
- [ ] Kakšen naj mehanizem za "rate limiting" uporabnikov?

---

## 10. RIZIKI IN OMENJANJA

### 10.1 Tehnični Riziki

| Rizik | Verjetnost | Imovina | Mitigacija |
|-------|------------|---------|------------|
| **Browser compatibility** | Srednja | Srednja | Progressive enhancement |
| **Local model performance** | Visoka | Srednja | Fallback na API |
| **IndexedDB size limit** | Nizka | Visoka | Data eviction policy |
| **API rate limits** | Visoka | Srednja | Multiple providers |

### 10.2 Pravni Riziki

- **Odgovornost:** Uporabnike je treba opozoriti, da AI ni nadomestek za odvetnika
- **Natančnost:** Sistem lahko naredi napake; vedno prikaže disclaimer
- **Zasebnost:** Jasno sporočilo, da lokalne možnosti = najvišja zasebnost
- **GDPR:** Uporabnik ima vedno možnost izbrisa vseh podatkov

### 10.3 Odvisnosti

| Odvisnost | Status | Alternativa |
|-----------|--------|-------------|
| **Groq API** | Brezplačna stopnja | Together AI, OpenRouter |
| **OLLAMA** | Open source | LM Studio, LocalAI |
| **Transformers.js** | Aktivno razvijan | ONNX Runtime Web |
| **Skeleton** | Aktivno razvijan | Plain Tailwind |

---

## DODATEK A: Slovar izrazov

| Izraz | Opis |
|-------|------|
| **PWA** | Progressive Web App - spletna aplikacija z native funkcijami |
| **Service Worker** | Skripta, ki deluje v ozadju in omogoča offline funkcionalnost |
| **IndexedDB** | Browserjeva podatkovna baza za shranjevanje velike količine podatkov |
| **Vector embedding** | Številčna predstavitev besedila za semantično iskanje |
| **Local-first** | Arhitektura, kjer imajo lokalni podatki prioriteto pred cloud podatki |
| **LLM** | Large Language Model - veliki jezikovni model (prim. GPT, Llama) |

---

## DODATEK B: Reference

1. **MDN Web Docs - Progressive Web Apps:** https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
2. **Google - Learn PWA:** https://web.dev/learn/pwa
3. **OpenAI API Documentation:** https://platform.openai.com/docs
4. **OLLAMA Documentation:** https://ollama.ai/docs
5. **Hugging Face Transformers.js:** https://huggingface.co/docs/transformers.js

---

**Konec dokumenta**

*Verzija 1.0.0 | Arhitekturna ekipa | 17. April 2026*