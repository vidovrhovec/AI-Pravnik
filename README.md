# AI-Pravnik 🏛️

> **Virtualni pravni svetovalec** - Progressive Web App, ki deluje kot osebni odvetnik v vašem žepu.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![SvelteKit](https://img.shields.io/badge/SvelteKit-2.x-orange)](https://kit.svelte.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📋 Pregled

AI-Pravnik je Progressive Web App (PWA), ki omogoča uporabnikom, da zastavljajo pravna vprašanja v njihovem maternem jeziku in prejmejo odgovore, ki temeljijo na zakonodaji njihove države.

### Ključne lastnosti

- 🔒 **Local-First** - Vaši podatki ostajajo na vaši napravi
- 🌍 **Večjezični** - Podpira vse jezike in zakonodaje
- 📱 **PWA** - Deluje kot native aplikacija na vseh platformah
- 🤖 **Multi-Provider** - Izbira med OpenAI, Groq, Together AI, Ollama lokalno
- 💾 **Offline** - Osnovne funkcije delujejo brez interneta
- 🆓 **Brezplačno** - Brez strežnikov, brez naročnin

---

## 🚀 Hitri začetek

### Predpogoji

- Node.js 18+
- pnpm (priporočeno) ali npm
- (Optional) Ollama za lokalne modele

### Namestitev

```bash
# Kloniraj repozitorij
git clone https://github.com/your-org/ai-pravnik.git
cd ai-pravnik

# Namesti odvisnosti
pnpm install

# Zaženi razvojni strežnik
pnpm dev

# Zaženi teste
pnpm test:unit
```

Aplikacija bo na voljo na `http://localhost:5173`

### Namestitev lokalnega modela (Optional)

```bash
# Namesti Ollama
# https://ollama.ai

# Prenesi model
ollama pull llama3.1:8b

# Zaženi Ollama
ollama serve
```

---

## 📚 Dokumentacija

### Primarna dokumentacija

| Dokument                                        | Opis                                      |
| ----------------------------------------------- | ----------------------------------------- |
| [Requirements](docs/requirements.md)            | Popolne zahteve in opis projekta          |
| [API Specification](docs/blueprint/API_SPEC.md) | API specifikacija in endpointi            |
| [Database Schema](docs/blueprint/DB_SCHEMA.md)  | Podatkovna shema (IndexedDB)              |
| [Memory Bank](docs/blueprint/MEMORY_BANK.md)    | Arhitekturne odločitve in stanje projekta |

---

## 🏗️ Arhitektura

```
┌─────────────────────────────────────────────────────┐
│                  CLIENT (Browser)                  │
│                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │
│  │  SvelteKit  │  │   Dexie.js  │  │ Service     │ │
│  │  Frontend   │  │ IndexedDB   │  │ Worker      │ │
│  └─────────────┘  └─────────────┘  └─────────────┘ │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │              AI Provider Adapters            │   │
│  │  OpenAI │ Groq │ Together │ OpenRouter      │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │          Local Model (Ollama)               │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Tehnološki stack

| Kategorija       | Tehnologija                                   |
| ---------------- | --------------------------------------------- |
| Frontend         | SvelteKit 2.x                                 |
| UI Framework     | Skeleton + Tailwind CSS                       |
| State Management | Svelte Stores                                 |
| Local Database   | Dexie.js (IndexedDB wrapper)                  |
| Vector Search    | sqlite-vec                                    |
| AI Providers     | OpenAI, Groq, Together AI, OpenRouter, Ollama |
| Local Embeddings | Transformers.js                               |
| Build Tool       | Vite 5.x                                      |
| Language         | TypeScript 5.x                                |

---

## 📁 Struktura projekta

```
AI-Pravnik/
├── docs/                     # Dokumentacija
│   ├── requirements.md       # Zahteve
│   └── blueprint/            # Arhitekturni dokumenti
│       ├── API_SPEC.md
│       ├── DB_SCHEMA.md
│       └── MEMORY_BANK.md
│
├── src/
│   ├── frontend/             # UI komponente
│   ├── backend/               # Services (client-side)
│   │   ├── services/         # Business logic
│   │   └── integrations/     # External APIs
│   └── shared/               # Skupna koda
│       ├── types/            # TypeScript tipi
│       └── constants/        # Konstante
│
├── public/                   # Statični viri
│   ├── icons/                # PWA ikone
│   └── manifest.json         # PWA manifest
│
├── data/                     # Podatki
│   ├── laws/                 # Zakonodaja (seed)
│   └── vectors/              # Embeddings
│
└── tests/                    # Testi
    ├── unit/
    └── e2e/
```

---

## 🤖 AI Provider Konfiguracija

### Podprti ponudniki

| Ponudnik        | Brezplačna raven    | Priporočilo                     |
| --------------- | ------------------- | ------------------------------- |
| **Groq**        | 14M tokenov/mesec   | ⭐⭐⭐⭐⭐ Najboljši za začetek |
| **OpenRouter**  | $1 kredit           | ⭐⭐⭐⭐ Velika izbira modelov  |
| **Together AI** | $1 kredit           | ⭐⭐⭐ Dober ratio              |
| **OpenAI**      | Brez brezplačne     | ⭐⭐⭐⭐ Najvišja kvaliteta     |
| **Ollama**      | Neomejeno (lokalno) | ⭐⭐⭐⭐⭐ Popolna zasebnost    |

### Nastavitev API ključev

```typescript
// V nastavitvah aplikacije
const config = {
  providers: {
    groq: {
      apiKey: "gsk_xxxxxxxxxxxxxxxx",
      defaultModel: "llama-3.1-8b-instant",
    },
    openrouter: {
      apiKey: "sk-or-xxxxxxxxxxxxxxxx",
      defaultModel: "meta-llama/llama-3.1-8b-instruct",
    },
    ollama: {
      baseUrl: "http://localhost:11434",
      defaultModel: "llama3.1",
    },
  },
};
```

---

## 🔒 Varnost in Privatnost

### Načela

1. **Local-First**: Vsi podatki ostajajo na napravi uporabnika
2. **No Backend**: Ni centralnega strežnika, ni podatkovnih baz v oblaku
3. **Encrypted Storage**: API ključi so šifrirani z uporabnikovim geslom
4. **HTTPS Only**: Vsi API klici so šifrirani
5. **GDPR Compliant**: Uporabnik ima popoln nadzor nad svojimi podatki

### Pravice uporabnika

- **Izbris podatkov** (Art. 17 GDPR): En gumb za brisanje vsega
- **Izvoz podatkov** (Art. 20 GDPR): JSON izvoz vseh podatkov
- **Prenosljivost** (Art. 20 GDPR): Enostaven prenos na drugo napravo

---

## 🧪 Testiranje

### Unit testi

```bash
# Zaženi vse unit testi
pnpm test:unit

# Zaženi s coverage
pnpm test:unit --coverage
```

### E2E testi

```bash
# Zaženi Playwright teste
pnpm test:e2e

# Zaženi v UI načinu
pnpm test:e2e --ui
```

### Struktura testov

```typescript
// tests/unit/services/chat.test.ts
import { describe, it, expect } from "vitest";
import { ChatService } from "@/backend/services/chat";

describe("ChatService", () => {
  it("should detect country from IP", async () => {
    const service = new ChatService();
    const country = await service.detectCountry("193.2.1.1");
    expect(country).toBe("SI");
  });
});
```

---

## 📦 Namestitev na produkcijo

### Build

```bash
# Ustvari produkcijski build
pnpm build

# Predogled build-a
pnpm preview
```

### Deploy

Aplikacija je statična PWA in se lahko namesti na:

| Platforma            | Cena       | Priporočilo |
| -------------------- | ---------- | ----------- |
| **Cloudflare Pages** | Brezplačno | ⭐⭐⭐⭐⭐  |
| **Vercel**           | Brezplačno | ⭐⭐⭐⭐⭐  |
| **Netlify**          | Brezplačno | ⭐⭐⭐⭐    |
| **GitHub Pages**     | Brezplačno | ⭐⭐⭐      |

```bash
# Cloudflare Pages
pnpm build
# Upload dist/ folder to Cloudflare Pages

# Vercel
vercel --prod
```

---

## 🛠️ Razvoj

### Development setup

```bash
# Namesti odvisnosti
pnpm install

# Zaženi dev server
pnpm dev

# Zaženi type checking
pnpm check

# Zaženi linting
pnpm lint

# Zaženi formatting
pnpm format
```

### Dodajanje novega AI providerja

```typescript
// src/backend/services/providers/custom.ts
import type { AIProvider, ChatRequest, ChatResponse } from "@/shared/types/api";

export class CustomProvider implements AIProvider {
  name = "Custom Provider";
  baseUrl = "https://api.custom.ai/v1";
  requiresApiKey = true;

  async chat(request: ChatRequest): Promise<ChatResponse> {
    // Implementacija
  }

  async models(): Promise<Model[]> {
    // Implementacija
  }
}
```

### Dodajanje novega jezika

```typescript
// src/shared/i18n/sl.ts
export const sl = {
  common: {
    search: "Iskanje",
    send: "Pošlji",
    // ...
  },
  consultation: {
    title: "Novo posvetovanje",
    placeholder: "Zastavite vaše pravno vprašanje...",
    // ...
  },
};
```

---

## 🤝 Prispevki

Prispevki so dobrodošli! Prosimo, da:

1. Fork repozitorij
2. Ustvarite feature branch (`git checkout -b feature/amazing-feature`)
3. Commit spremembe (`git commit -m 'Add amazing feature'`)
4. Push na branch (`git push origin feature/amazing-feature`)
5. Odprite Pull Request

### Standardi kodiranja

- TypeScript strict mode
- ESLint + Prettier
- Conventional Commits
- 80%+ test coverage

---

## 📄 Licenca

MIT License - glejte [LICENSE](LICENSE) za podrobnosti.

---

## 📞 Kontakt

- **Issues**: [GitHub Issues](https://github.com/your-org/ai-pravnik/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/ai-pravnik/discussions)

---

## 🙏 Zahvale

- [Svelte](https://svelte.dev/) - Cybernetically enhanced web apps
- [Skeleton](https://www.skeleton.dev/) - UI toolkit for Svelte
- [Dexie.js](https://dexie.org/) - IndexedDB wrapper
- [Groq](https://groq.com/) - Super-fast inference API
- [Ollama](https://ollama.ai/) - Run LLMs locally

---

**Made with ❤️ for legal accessibility**

CI: workflow added (badge will appear after run)
