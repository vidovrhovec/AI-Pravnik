/**
 * Documents Service - AI-Pravnik
 *
 * Upravljanje dokumentov za RAG (Retrieval-Augmented Generation).
 * Podpira: PDF, TXT, DOCX, Markdown, Web strani
 *
 * @version 1.0.0
 */

import { nanoid } from "nanoid";
import { getDB } from "./db";
import type {
  Document,
  DocumentType,
  DocumentSource,
} from "../../shared/types/database";

// ============================================
// TYPES
// ============================================

/**
 * Rezultat parsanja dokumenta
 */
export interface ParsedDocument {
  name: string;
  content: string;
  type: DocumentType;
  size?: number;
}

/**
 * Napaka pri parsanju
 */
export class DocumentParseError extends Error {
  constructor(
    message: string,
    public readonly fileName?: string,
    public readonly cause?: unknown,
  ) {
    super(`Napaka pri parsanju dokumenta: ${message}`);
    this.name = "DocumentParseError";
  }
}

// ============================================
// PDF PARSING
// ============================================

/**
 * Preveri ali je pdf.js na voljo
 */
function isPdfJsAvailable(): boolean {
  return typeof window !== "undefined" && "pdfjs-dist" in window;
}

/**
 * Parse PDF dokument
 * Opomba: pdfjs-dist mora biti naložen
 */
async function parsePdf(file: File): Promise<string> {
  try {
    // Dynamic import za pdf.js (če je na voljo)
    // V brskalniku uporabimo pdf.js worker
    const content: string[] = [];

    // Zaenkrat preprosta implementacija
    // V produkciji bi uporabili pdf.js za dejansko branje

    // Fallback: prebere kot tekst (nekatere PDF-je)
    const text = await file.text();

    if (text.includes("%PDF")) {
      // PDF je binaren, uporabi pdf.js
      // Za demo vrnemo placeholder
      console.warn(
        "PDF parsing needs pdf.js library. Install: pnpm add pdfjs-dist",
      );
      return `[PDF Document: ${file.name}]\n\nPDF vsebina bo izvlečena s pdf.js knjižnico.\n\nZa polno podporo namestite: pnpm add pdfjs-dist`;
    }

    return text;
  } catch (error) {
    throw new DocumentParseError(
      "PDF dokumenta ni mogoče prebrati",
      file.name,
      error,
    );
  }
}

// ============================================
// TEXT PARSING
// ============================================

/**
 * Parse TXT datoteko
 */
async function parseTxt(file: File): Promise<string> {
  try {
    return await file.text();
  } catch (error) {
    throw new DocumentParseError(
      "Branje TXT datoteke ni uspelo",
      file.name,
      error,
    );
  }
}

/**
 * Parse Markdown datoteko
 */
async function parseMarkdown(file: File): Promise<string> {
  try {
    const content = await file.text();
    // Markdown obdržimo kot je (AI razume markdown)
    return content;
  } catch (error) {
    throw new DocumentParseError(
      "Branje Markdown datoteke ni uspelo",
      file.name,
      error,
    );
  }
}

/**
 * Parse DOCX dokument
 * Opomba: za polno podoro potrebujemo mammoth.js
 */
async function parseDocx(file: File): Promise<string> {
  try {
    // Za demo vrnemo placeholder
    console.warn(
      "DOCX parsing needs mammoth.js library. Install: pnpm add mammoth",
    );
    return `[DOCX Document: ${file.name}]\n\nDOCX vsebina bo izvlečena z mammoth.js knjižnico.\n\nZa polno podporo namestite: pnpm add mammoth`;
  } catch (error) {
    throw new DocumentParseError(
      "DOCX dokumenta ni mogoče prebrati",
      file.name,
      error,
    );
  }
}

// ============================================
// WEB SCRAPING (delegirano v webScrape.ts)
// ============================================

/**
 * Dodaj dokument iz spletne strani
 */
export async function addWebDocument(
  url: string,
  userUuid?: string,
): Promise<Document> {
  const { scrapeUrl } = await import("./webScrape");

  const scraped = await scrapeUrl(url);
  const db = await getDB();

  const doc: Document = {
    uuid: nanoid(),
    name: scraped.title || url,
    type: "web",
    content: scraped.content,
    source: "web",
    url: url,
    uploadedAt: new Date(),
    uporabnik_id: userUuid,
    isActive: true,
  };

  const id = await db.dokumenti.add(doc);
  return { ...doc, id } as Document;
}

// ============================================
// MAIN FUNCTIONS
// ============================================

/**
 * Parse datoteko in izvleci vsebino
 */
export async function parseDocument(file: File): Promise<ParsedDocument> {
  const extension = file.name.split(".").pop()?.toLowerCase();

  let content: string;
  let type: DocumentType;

  switch (extension) {
    case "pdf":
      content = await parsePdf(file);
      type = "pdf";
      break;
    case "txt":
      content = await parseTxt(file);
      type = "txt";
      break;
    case "md":
    case "markdown":
      content = await parseMarkdown(file);
      type = "markdown";
      break;
    case "docx":
      content = await parseDocx(file);
      type = "docx";
      break;
    default:
      throw new DocumentParseError(
        `Nepodprt format datoteke: ${extension}`,
        file.name,
      );
  }

  return {
    name: file.name,
    content,
    type,
    size: file.size,
  };
}

