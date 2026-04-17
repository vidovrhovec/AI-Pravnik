/**
 * Detection Utilities - AI-Pravnik
 *
 * Pomožne funkcije za detekcijo države, jezika in brskalnika.
 */

// ============================================
// COUNTRY DETECTION
// ============================================

/**
 * Seznam podprtih držav
 */
export const SUPPORTED_COUNTRIES: Record<
  string,
  { name: string; code: string; languages: string[] }
> = {
  SI: { name: "Slovenija", code: "SI", languages: ["sl", "en"] },
  DE: { name: "Deutschland", code: "DE", languages: ["de", "en"] },
  GB: { name: "United Kingdom", code: "GB", languages: ["en"] },
  AT: { name: "Österreich", code: "AT", languages: ["de", "en"] },
  HR: { name: "Hrvatska", code: "HR", languages: ["hr", "en"] },
};

/**
 * Detekcija države iz brskalnika
 */
export function detectCountry(): string {
  if (typeof window === "undefined") return "SI";

  try {
    // 1. Preveri timezone
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    // Map timezones to countries
    if (timezone.includes("Ljubljana")) return "SI";
    if (timezone.includes("Berlin")) return "DE";
    if (timezone.includes("Vienna")) return "AT";
    if (timezone.includes("London")) return "GB";
    if (timezone.includes("Zagreb")) return "HR";

    // Western Europe
    if (timezone.includes("Europe/") && !timezone.includes("London")) {
      // Check locale
      const locale = navigator.language;
      if (locale.startsWith("sl")) return "SI";
      if (locale.startsWith("de")) return "DE";
      if (locale.startsWith("hr")) return "HR";
    }
  } catch {
    // Ignore
  }

  // 2. Preveri jezik brskalnika
  const browserLang =
    navigator.language ||
    (navigator as unknown as { userLanguage?: string }).userLanguage;
  if (browserLang) {
    const langCode = browserLang.split("-")[0];
    if (langCode === "sl") return "SI";
    if (langCode === "de") return "DE";
    if (langCode === "hr") return "HR";
  }

  // Fallback
  return "SI";
}

/**
 * Pridovi lokalizirano ime države
 */
export function getCountryName(code: string, language: string = "sl"): string {
  const country = SUPPORTED_COUNTRIES[code];
  if (!country) return code;

  // Return native name if same language
  if (language === "sl") {
    switch (code) {
      case "SI":
        return "Slovenija";
      case "DE":
        return "Nemčija";
      case "GB":
        return "Združeno kraljestvo";
      case "AT":
        return "Avstrija";
      case "HR":
        return "Hrvaška";
    }
  }

  return country.name;
}

// ============================================
// LANGUAGE DETECTION
// ============================================

/**
 * Seznam podprtih jezikov
 */
export const SUPPORTED_LANGUAGES: Record<
  string,
  { name: string; code: string }
> = {
  sl: { name: "Slovenščina", code: "sl" },
  en: { name: "English", code: "en" },
  de: { name: "Deutsch", code: "de" },
  hr: { name: "Hrvatski", code: "hr" },
};

/**
 * Detekcija jezika iz brskalnika
 */
export function detectLanguage(): string {
  if (typeof window === "undefined") return "sl";

  const browserLang =
    navigator.language ||
    (navigator as unknown as { userLanguage?: string }).userLanguage;
  if (browserLang) {
    const langCode = browserLang.split("-")[0];
    if (langCode in SUPPORTED_LANGUAGES) {
      return langCode;
    }
  }

  return "sl";
}

/**
 * Pridobi lokalizirano ime jezika
 */
export function getLanguageName(
  code: string,
  inLanguage: string = "sl",
): string {
  if (inLanguage === "sl") {
    switch (code) {
      case "sl":
        return "Slovenščina";
      case "en":
        return "Angleščina";
      case "de":
        return "Nemščina";
      case "hr":
        return "Hrvaščina";
      default:
        return code;
    }
  }

  const lang = SUPPORTED_LANGUAGES[code];
  return lang?.name ?? code;
}

// ============================================
// BROWSER DETECTION
// ============================================

/**
 * Informacije o brskalniku
 */
export interface BrowserInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isiOS: boolean;
  isAndroid: boolean;
  isMac: boolean;
  isWindows: boolean;
  isLinux: boolean;
  hasTouch: boolean;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
}

/**
 * Detekcija brskalnika in naprave
 */
export function detectBrowser(): BrowserInfo {
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isiOS: false,
      isAndroid: false,
      isMac: false,
      isWindows: false,
      isLinux: false,
      hasTouch: false,
      screenWidth: 1920,
      screenHeight: 1080,
      pixelRatio: 1,
    };
  }

  const ua = navigator.userAgent.toLowerCase();

  return {
    isMobile: /mobile|iphone|ipod|android.*mobile/.test(ua),
    isTablet: /tablet|ipad|android(?!.*mobile)/.test(ua),
    isDesktop: !/mobile|tablet|ipad|iphone|ipod|android/.test(ua),
    isiOS: /iphone|ipad|ipod/.test(ua),
    isAndroid: /android/.test(ua),
    isMac: /macintosh|mac os x/.test(ua),
    isWindows: /windows/.test(ua),
    isLinux: /linux/.test(ua) && !/android/.test(ua),
    hasTouch: "ontouchstart" in window || navigator.maxTouchPoints > 0,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    pixelRatio: window.devicePixelRatio || 1,
  };
}

// ============================================
// FEATURE DETECTION
// ============================================

/**
 * Detekcija podprtih funkcionalnosti
 */
export interface FeatureSupport {
  serviceWorker: boolean;
  indexedDB: boolean;
  webWorker: boolean;
  webkitSpeech: boolean;
  notification: boolean;
  localStorage: boolean;
  cacheStorage: boolean;
  webGL: boolean;
  webGPU: boolean;
}

/**
 * Preveri podprte funkcionalnosti brskalnika
 */
export function detectFeatures(): FeatureSupport {
  if (typeof window === "undefined") {
    return {
      serviceWorker: false,
      indexedDB: false,
      webWorker: false,
      webkitSpeech: false,
      notification: false,
      localStorage: false,
      cacheStorage: false,
      webGL: false,
      webGPU: false,
    };
  }

  return {
    serviceWorker: "serviceWorker" in navigator,
    indexedDB: "indexedDB" in window,
    webWorker: "Worker" in window,
    webkitSpeech:
      "webkitSpeechRecognition" in window || "SpeechRecognition" in window,
    notification: "Notification" in window,
    localStorage: (() => {
      try {
        const test = "__storage_test__";
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return true;
      } catch {
        return false;
      }
    })(),
    cacheStorage: "caches" in window,
    webGL: (() => {
      try {
        const canvas = document.createElement("canvas");
        return !!(
          canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
        );
      } catch {
        return false;
      }
    })(),
    webGPU: "gpu" in navigator,
  };
}

// ============================================
// PWA DETECTION
// ============================================

/**
 * Ali aplikacija teče kot PWA?
 */
export function isPWA(): boolean {
  if (typeof window === "undefined") return false;

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true ||
    document.referrer.includes("android-app://")
  );
}

/**
 * Ali je naprava povezana v omrežje?
 */
export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}
