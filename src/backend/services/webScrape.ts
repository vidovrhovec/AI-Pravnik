/**
 * Web Scraping Service - AI-Pravnik
 *
 * Enostavno scrapanje spletnih strani.
 * Za napredno uporabo bi lahko uporabili Puppeteer.
 *
 * @version 1.0.0
 */

// ============================================
// TYPES
// ============================================

/**
 * Rezultat scrapanja
 */
export interface ScrapedContent {
  /** Naslov strani */
  title: string;

  /** Glavna vsebina (stripan HTML) */
  content: string;

  /** URL strani */
  url: string;

  /** Povezave najdene na strani */
  links: string[];

  /** Meta opis (če obstaja) */
  description?: string;

  /** Datum scrapanja */
  scrapedAt: Date;
}

/**
 * Napaka pri scrapanju
 */
export class ScrapeError extends Error {
  constructor(
    message: string,
    public readonly url: string,
    public readonly cause?: unknown,
  ) {
    super(`Napaka pri scrapanju: ${message}`);
    this.name = "ScrapeError";
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Preveri ali je URL veljaven
 */
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const { protocol, hostname } = parsed;
    const isHttp = protocol === "http:" || protocol === "https:";
    // Consider hostname valid if it's localhost, an IP, or contains a dot (domain.tld)
    const isHostValid =
      hostname === "localhost" || /^(\d+\.){3}\d+$/.test(hostname) || hostname.includes(".");
    return isHttp && isHostValid;
  } catch {
    return false;
  }
}

/**
 * Normaliziraj URL (dodaj https:// če manjka)
 */
export function normalizeUrl(url: string): string {
  if (!url) return "";

  // Če nima protokola, dodaj https://
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return `https://${url}`;
  }

  return url;
}

/**
 * Ekstrahiraj absolutne URL-je iz relativnih
 */
function resolveLinks(baseUrl: string, links: string[]): string[] {
  const resolved: string[] = [];
  const base = new URL(baseUrl);

  for (const link of links) {
    try {
      // Absolutni URL
      if (link.startsWith("http://") || link.startsWith("https://")) {
        resolved.push(link);
        continue;
      }

      // Relativni URL
      const absolute = new URL(link, base);
      resolved.push(absolute.href);
    } catch {
      // Ignoriraj neveljavne URL-je
    }
  }

  // Odstrani duplikate in omeji na 50
  return [...new Set(resolved)].slice(0, 50);
}

/**
 * Preprosto HTML stripanje (client-side brez parserja)
 */
function stripHtml(html: string): string {
  // Odstrani <script> in <style> tag-e
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");

  // Odstrani HTML komentarje
  text = text.replace(/<!--[\s\S]*?-->/g, "");

  // Zamenjaj <br>, <p>, <div> z novo vrstico
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/p>/gi, "\n");
  text = text.replace(/<\/div>/gi, "\n");

  // Odstrani vse preostale HTML tag-e
  text = text.replace(/<[^>]+>/g, "");

  // Dekodiraj HTML entitete
  text = text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  // Odstrani odvečne presledke in nove vrstice
  text = text.replace(/[ \t]+/g, " ");
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}

/**
 * Izvleči naslov iz HTML
 */
function extractTitle(html: string): string {
  // Poišči <title> tag
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) {
    return titleMatch[1].trim();
  }

  // Poišči <h1> tag
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  if (h1Match) {
    return h1Match[1].trim();
  }

  return "Brez naslova";
}

/**
 * Izvleči meta description
 */
function extractDescription(html: string): string | undefined {
  const match = html.match(
    /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i,
  );
  return match?.[1]?.trim();
}

/**
 * Izvleči vse povezave iz HTML
 */
function extractLinks(html: string): string[] {
  const links: string[] = [];
  const regex = /<a\s+[^>]*href=["']([^"']+)["']/gi;
  let match;

  while ((match = regex.exec(html)) !== null) {
    const href = match[1];
    // Ignoriraj sidra in javascript
    if (href && !href.startsWith("#") && !href.startsWith("javascript:")) {
      links.push(href);
    }
  }

  return links;
}

// ============================================
// MAIN FUNCTIONS
// ============================================

/**
 * Scrapeaj spletno stran
 *
 * Opomba: CORS omejitve lahko preprečujejo direktno scrapanje
 * v brskalniku. V produkciji uporabi backend proxy.
 */
export async function scrapeUrl(url: string): Promise<ScrapedContent> {
  // Normaliziraj URL
  const normalizedUrl = normalizeUrl(url);

  if (!isValidUrl(normalizedUrl)) {
    throw new ScrapeError("Neveljaven URL", url);
  }

  try {
    const response = await fetch(normalizedUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AI-Pravnik/1.0; +https://ai-pravnik.app/bot)",
        Accept: "text/html,application/xhtml+xml,text/plain",
        "Accept-Language": "sl,en;q=0.9",
      },
      signal: AbortSignal.timeout(30000), // 30s timeout
    });

    if (!response.ok) {
      throw new ScrapeError(
        `Strežnik odgovoril s statusom ${response.status}`,
        normalizedUrl,
      );
    }

    const html = await response.text();

    // Parsaj vsebino
    const title = extractTitle(html);
    const content = stripHtml(html);
    const description = extractDescription(html);
    const rawLinks = extractLinks(html);
    const links = resolveLinks(normalizedUrl, rawLinks);

    return {
      title,
      content,
      url: normalizedUrl,
      links,
      description,
      scrapedAt: new Date(),
    };
  } catch (error) {
    if (error instanceof ScrapeError) {
      throw error;
    }

    throw new ScrapeError(
      error instanceof Error ? error.message : "Neznana napaka",
      normalizedUrl,
      error,
    );
  }
}

/**
 * Preprosto preveri ali je URL dostopen
 */
export async function checkUrlAccessible(url: string): Promise<boolean> {
  try {
    const normalizedUrl = normalizeUrl(url);

    if (!isValidUrl(normalizedUrl)) {
      return false;
    }

    const response = await fetch(normalizedUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(10000),
    });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Pridobi samo meta podatke o strani (ne celotne vsebine)
 */
export async function fetchUrlMetadata(
  url: string,
): Promise<{ title: string; description?: string }> {
  const normalizedUrl = normalizeUrl(url);

  if (!isValidUrl(normalizedUrl)) {
    throw new ScrapeError("Neveljaven URL", url);
  }

  try {
    const response = await fetch(normalizedUrl, {
      method: "GET",
      headers: {
        "User-Agent": "AI-Pravnik/1.0",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new ScrapeError(
        `Strežnik odgovoril s statusom ${response.status}`,
        normalizedUrl,
      );
    }

    // Beri samo prvih 10KB (dovolj za meta podatke)
    const reader = response.body?.getReader();
    if (!reader) {
      throw new ScrapeError("Ni mogoče brati odgovora", normalizedUrl);
    }

    const chunks: Uint8Array[] = [];
    let totalSize = 0;
    const maxSize = 10240; // 10KB

    while (totalSize < maxSize) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      totalSize += value.length;
    }

    await reader.cancel();

    const html = new TextDecoder().decode(
      new Uint8Array(
        chunks.reduce((acc, chunk) => [...acc, ...chunk], [] as number[]),
      ),
    );

    return {
      title: extractTitle(html),
      description: extractDescription(html),
    };
  } catch (error) {
    if (error instanceof ScrapeError) {
      throw error;
    }

    throw new ScrapeError(
      error instanceof Error ? error.message : "Neznana napaka",
      normalizedUrl,
      error,
    );
  }
}
