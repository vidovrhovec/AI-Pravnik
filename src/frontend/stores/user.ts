/**
 * User Store - AI-Pravnik
 *
 * Upravljanje stanja uporabnika (nastavitve, jezik, država).
 * Uporablja Svelte 5 runes ($state) za reaktivnost.
 */

import { browser } from "$app/environment";
import { getDB } from "../../backend/services/db";
import {
  DEFAULT_NASTAVITVE,
  type Nastavitve,
  type Uporabnik,
  type ProviderType,
} from "../../shared/types/database";

// ============================================
// TYPES
// ============================================

export interface UserState {
  /** UUID uporabnika */
  uuid: string | null;

  /** Država (ISO 3166-1 alpha-2) */
  country: string;

  /** Jezik (ISO 639-1) */
  language: string;

  /** Ali je uporabnik nalog inicializiral */
  initialized: boolean;

  /** Nastavitve */
  settings: Nastavitve;

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: string | null;
}

// ============================================
// INITIAL STATE
// ============================================

const initialState: UserState = {
  uuid: null,
  country: "SI",
  language: "sl",
  initialized: false,
  settings: { ...DEFAULT_NASTAVITVE },
  isLoading: true,
  error: null,
};

// ============================================
// COUNTRY DETECTION
// ============================================

/**
 * Seznam podprtih držav z njihovimi jeziki
 */
const SUPPORTED_COUNTRIES: Record<
  string,
  { name: string; languages: string[] }
> = {
  SI: { name: "Slovenija", languages: ["sl", "en"] },
  DE: { name: "Deutschland", languages: ["de", "en"] },
  GB: { name: "United Kingdom", languages: ["en"] },
  AT: { name: "Österreich", languages: ["de", "en"] },
  HR: { name: "Hrvatska", languages: ["hr", "en"] },
};

/**
 * Detekcija države iz brskalnika
 */
function detectCountry(): string {
  if (!browser) return "SI";

  // 1. Preveri timezone
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone.includes("Ljubljana")) return "SI";
    if (timezone.includes("Berlin") || timezone.includes("Vienna")) return "DE";
    if (timezone.includes("London")) return "GB";
    if (timezone.includes("Zagreb")) return "HR";
  } catch {
    // Ignore
  }

  // 2. Preveri jezike brskalnika
  const browserLang =
    navigator.language ||
    (navigator as unknown as { userLanguage?: string }).userLanguage;
  if (browserLang) {
    const langCode = browserLang.split("-")[0];
    if (langCode === "sl") return "SI";
    if (langCode === "de") return "DE";
    if (langCode === "hr") return "HR";
    if (langCode === "en") {
      // Angleščina je lahko kjerkoli, privzemi GB
      return "GB";
    }
  }

  // 3. Fallback
  return "SI";
}

/**
 * Detekcija jezika iz brskalnika
 */
function detectLanguage(): string {
  if (!browser) return "sl";

  const browserLang =
    navigator.language ||
    (navigator as unknown as { userLanguage?: string }).userLanguage;
  if (browserLang) {
    const langCode = browserLang.split("-")[0];
    // Podprti jeziki
    if (["sl", "de", "en", "hr"].includes(langCode)) {
      return langCode;
    }
  }

  return "sl";
}

// ============================================
// USER STORE CLASS (Singleton)
// ============================================

class UserStore {
  /** Notranje stanje */
  private state = $state<UserState>({ ...initialState });