/**
 * Naloži datoteko v bazo
 */
export async function uploadDocument(
  file: File,
  userUuid?: string,
): Promise<Document> {
  const parsed = await parseDocument(file);
  const db = await getDB();

  const doc: Document = {
    uuid: nanoid(),
    name: parsed.name,
    type: parsed.type,
    content: parsed.content,
    source: "upload",
    uploadedAt: new Date(),
    size: parsed.size,
    uporabnik_id: userUuid,
    isActive: true,
  };

  const id = await db.dokumenti.add(doc);
  return { ...doc, id } as Document;
}

/**
 * Dodaj tekstovni dokument (ročni vnos)
 */
export async function addTextDocument(
  name: string,
  content: string,
  userUuid?: string,
): Promise<Document> {
  const db = await getDB();

  const doc: Document = {
    uuid: nanoid(),
    name,
    type: "txt",
    content,
    source: "text",
    uploadedAt: new Date(),
    size: new Blob([content]).size,
    uporabnik_id: userUuid,
    isActive: true,
  };

  const id = await db.dokumenti.add(doc);
  return { ...doc, id } as Document;
}

/**
 * Pridobi vse dokumente
 */
export async function getDocuments(userUuid?: string): Promise<Document[]> {
  const db = await getDB();

  if (userUuid) {
    return await db.dokumenti
      .where("uporabnik_id")
      .equals(userUuid)
      .reverse()
      .sortBy("uploadedAt");
  }

  return await db.dokumenti.reverse().sortBy("uploadedAt");
}

/**
 * Pridobi dokument po ID-ju
 */
export async function getDocument(uuid: string): Promise<Document | undefined> {
  const db = await getDB();
  return await db.dokumenti.where("uuid").equals(uuid).first();
}

/**
 * Izbriši dokument
 */
export async function deleteDocument(uuid: string): Promise<void> {
  const db = await getDB();
  await db.dokumenti.where("uuid").equals(uuid).delete();
}

/**
 * Posodobi status dokumenta (aktiven/neaktiven)
 */
export async function setDocumentActiveStatus(
  uuid: string,
  isActive: boolean,
): Promise<void> {
  const db = await getDB();
  await db.dokumenti.where("uuid").equals(uuid).modify({ isActive });
}

/**
 * Iskanje po dokumentih (simple text search)
 */
export async function searchDocuments(
  query: string,
  userUuid?: string,
): Promise<Document[]> {
  const db = await getDB();

  // Normalize query
  const normalizedQuery = query.toLowerCase().trim();

  if (!normalizedQuery) {
    return getDocuments(userUuid);
  }

  // Preprosto text iskanje (v produkciji bi uporabili embeddings)
  let docs = userUuid
    ? await db.dokumenti.where("uporabnik_id").equals(userUuid).toArray()
    : await db.dokumenti.toArray();

  // Filtriraj po vsebini
  docs = docs.filter(
    (doc) =>
      doc.content.toLowerCase().includes(normalizedQuery) ||
      doc.name.toLowerCase().includes(normalizedQuery),
  );

  // Sortiraj po datumu
  return docs.sort(
    (a, b) =>
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
  );
}

/**
 * Pridobi aktivne dokumente za kontekst
 */
export async function getActiveDocuments(
  userUuid?: string,
): Promise<Document[]> {
  const db = await getDB();

  let docs = userUuid
    ? await db.dokumenti
        .where("uporabnik_id")
        .equals(userUuid)
        .filter((doc) => doc.isActive === true)
        .toArray()
    : await db.dokumenti.filter((doc) => doc.isActive === true).toArray();

  return docs.sort(
    (a, b) =>
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
  );
}

/**
 * Pridobi vsebino aktivnih dokumentov kot kontekst
 */
export async function getDocumentsContext(userUuid?: string): Promise<string> {
  const docs = await getActiveDocuments(userUuid);

  if (docs.length === 0) {
    return "";
  }

  const context = docs
    .map(
      (doc) =>
        `---\nDokument: ${doc.name}\nTip: ${doc.type}\n${doc.url ? `Vir: ${doc.url}\n` : ""}Vsebina:\n${doc.content}\n---`,
    )
    .join("\n\n");

  return context;
}

/**
 * Pridobi skupno velikost dokumentov
 */
export async function getDocumentsSize(userUuid?: string): Promise<number> {
  const docs = await getDocuments(userUuid);
  return docs.reduce((total, doc) => total + (doc.size || 0), 0);
}

/**
 * Pridobi število dokumentov
 */
export async function getDocumentsCount(userUuid?: string): Promise<number> {
  const db = await getDB();

  if (userUuid) {
    return await db.dokumenti.where("uporabnik_id").equals(userUuid).count();
  }

  return await db.dokumenti.count();
}
