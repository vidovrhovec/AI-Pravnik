/**
 * Format Utilities - AI-Pravnik
 *
 * Pomožne funkcije za formatiranje datumov, števil, velikosti, etc.
 */

// ============================================
// DATE FORMATTING
// ============================================

/**
 * Formatiraj datum v lokaliziran format
 */
export function formatDate(
  date: Date | string,
  locale: string = "sl-SI",
): string {
  const d = typeof date === "string" ? new Date(date) : date;

  return d.toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Formatiraj čas (ure:minute)
 */
export function formatTime(
  date: Date | string,
  locale: string = "sl-SI",
): string {
  const d = typeof date === "string" ? new Date(date) : date;

  return d.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formatiraj datum in čas
 */
export function formatDateTime(
  date: Date | string,
  locale: string = "sl-SI",
): string {
  const d = typeof date === "string" ? new Date(date) : date;

  return d.toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formatiraj relativni čas (npr. "pred 5 minutami")
 */
export function formatRelativeTime(
  date: Date | string,
  locale: string = "sl",
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (locale === "sl") {
    // Slovenian
    if (seconds < 60) return "pravkar";
    if (minutes < 60)
      return `pred ${minutes} ${pluralizeSL(minutes, "minuto", "minutama", "minutami")}`;
    if (hours < 24)
      return `pred ${hours} ${pluralizeSL(hours, "uro", "urama", "urami")}`;
    if (days < 7)
      return `pred ${days} ${pluralizeSL(days, "dnevi", "dnevoma", "dnevi")}`;
    if (days < 30) return `pred ${Math.floor(days / 7)} tedni`;
    if (days < 365) return `pred ${Math.floor(days / 30)} meseci`;
    return `pred ${Math.floor(days / 365)} leti`;
  }

  // English fallback
  if (seconds < 60) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  if (days < 7) return `${days} day${days !== 1 ? "s" : ""} ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

/**
 * Slovenska množina
 */
function pluralizeSL(
  n: number,
  one: string,
  two: string,
  many: string,
): string {
  if (n % 100 === 1) return one;
  if (n % 100 === 2) return two;
  if (n % 100 >= 3 && n % 100 <= 4) return two;
  return many;
}

// ============================================
// NUMBER FORMATTING
// ============================================

/**
 * Formatiraj število z ločili
 */
export function formatNumber(num: number, locale: string = "sl-SI"): string {
  return num.toLocaleString(locale);
}

/**
 * Formatiraj število kot valuto
 */
export function formatCurrency(
  amount: number,
  currency: string = "EUR",
  locale: string = "sl-SI",
): string {
  return amount.toLocaleString(locale, {
    style: "currency",
    currency,
  });
}

/**
 * Formatiraj odstotek
 */
export function formatPercent(value: number, locale: string = "sl-SI"): string {
  return (value * 100).toLocaleString(locale, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * Formatiraj število tokenov (k, M)
 */
export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}k`;
  }
  return tokens.toString();
}

// ============================================
// SIZE FORMATTING
// ============================================

/**
 * Formatiraj velikost v bajtih (KB, MB, GB)
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return "0 B";

  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

// ============================================
// TEXT FORMATTING
// ============================================

/**
 * Skrajšaj besedilo
 */
export function truncate(
  text: string,
  maxLength: number,
  suffix: string = "...",
): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - suffix.length).trim() + suffix;
}

/**
 * Capitalize first letter
 */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/**
 * Title case
 */
export function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(" ")
    .map((word) => capitalize(word))
    .join(" ");
}

/**
 * Odstrani HTML tage
 */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

/**
 * Escape HTML
 */
export function escapeHtml(text: string): string {
  const escaped: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };

  return text.replace(/[&<>"']/g, (char) => escaped[char]);
}

// ============================================
// LEGAL FORMATTING
// ============================================

/**
 * Formatiraj številko člena
 */
export function formatClauseNumber(number: string): string {
  return `člen ${number}`;
}

/**
 * Formatiraj zakon (kratica + leto)
 */
export function formatLawReference(
  kratica: string,
  year?: number,
  clen?: string,
): string {
  let ref = kratica;
  if (year) ref += `-${year}`;
  if (clen) ref += `, člen ${clen}`;
  return ref;
}

/**
 * Pretvori številko zakona v URL-friendly format
 */
export function slugifyLawName(name: string): string {
  return name
    .toLowerCase()
    .replace(/ /g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// ============================================
// DURATION FORMATTING
// ============================================

/**
 * Formatiraj trajanje v mm:ss
 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

/**
 * Formatiraj trajanje v besedah (npr. "1 min 30 s")
 */
export function formatDurationWords(ms: number, locale: string = "sl"): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  const parts: string[] = [];

  if (locale === "sl") {
    if (hours > 0) parts.push(`${hours} h`);
    if (minutes % 60 > 0) parts.push(`${minutes % 60} min`);
    if (seconds % 60 > 0) parts.push(`${seconds % 60} s`);
  } else {
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes % 60 > 0) parts.push(`${minutes % 60}m`);
    if (seconds % 60 > 0) parts.push(`${seconds % 60}s`);
  }

  return parts.join(" ") || "0 s";
}