  /** Subscriberji za spremembe */
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (browser) {
      this.initialize();
    }
  }

  // ============================================
  // GETTERS
  // ============================================

  get uuid(): string | null {
    return this.state.uuid;
  }

  get country(): string {
    return this.state.country;
  }

  get language(): string {
    return this.state.language;
  }

  get settings(): Nastavitve {
    return this.state.settings;
  }

  get initialized(): boolean {
    return this.state.initialized;
  }

  get isLoading(): boolean {
    return this.state.isLoading;
  }

  get error(): string | null {
    return this.state.error;
  }

  get supportedCountries() {
    return SUPPORTED_COUNTRIES;
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  /**
   * Inicializiraj uporabnika iz baze
   */
  async initialize(): Promise<void> {
    try {
      this.state.isLoading = true;
      this.state.error = null;

      const db = await getDB();

      // Pridobi uporabnika
      const user = await db.uporabniki.toCollection().first();

      if (user) {
        this.state.uuid = user.uuid;
        this.state.country = user.drzava;
        this.state.language = user.jezik;
        this.state.settings = { ...DEFAULT_NASTAVITVE, ...user.nastavitve };
        this.state.initialized = user.aktiviran;
      } else {
        // Ustvari novega uporabnika
        await this.createUser();
      }

      this.state.isLoading = false;
      this.notifyListeners();
    } catch (err) {
      console.error("[UserStore] Napaka pri inicializaciji:", err);
      this.state.error =
        err instanceof Error ? err.message : "Napaka pri inicializaciji";
      this.state.isLoading = false;
    }
  }

  /**
   * Ustvari novega uporabnika
   */
  private async createUser(): Promise<void> {
    const db = await getDB();
    const uuid = crypto.randomUUID();
    const country = detectCountry();
    const language =
      this.state.settings.preferenc_jezik === "auto"
        ? detectLanguage()
        : this.state.settings.preferenc_jezik;

    await db.uporabniki.add({
      uuid,
      drzava: country,
      jezik: language,
      nastavitve: { ...DEFAULT_NASTAVITVE },
      ustvarjen: new Date(),
      zadnji_dostop: new Date(),
      aktiviran: false,
    });

    this.state.uuid = uuid;
    this.state.country = country;
    this.state.language = language;
    this.state.initialized = false;

    this.notifyListeners();
  }

  // ============================================
  // SETTINGS UPDATE
  // ============================================

  /**
   * Posodobi državo
   */
  async setCountry(country: string): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ drzava: country });

    this.state.country = country;
    this.notifyListeners();
  }

  /**
   * Posodobi jezik
   */
  async setLanguage(language: string): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ jezik: language });

    this.state.language = language;
    this.notifyListeners();
  }

  /**
   * Posodobi provider
   */
  async setProvider(provider: ProviderType): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();
    const newSettings = { ...this.state.settings, privzeti_provider: provider };

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ nastavitve: newSettings });

    this.state.settings = newSettings;
    this.notifyListeners();
  }

  /**
   * Posodobi API ključ za provider
   */
  async setApiKey(
    provider: ProviderType,
    apiKey: string | null,
  ): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();
    const newApiKeys = { ...this.state.settings.api_keys, [provider]: apiKey };
    const newSettings = { ...this.state.settings, api_keys: newApiKeys };

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ nastavitve: newSettings });

    this.state.settings = newSettings;
    this.notifyListeners();
  }

  /**
   * Posodobi temo
   */
  async setTheme(darkMode: boolean): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();
    const newSettings = { ...this.state.settings, temna_tema: darkMode };

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ nastavitve: newSettings });

    this.state.settings = newSettings;

    // Apply theme
    if (browser) {
      document.documentElement.classList.toggle("dark", darkMode);
    }

    this.notifyListeners();
  }

  /**
   * Označi uporabnika kot aktiviranega
   */
  async activate(): Promise<void> {
    if (this.state.uuid === null) return;

    const db = await getDB();

    await db.uporabniki
      .where("uuid")
      .equals(this.state.uuid)
      .modify({ aktiviran: true });

    this.state.initialized = true;
    this.notifyListeners();
  }

  /**
   * Subscribiraj na spremembe
   */
  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Obvesti subscriberje
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }
}

// ============================================
// SINGLETON EXPORT
// ============================================

export const userStore = new UserStore();
